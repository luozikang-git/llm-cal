/**
 * SFT 训练资源计算工具
 * 包含训练显存、推理显存、FLOPs、时间估算等计算函数
 */

// ==================== 显存计算 ====================

/**
 * 获取量化方式的字节数
 * @param {string} quantType - 量化类型
 * @returns {number} 每参数字节数
 */
function getBytesPerParam(quantType) {
    const bytesMap = {
        'fp16': 2,    // 2 bytes = 16 bits
        '4bit': 0.5,  // 0.5 bytes = 4 bits
        'fp8': 1,     // 1 byte = 8 bits
        '8bit': 1     // 1 byte = 8 bits
    };
    return bytesMap[quantType] || 2;
}

/**
 * 计算训练阶段显存占用
 * @param {Object} model - 模型配置
 * @param {number} batchSize - 批次大小
 * @param {number} seqLen - 序列长度
 * @param {string} quantType - 权重量化方式
 * @param {boolean} useLora - 是否使用LoRA
 * @returns {Object} 训练显存详情
 */
function calcTrainingVram(model, batchSize, seqLen, quantType, useLora = false) {
    const params = model.params * 1e9;  // 转换为实际参数数量
    const L = model.layers;
    const d = model.dModel;
    const bytesPerParam = getBytesPerParam(quantType);

    // 1. 权重显存 (量化后)
    const weightVram = model.weightVram[quantType];

    // 2. 梯度显存 (始终FP32存储，4字节/参数)
    // LoRA只训练部分参数，约为原参数的0.1%-1%
    const trainableRatio = useLora ? 0.005 : 1;  // LoRA约0.5%参数
    const gradientVram = (params * trainableRatio * 4) / (1024 ** 3);

    // 3. 优化器状态 (Adam: 2个状态，FP32存储)
    // LoRA只存储可训练参数的优化器状态
    const optimizerVram = (params * trainableRatio * 8) / (1024 ** 3);

    // 4. 激活显存 (前向传播中间结果，用于反向传播)
    // 粗略估计: batch × layers × d_model × seq_len × 2 (FP16)
    // 实际更复杂，这里用简化公式
    const activationVram = (batchSize * L * d * seqLen * 2) / (1024 ** 3);

    // 激活重计算(gradient checkpointing)可减少激活显存，约减少70%
    const activationWithCheckpoint = activationVram * 0.3;

    const totalVram = weightVram + gradientVram + optimizerVram + activationWithCheckpoint;

    return {
        weightVram: weightVram,
        gradientVram: gradientVram,
        optimizerVram: optimizerVram,
        activationVram: activationWithCheckpoint,
        totalVram: totalVram,
        trainableRatio: trainableRatio,
        useLora: useLora
    };
}

/**
 * 计算推理阶段显存占用
 * @param {Object} model - 模型配置
 * @param {number} seqLen - 序列长度（tokens）
 * @param {string} quantType - 量化方式
 * @returns {Object} 推理显存详情
 */
function calcInferenceVram(model, seqLen, quantType) {
    // 1. 权重显存
    const weightVram = model.weightVram[quantType];

    // 2. KV Cache显存 (直接计算)
    // KV Cache = 2 × layers × seq_len × d_model × 2 bytes (FP16)
    const kvVram = (2 * model.layers * seqLen * model.dModel * 2) / (1024 ** 3);

    // 3. 激活显存 (推理时只需存储一层，约 batch × d_model × 2)
    const activationVram = (model.dModel * 2) / (1024 ** 3);

    const totalVram = weightVram + kvVram + activationVram;

    return {
        weightVram: weightVram,
        kvVram: kvVram,
        kvCacheVram: kvVram,  // 兼容旧属性名
        activationVram: activationVram,
        totalVram: totalVram
    };
}

// ==================== FLOPs 计算 ====================

/**
 * 计算训练 FLOPs
 * 训练包含前向+反向传播，约3倍前向FLOPs
 * @param {Object} model - 模型配置
 * @param {number} batchSize - 批次大小
 * @param {number} seqLen - 序列长度
 * @param {number} steps - 训练步数
 * @param {boolean} useLora - 是否使用LoRA
 * @returns {Object} 训练FLOPs详情
 */
