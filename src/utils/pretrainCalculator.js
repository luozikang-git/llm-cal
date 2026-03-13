/**
 * 预训练资源计算工具
 * 包含预训练显存、FLOPs、时间估算等计算函数
 * 预训练与SFT的主要区别:
 * 1. 预训练通常使用全参数训练，不使用LoRA
 * 2. 预训练的数据规模更大（B/T级别tokens）
 * 3. FLOPs计算使用不同的系数（6或8，取决于激活重计算策略）
 * 4. 需要考虑分布式训练效率损耗
 */

// ==================== 显存计算 ====================

/**
 * 获取量化方式的字节数
 * @param {string} quantType - 量化类型
 * @returns {number} 每参数字节数
 */
export function getBytesPerParam(quantType) {
    const bytesMap = {
        'fp16': 2,    // 2 bytes = 16 bits
        '4bit': 0.5,  // 0.5 bytes = 4 bits
        'fp8': 1,     // 1 byte = 8 bits
        '8bit': 1     // 1 byte = 8 bits
    };
    return bytesMap[quantType] || 2;
}

/**
 * 计算预训练显存占用（全参数训练）
 * @param {Object} model - 模型配置
 * @param {number} batchSize - 批次大小
 * @param {number} seqLen - 序列长度
 * @param {string} quantType - 权重量化方式
 * @param {string} activationType - 激活重计算策略 ('full'/'selective')
 * @returns {Object} 预训练显存详情
 */
export function calcPretrainVram(model, batchSize, seqLen, quantType, activationType = 'selective') {
    const params = model.params * 1e9;  // 转换为实际参数数量
    const L = model.layers;
    const d = model.dModel;
    const bytesPerParam = getBytesPerParam(quantType);

    // 1. 权重显存 (量化后)
    const weightVram = model.weightVram[quantType];

    // 2. 梯度显存 (全参数训练，FP32存储，4字节/参数)
    const gradientVram = (params * 4) / (1024 ** 3);

    // 3. 优化器状态 (Adam: 2个状态，FP32存储，8字节/参数)
    const optimizerVram = (params * 8) / (1024 ** 3);

    // 4. 激活显存 (前向传播中间结果，用于反向传播)
    // 粗略估计: batch × layers × d_model × seq_len × 2 (FP16)
    const baseActivationVram = (batchSize * L * d * seqLen * 2) / (1024 ** 3);

    // 根据激活重计算策略调整
    // full: 全部重计算，只存储少量检查点，激活显存约减少90%
    // selective: 选择性重计算，约减少70%
    let activationVram;
    let activationFactor;
    if (activationType === 'full') {
        activationVram = baseActivationVram * 0.1;
        activationFactor = 0.1;
    } else {
        // selective (推荐)
        activationVram = baseActivationVram * 0.3;
        activationFactor = 0.3;
    }

    const totalVram = weightVram + gradientVram + optimizerVram + activationVram;

    return {
        weightVram: weightVram,
        gradientVram: gradientVram,
        optimizerVram: optimizerVram,
        activationVram: activationVram,
        baseActivationVram: baseActivationVram,
        activationFactor: activationFactor,
        totalVram: totalVram,
        activationType: activationType
    };
}

// ==================== FLOPs 计算 ====================

/**
 * 计算预训练 FLOPs
 * Full 激活重计算:     FLOPs = 8 × T(tokens) × P(params)
 * Selective 激活重计算: FLOPs = 6 × T(tokens) × P(params)
 * @param {Object} model - 模型配置
 * @param {number} totalTokens - 总训练tokens数（单位：B，如100表示100B）
 * @param {string} activationType - 激活重计算策略
 * @returns {Object} 预训练FLOPs详情
 */
export function calcPretrainFlops(model, totalTokens, activationType = 'selective') {
    const params = model.params * 1e9;
    const tokens = totalTokens * 1e9;  // 转换为实际token数

    // FLOPs系数：full=8, selective=6
    const flopsMultiplier = activationType === 'full' ? 8 : 6;

    // 总训练 FLOPs
    const totalFlops = flopsMultiplier * tokens * params;

    return {
        totalFlops: totalFlops,
        totalTokens: tokens,
        totalTokensB: totalTokens,
        flopsMultiplier: flopsMultiplier,
        activationType: activationType,
        params: model.params
    };
}

// ==================== 时间估算 ====================

// GPU 理论算力配置 (TFLOPS for FP16)
export const gpuFlopsConfig = {
    '24': { name: 'RTX 4090', tflops: 165, memory: 24 },
    '48': { name: 'RTX 6000 Ada', tflops: 180, memory: 48 },
    '80': { name: 'A100', tflops: 312, memory: 80 },
    '64': { name: 'Ascend 910', tflops: 256, memory: 64 }
};

