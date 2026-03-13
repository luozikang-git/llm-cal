// 推理显存计算器 - 带前缀版本（用于 index.html）

// 图表实例
let calcVramChart = null;

/**
 * 初始化图表
 */
function calcInitChart() {
    calcVramChart = new Chart(
        document.getElementById('calc-vramChart'),
        {
            type: 'doughnut',
            data: {
                labels: ['权重显存', '预留显存', 'KV Cache显存'],
                datasets: [{
                    data: [0, 0, 0],
                    backgroundColor: ['#6c757d', '#ffc107', '#198754']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' },
                    title: { display: true, text: '显存使用分布' }
                }
            }
        }
    );
}

/**
 * 更新图表数据
 */
function calcUpdateChart(totalWeightVram, totalVram, reserveVram, kvVram) {
    calcVramChart.data.datasets[0].data = [
        totalWeightVram > totalVram ? totalVram : totalWeightVram,
        reserveVram,
        kvVram
    ];
    calcVramChart.update();
}

/**
 * 更新页面显示
 */
function calcUpdateDisplay(vramResult, concurrencyResult, ctxLen) {
    // 显存数值
    document.getElementById('calc-totalVram').textContent = vramResult.totalVram.toFixed(1);
    document.getElementById('calc-weightVram').textContent = vramResult.totalWeightVram.toFixed(1);
    document.getElementById('calc-reserveVram').textContent = vramResult.reserveVram.toFixed(1);
    document.getElementById('calc-kvVram').textContent = vramResult.kvVram.toFixed(1);

    // 上下文文本
    document.getElementById('calc-ctxLenText').textContent = ctxLen.toUpperCase();
    document.getElementById('calc-ctxLenText2').textContent = ctxLen.toUpperCase();

    // 并发数
    document.getElementById('calc-pureConcurrency').textContent = concurrencyResult.pureConcurrency;
    document.getElementById('calc-mixedConcurrency').textContent = concurrencyResult.mixedConcurrency;
}

/**
 * 生成计算过程HTML
 */
function calcGenerateProcessHtml(model, machineCount, gpuCount, gpuVram, quantType, ctxLen, vramResult, singleKvSize, kv128k, concurrencyResult) {
    const ctxLenNum = parseInt(ctxLen.replace('k', '')) * 1024;
    const singleWeightVram = model.weightVram[quantType];
    const totalGpuCount = machineCount * gpuCount;

    // 量化方式计算说明
    const quantInfo = {
        'fp16': { name: 'FP16', bits: 16, desc: '半精度浮点（不量化）' },
        '4bit': { name: '4-bit AWQ', bits: 4, desc: 'AWQ 4-bit 量化' },
        'fp8': { name: 'FP8', bits: 8, desc: '8-bit 浮点量化' },
        '8bit': { name: '8-bit', bits: 8, desc: 'INT8 量化' }
    };
    const qi = quantInfo[quantType];
    const effectiveParams = model.isMoE ? Math.round(singleWeightVram * 1024 / qi.bits) : model.params;

    let processHtml = '';

    // 步骤1：基础参数
    processHtml += `<div class="calc-step"><strong>步骤1：基础参数</strong><br>
        模型：${model.name}（${model.isMoE ? 'MoE模型，激活参数约' + effectiveParams + 'B' : '非MoE模型，参数' + model.params + 'B'}）<br>
        核心参数：层数=${model.layers}，隐藏维度=${model.dModel}<br>
        显卡配置：${machineCount}台 × ${gpuCount}卡 = ${totalGpuCount} GPU → 总显存 = ${totalGpuCount}×${gpuVram} = ${vramResult.totalVram}GB<br>
        量化方式：${qi.name}（${qi.desc}，${qi.bits}bit/参数）<br>
        &nbsp;&nbsp;&nbsp;&nbsp;单卡权重显存 = 参数量(B) × ${qi.bits}/8(字节) ≈ ${singleWeightVram}GB
    </div>`;

    // 步骤2：显存分配
    processHtml += `<div class="calc-step"><strong>步骤2：显存分配</strong><br>
        总权重显存 = 单卡权重显存 × 总GPU数 = ${singleWeightVram}×${totalGpuCount} = ${vramResult.totalWeightVram.toFixed(1)}GB<br>
        预留显存（${reserveRatio*100}%）= 总显存 × ${reserveRatio} = ${vramResult.totalVram}×${reserveRatio} = ${vramResult.reserveVram.toFixed(1)}GB<br>
        KV Cache显存 = 总显存 - 总权重显存 - 预留显存 = ${vramResult.totalVram} - ${vramResult.totalWeightVram.toFixed(1)} - ${vramResult.reserveVram.toFixed(1)} = ${vramResult.kvVram.toFixed(1)}GB
    </div>`;

    // 步骤3：KV Cache单请求大小（底层公式）
    processHtml += `<div class="calc-step"><strong>步骤3：单请求KV Cache大小（FP8精度）</strong><br>
        公式：KV Cache(GB) = (层数×上下文token数×2×隐藏维度×精度) / (8×1024³)<br>
        代入：(${model.layers}×${ctxLenNum}×2×${model.dModel}×${kvBits}) / (8×1024³) = ${singleKvSize.toFixed(2)}GB<br>
        ${model.isMoE && ctxLen === '128k' ? `<span class="text-danger">注：MoE模型128K上下文KV Cache非线性增长，实际=${kv128k.toFixed(1)}GB</span>` : ''}
    </div>`;

    // 步骤4：并发数计算
    processHtml += `<div class="calc-step"><strong>步骤4：并发数计算</strong><br>
        纯${ctxLen.toUpperCase()}并发数 = KV Cache显存 ÷ 单请求KV大小 = ${vramResult.kvVram.toFixed(1)} ÷ ${singleKvSize.toFixed(2)} = ${concurrencyResult.pureConcurrency}个<br>
        混合场景：1个128K（占用${kv128k.toFixed(1)}GB）→ 剩余KV显存 = ${vramResult.kvVram.toFixed(1)} - ${kv128k.toFixed(1)} = ${concurrencyResult.remainingKvAfter128k.toFixed(1)}GB<br>
        混合场景${ctxLen.toUpperCase()}并发数 = ${concurrencyResult.remainingKvAfter128k.toFixed(1)} ÷ ${singleKvSize.toFixed(2)} = ${concurrencyResult.mixedConcurrency}个
    </div>`;

    // 特殊提示（显存不足）
    if (vramResult.totalWeightVram > vramResult.totalVram) {
        processHtml += `<div class="calc-step bg-danger text-white"><strong>注意</strong>：当前配置下权重显存（${vramResult.totalWeightVram.toFixed(1)}GB）超过总显存（${vramResult.totalVram}GB），无法部署！建议切换量化方式或增加显卡数量。</div>`;
    }

    return processHtml;
}

/**
 * 生成 vLLM 命令
 */
function calcGenerateVllmCommand(model, modelKey, machineCount, gpuCount, quantType, ctxLen, maxSeqs) {
    const ctxLenNum = parseInt(ctxLen.replace('k', '')) * 1024;
    const totalGpuCount = machineCount * gpuCount;

    // 量化方式映射
    const quantMap = {
        '4bit': 'awq',
        'fp8': 'fp8',
        '8bit': 'gptq'
    };

    // GPU 显存利用率（根据权重占用调整）
    const gpuUtil = 0.92;

    // 构建命令参数
    let cmd = `python -m vllm.entrypoints.openai.api_server \\`
    cmd += `\n    --model ${model.modelPath} \\`;
    cmd += `\n    --tensor-parallel-size ${totalGpuCount} \\`;
    cmd += `\n    --gpu-memory-utilization ${gpuUtil} \\`;
    cmd += `\n    --max-model-len ${ctxLenNum} \\`;

    // 量化参数（4bit和8bit需要指定）
    if (quantType !== 'fp16') {
        cmd += `\n    --quantization ${quantMap[quantType]} \\`;
    }

    cmd += `\n    --max-num-seqs ${maxSeqs}`;

    // trust-remote-code 参数
    if (model.trustRemoteCode) {
        cmd += ` \\`;
        cmd += `\n    --trust-remote-code`;
    }

    return cmd;
}

/**
 * 生成参数解释 HTML
 */
function calcGenerateParamsHtml(model, machineCount, gpuCount, quantType, ctxLen, maxSeqs) {
    const ctxLenNum = parseInt(ctxLen.replace('k', '')) * 1024;
    const totalGpuCount = machineCount * gpuCount;
    const quantMap = {
        '4bit': 'awq',
        'fp8': 'fp8',
        '8bit': 'gptq'
    };

    let html = '<div class="table-responsive"><table class="table table-sm table-bordered">';
    html += '<thead class="table-light"><tr><th>参数</th><th>值</th><th>说明</th></tr></thead><tbody>';

    // --model
    html += `<tr>
        <td><code>--model</code></td>
        <td>${model.modelPath}</td>
        <td>模型路径（HuggingFace 格式）</td>
    </tr>`;

    // --tensor-parallel-size
    html += `<tr>
        <td><code>--tensor-parallel-size</code></td>
        <td>${totalGpuCount}</td>
        <td>张量并行数（${machineCount}台 × ${gpuCount}卡 = ${totalGpuCount} GPU）</td>
    </tr>`;

    // --gpu-memory-utilization
    html += `<tr>
        <td><code>--gpu-memory-utilization</code></td>
        <td>0.92</td>
        <td>GPU 显存利用率（预留 8% 给系统）</td>
    </tr>`;

    // --max-model-len
    html += `<tr>
        <td><code>--max-model-len</code></td>
        <td>${ctxLenNum}</td>
        <td>最大上下文长度（${ctxLen.toUpperCase()} = ${ctxLenNum} tokens）</td>
    </tr>`;

    // --quantization
    if (quantType !== 'fp16') {
        const quantDesc = {
            '4bit': 'AWQ 4-bit 量化',
            'fp8': 'FP8 量化',
            '8bit': 'GPTQ 8-bit 量化'
        };
        html += `<tr>
            <td><code>--quantization</code></td>
            <td>${quantMap[quantType]}</td>
            <td>量化方式：${quantDesc[quantType]}</td>
        </tr>`;
    }

    // --max-num-seqs
    html += `<tr>
        <td><code>--max-num-seqs</code></td>
        <td>${maxSeqs}</td>
        <td>最大并发序列数（基于 KV Cache 计算）</td>
    </tr>`;

    // --trust-remote-code
    if (model.trustRemoteCode) {
        html += `<tr>
            <td><code>--trust-remote-code</code></td>
            <td>-</td>
            <td>信任远程代码（部分模型需要）</td>
        </tr>`;
    }

    html += '</tbody></table></div>';

    return html;
}

/**
 * 更新 vLLM 命令展示
 */
function calcUpdateVllmCommand(model, modelKey, machineCount, gpuCount, quantType, ctxLen, concurrencyResult) {
    const maxSeqs = Math.max(1, concurrencyResult.pureConcurrency);

    // 生成命令
    const command = calcGenerateVllmCommand(model, modelKey, machineCount, gpuCount, quantType, ctxLen, maxSeqs);
    document.getElementById('calc-vllmCommand').textContent = command;

    // 生成参数解释
    const paramsHtml = calcGenerateParamsHtml(model, machineCount, gpuCount, quantType, ctxLen, maxSeqs);
    document.getElementById('calc-vllmParams').innerHTML = paramsHtml;
}

/**
 * 主计算函数
 */
function calcCalculate() {
    // 1. 获取配置参数
    const modelKey = document.getElementById('calc-modelSelect').value;
    const machineCount = parseInt(document.getElementById('calc-machineCount').value);
    const gpuCount = parseInt(document.getElementById('calc-gpuCount').value);
    const gpuVram = parseInt(document.getElementById('calc-gpuVram').value);
    const quantType = document.getElementById('calc-quantType').value;
    const ctxLen = document.getElementById('calc-ctxLen').value;
    const model = modelConfig[modelKey];

    // 2. 显存计算
    const singleWeightVram = model.weightVram[quantType];
    const vramResult = calculateVram(machineCount, gpuCount, gpuVram, singleWeightVram);

    // 3. KV Cache计算
    const singleKvSize = calcKvCacheSize(model, ctxLen, modelKey);
    const kv128k = calcKvCacheSize(model, '128k', modelKey);

    // 4. 并发数计算
    const concurrencyResult = calcConcurrency(vramResult.kvVram, singleKvSize, kv128k);

    // 5. 更新页面显示
    calcUpdateDisplay(vramResult, concurrencyResult, ctxLen);

    // 6. 更新图表
    calcUpdateChart(vramResult.totalWeightVram, vramResult.totalVram, vramResult.reserveVram, vramResult.kvVram);

    // 7. 展示计算过程
    const processHtml = calcGenerateProcessHtml(model, machineCount, gpuCount, gpuVram, quantType, ctxLen, vramResult, singleKvSize, kv128k, concurrencyResult);
    document.getElementById('calc-calcProcess').innerHTML = processHtml;

    // 8. 更新 vLLM 命令
    calcUpdateVllmCommand(model, modelKey, machineCount, gpuCount, quantType, ctxLen, concurrencyResult);
}

/**
 * 初始化下拉框选项
 */
function calcInitSelects() {
    // 初始化模型选择
    const modelSelect = document.getElementById('calc-modelSelect');
    modelSelect.innerHTML = '';
    modelGroups.forEach(group => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group.label;
        group.models.forEach(modelKey => {
            const model = modelConfig[modelKey];
            if (model) {
                const option = document.createElement('option');
                option.value = modelKey;
                option.textContent = model.isMoE ? `${model.name}（MoE）` : model.name;
                if (modelKey === defaultModel) {
                    option.selected = true;
                }
                optgroup.appendChild(option);
            }
        });
        modelSelect.appendChild(optgroup);
    });

    // 初始化机器数量
    const machineCountSelect = document.getElementById('calc-machineCount');
    machineCountSelect.innerHTML = '';
    machineCountOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        machineCountSelect.appendChild(option);
    });

    // 初始化显卡数量
    const gpuCountSelect = document.getElementById('calc-gpuCount');
    gpuCountSelect.innerHTML = '';
    gpuCountOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        gpuCountSelect.appendChild(option);
    });

    // 初始化单卡显存
    const gpuVramSelect = document.getElementById('calc-gpuVram');
    gpuVramSelect.innerHTML = '';
    gpuOptions.forEach(group => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group.label;
        group.options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.text;
            optgroup.appendChild(option);
        });
        gpuVramSelect.appendChild(optgroup);
    });

    // 初始化量化方式
    const quantSelect = document.getElementById('calc-quantType');
    quantSelect.innerHTML = '';
    quantOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        quantSelect.appendChild(option);
    });

    // 初始化上下文长度
    const ctxLenSelect = document.getElementById('calc-ctxLen');
    ctxLenSelect.innerHTML = '';
    ctxLenOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        ctxLenSelect.appendChild(option);
    });
}

// 初始化推理计算器
function initCalcPage() {
    calcInitSelects();
    calcInitChart();
    document.getElementById('calc-calcBtn').addEventListener('click', calcCalculate);
    // 页面加载时默认计算一次
    calcCalculate();
}