function calcTrainingFlops(model, batchSize, seqLen, steps, useLora = false) {
    const params = model.params * 1e9;
    const tokensPerStep = batchSize * seqLen;

    // 单步前向 FLOPs ≈ 2 × params × tokens
    const forwardFlopsPerStep = 2 * params * tokensPerStep;

    // 反向传播 FLOPs ≈ 2× 前向
    const backwardFlopsPerStep = 2 * forwardFlopsPerStep;

    // 单步总 FLOPs
    const totalFlopsPerStep = forwardFlopsPerStep + backwardFlopsPerStep;

    // LoRA训练时，只更新部分参数，但前向反向仍需完整计算
    // 实际上LoRA的FLOPs节省不多，主要是显存节省
    const effectiveFlopsPerStep = useLora
        ? totalFlopsPerStep * 0.95  // LoRA约节省5%计算量
        : totalFlopsPerStep;

    // 总训练 FLOPs
    const totalFlops = effectiveFlopsPerStep * steps;

    return {
        forwardFlopsPerStep: forwardFlopsPerStep,
        backwardFlopsPerStep: backwardFlopsPerStep,
        totalFlopsPerStep: totalFlopsPerStep,
        totalFlops: totalFlops,
        tokensPerStep: tokensPerStep,
        totalTokens: tokensPerStep * steps
    };
}

/**
 * 计算推理 FLOPs
 * @param {Object} model - 模型配置
 * @param {number} seqLen - 序列长度
 * @returns {Object} 推理FLOPs详情
 */
function calcInferenceFlops(model, seqLen) {
    const params = model.params * 1e9;

    // 推理 FLOPs ≈ 2 × params × tokens
    const totalFlops = 2 * params * seqLen;

    // 预填充阶段 (处理整个prompt)
    const prefillFlops = totalFlops;

    // 解码阶段 (每生成一个token)
    const decodeFlopsPerToken = 2 * params;

    return {
        totalFlops: totalFlops,
        prefillFlops: prefillFlops,
        decodeFlopsPerToken: decodeFlopsPerToken,
        seqLen: seqLen
    };
}

// ==================== 时间估算 ====================

// GPU 理论算力配置 (TFLOPS for FP16)
const gpuFlopsConfig = {
    '24': { name: 'RTX 4090', tflops: 165, memory: 24 },
    '48': { name: 'RTX 6000 Ada', tflops: 180, memory: 48 },
    '80': { name: 'A100', tflops: 312, memory: 80 },
    '64': { name: 'Ascend 910', tflops: 256, memory: 64 }
};

/**
 * 计算训练时间
 * @param {number} totalFlops - 总FLOPs
 * @param {number} gpuCount - 显卡数量
 * @param {string} gpuVram - 单卡显存(GB)
 * @param {number} gpuEfficiency - GPU利用率 (0-1)
 * @returns {Object} 时间估算详情
 */
function calcTrainingTime(totalFlops, gpuCount, gpuVram, gpuEfficiency = 0.4) {
    const gpuConfig = gpuFlopsConfig[gpuVram] || gpuFlopsConfig['80'];
    const singleGpuFlops = gpuConfig.tflops * 1e12;  // 转换为FLOPs

    // 考虑多卡并行效率 (约85-95%)
    const parallelEfficiency = gpuCount > 1 ? 0.9 : 1.0;

    // 有效算力
    const effectiveFlops = singleGpuFlops * gpuCount * gpuEfficiency * parallelEfficiency;

    // 训练时间(秒)
    const timeSeconds = totalFlops / effectiveFlops;

    return {
        timeSeconds: timeSeconds,
        timeMinutes: timeSeconds / 60,
        timeHours: timeSeconds / 3600,
        timeDays: timeSeconds / 86400,
        gpuEfficiency: gpuEfficiency,
        parallelEfficiency: parallelEfficiency,
        effectiveTflops: effectiveFlops / 1e12,
        gpuName: gpuConfig.name
    };
}

/**
 * 计算推理延迟
 * @param {number} flops - FLOPs
 * @param {string} gpuVram - 单卡显存(GB)
 * @param {number} gpuEfficiency - GPU利用率
 * @returns {Object} 延迟估算详情
 */