// 分布式训练效率配置
export const distributedEfficiency = {
    'single': 0.60,  // 单机多卡 (NVLink)
    'multi': 0.50    // 多机多卡 (IB通信)
};

/**
 * 计算预训练时间
 * @param {number} totalFlops - 总FLOPs
 * @param {number} machineCount - 机器数量
 * @param {number} gpuCount - 每机GPU数量
 * @param {string} gpuVram - 单卡显存(GB)
 * @param {string} efficiencyType - 分布式效率类型 ('single'/'multi')
 * @param {number} gpuUtilization - GPU利用率 (0-1, 默认0.35)
 * @returns {Object} 时间估算详情
 */
export function calcPretrainTime(totalFlops, machineCount, gpuCount, gpuVram, efficiencyType = 'single', gpuUtilization = 0.35) {
    const gpuConfig = gpuFlopsConfig[gpuVram] || gpuFlopsConfig['80'];
    const singleGpuFlops = gpuConfig.tflops * 1e12;  // 转换为FLOPs

    const totalGpuCount = machineCount * gpuCount;

    // 分布式训练效率
    const distEfficiency = distributedEfficiency[efficiencyType] || 0.60;

    // 有效算力 = 单卡算力 × GPU数量 × GPU利用率 × 分布式效率
    const effectiveFlops = singleGpuFlops * totalGpuCount * gpuUtilization * distEfficiency;

    // 训练时间(秒)
    const timeSeconds = totalFlops / effectiveFlops;

    return {
        timeSeconds: timeSeconds,
        timeMinutes: timeSeconds / 60,
        timeHours: timeSeconds / 3600,
        timeDays: timeSeconds / 86400,
        gpuUtilization: gpuUtilization,
        distEfficiency: distEfficiency,
        effectiveTflops: effectiveFlops / 1e12,
        gpuName: gpuConfig.name,
        totalGpuCount: totalGpuCount,
        machineCount: machineCount,
        gpuCountPerMachine: gpuCount
    };
}

// ==================== 其他资源估算 ====================

/**
 * 计算预训练其他资源需求
 * @param {Object} model - 模型配置
 * @param {number} totalGpuCount - 总GPU数量
 * @param {number} totalTokens - 总训练tokens数（单位：B）
 * @returns {Object} 其他资源需求
 */
export function calcOtherResources(model, totalGpuCount, totalTokens) {
    const params = model.params;

    // CPU内存估算 (模型加载 + 数据预处理)
    // 预训练需要更多内存用于数据流水线
    const cpuMemory = totalGpuCount * 64;

    // 磁盘I/O估算
    // 模型加载: 模型大小
    // Checkpoint保存: 每次保存约等于模型大小×2 (FP32)
    const modelSizeGB = model.weightVram['fp16'];
    const checkpointSize = modelSizeGB * 2;

    // 数据存储需求（估算）
    // 假设每个token约4字节（文本数据）
    const dataSizeGB = totalTokens * 4 / 1000;

    // 数据加载带宽需求 (估算)
    // 预训练数据量更大，需要更高带宽
    const dataBandwidth = 1000;  // MB/s

    // 估算训练步数（假设batch_size=8, seq_len=2048）
    const tokensPerStep = 8 * 2048;
    const estimatedSteps = Math.ceil((totalTokens * 1e9) / tokensPerStep);

    return {
        cpuMemory: cpuMemory,
        modelSizeGB: modelSizeGB,
        checkpointSize: checkpointSize,
        dataSizeGB: dataSizeGB,
        dataBandwidth: dataBandwidth,
        recommendedCpuCores: totalGpuCount * 16,
        estimatedSteps: estimatedSteps
    };
}

/**
 * 计算每秒处理的tokens数（吞吐量）
 * @param {number} totalTokensB - 总训练tokens数（单位：B）
 * @param {number} timeSeconds - 训练时间（秒）
 * @returns {Object} 吞吐量信息
 */
export function calcThroughput(totalTokensB, timeSeconds) {
    const totalTokens = totalTokensB * 1e9; // 转换为实际token数
    const tokensPerSecond = totalTokens / timeSeconds; // tokens/s

    // 格式化显示，选择合适的单位
    let formatted;
    if (tokensPerSecond >= 1e9) {
        formatted = (tokensPerSecond / 1e9).toFixed(2) + 'B/s';
    } else if (tokensPerSecond >= 1e6) {
        formatted = (tokensPerSecond / 1e6).toFixed(2) + 'M/s';
    } else if (tokensPerSecond >= 1e3) {
        formatted = (tokensPerSecond / 1e3).toFixed(2) + 'K/s';
    } else {
        formatted = tokensPerSecond.toFixed(0) + ' tokens/s';
    }

    return {
        tokensPerSecond: tokensPerSecond,
        tokensPerSecondFormatted: formatted,
        totalTokens: totalTokens
    };
}