function calcInferenceLatency(flops, gpuVram, gpuEfficiency = 0.6) {
    const gpuConfig = gpuFlopsConfig[gpuVram] || gpuFlopsConfig['80'];
    const singleGpuFlops = gpuConfig.tflops * 1e12;

    // 有效算力
    const effectiveFlops = singleGpuFlops * gpuEfficiency;

    // 延迟(秒)
    const latencySeconds = flops / effectiveFlops;

    return {
        latencySeconds: latencySeconds,
        latencyMs: latencySeconds * 1000,
        gpuEfficiency: gpuEfficiency,
        effectiveTflops: effectiveFlops / 1e12,
        gpuName: gpuConfig.name
    };
}

// ==================== 其他资源估算 ====================

/**
 * 计算其他资源需求
 * @param {Object} model - 模型配置
 * @param {number} gpuCount - 显卡数量
 * @param {number} steps - 训练步数
 * @returns {Object} 其他资源需求
 */
function calcOtherResources(model, gpuCount, steps) {
    const params = model.params;

    // CPU内存估算 (模型加载 + 数据预处理)
    // 每个GPU约需要20-40GB系统内存
    const cpuMemory = gpuCount * 32;

    // 磁盘I/O估算
    // 模型加载: 模型大小
    // Checkpoint保存: 每次保存约等于模型大小
    const modelSizeGB = model.weightVram['fp16'];
    const checkpointSize = modelSizeGB * 2;  // FP32 checkpoint更大

    // 数据加载带宽需求 (估算)
    // 假设每步处理 batchSize × seqLen tokens
    const dataBandwidth = 500;  // MB/s，粗略估计

    return {
        cpuMemory: cpuMemory,
        modelSizeGB: modelSizeGB,
        checkpointSize: checkpointSize,
        dataBandwidth: dataBandwidth,
        recommendedCpuCores: gpuCount * 8
    };
}

/**
 * 格式化大数字
 * @param {number} num - 数字
 * @param {number} decimals - 小数位数
 * @returns {string} 格式化后的字符串
 */
function formatLargeNumber(num, decimals = 2) {
    if (num >= 1e15) return (num / 1e15).toFixed(decimals) + ' P';
    if (num >= 1e12) return (num / 1e12).toFixed(decimals) + ' T';
    if (num >= 1e9) return (num / 1e9).toFixed(decimals) + ' G';
    if (num >= 1e6) return (num / 1e6).toFixed(decimals) + ' M';
    if (num >= 1e3) return (num / 1e3).toFixed(decimals) + ' K';
    return num.toFixed(decimals);
}

/**
 * 格式化时间
 * @param {number} hours - 小时数
 * @returns {string} 格式化后的时间字符串
 */
function formatTime(hours) {
    if (hours >= 24) {
        const days = Math.floor(hours / 24);
        const remainHours = hours % 24;
        return `${days}天 ${remainHours.toFixed(1)}小时`;
    } else if (hours >= 1) {
        return `${hours.toFixed(1)}小时`;
    } else if (hours >= 1/60) {
        return `${(hours * 60).toFixed(1)}分钟`;
    } else {
        return `${(hours * 3600).toFixed(1)}秒`;
    }
}

/**
 * 计算推理时间
 * @param {number} flops - FLOPs
 * @param {number} gpuCount - 显卡数量
 * @param {string} gpuVram - 单卡显存(GB)
 * @param {number} gpuEfficiency - GPU利用率
 * @returns {Object} 推理时间详情
 */
function calcInferenceTime(flops, gpuCount, gpuVram, gpuEfficiency = 0.6) {
    const gpuConfig = gpuFlopsConfig[gpuVram] || gpuFlopsConfig['80'];
    const singleGpuFlops = gpuConfig.tflops * 1e12;

    // 有效算力
    const effectiveFlops = singleGpuFlops * gpuEfficiency;

    // 延迟(秒)
    const latencySeconds = flops / effectiveFlops;

    return {
        latencySeconds: latencySeconds,
        latencyMs: latencySeconds * 1000,
        prefillTimeMs: latencySeconds * 1000,
        gpuEfficiency: gpuEfficiency,
        effectiveTflops: effectiveFlops / 1e12,
        gpuName: gpuConfig.name
    };
}
