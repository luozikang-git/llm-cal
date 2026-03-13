// SFT 训练资源 vs 推理资源对比计算器 - 带前缀版本（用于 index.html）

// 图表实例
let sftVramChart = null;
let sftFlopsChart = null;

/**
 * 初始化图表
 */
function sftInitCharts() {
    // 显存对比图表
    sftVramChart = new Chart(
        document.getElementById('sft-vramChart'),
        {
            type: 'bar',
            data: {
                labels: ['训练', '推理'],
                datasets: [
                    {
                        label: '权重',
                        data: [0, 0],
                        backgroundColor: '#6c757d'
                    },
                    {
                        label: '梯度/优化器',
                        data: [0, 0],
                        backgroundColor: '#ffc107'
                    },
                    {
                        label: '激活/KV Cache',
                        data: [0, 0],
                        backgroundColor: '#198754'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' },
                    title: { display: true, text: '显存占用对比 (GB)' }
                },
                scales: {
                    x: { stacked: true },
                    y: { stacked: true, beginAtZero: true }
                }
            }
        }
    );

    // FLOPs 对比图表
    sftFlopsChart = new Chart(
        document.getElementById('sft-flopsChart'),
        {
            type: 'bar',
            data: {
                labels: ['训练 (总)', '推理 (单次)'],
                datasets: [{
                    label: 'FLOPs',
                    data: [0, 0],
                    backgroundColor: ['#2383e2', '#0f7b6c']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    title: { display: true, text: '算力需求对比' }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return formatLargeNumber(value);
                            }
                        }
                    }
                }
            }
        }
    );
}

/**
 * 更新显存图表
 */
function sftUpdateVramChart(trainingVram, inferenceVram) {
    sftVramChart.data.datasets[0].data = [
        trainingVram.weightVram,
        inferenceVram.weightVram
    ];
    sftVramChart.data.datasets[1].data = [
        trainingVram.gradientVram + trainingVram.optimizerVram,
        0  // 推理没有梯度/优化器
    ];
    sftVramChart.data.datasets[2].data = [
        trainingVram.activationVram,
        inferenceVram.kvVram
    ];
    sftVramChart.update();
}

/**
 * 更新 FLOPs 图表
 */
function sftUpdateFlopsChart(trainingFlops, inferenceFlops) {
    sftFlopsChart.data.datasets[0].data = [
        trainingFlops.totalFlops,
        inferenceFlops.totalFlops
    ];
    sftFlopsChart.update();
}

/**
 * 更新显存显示
 */
function sftUpdateVramDisplay(trainingVram, inferenceVram) {
    // 训练显存
    document.getElementById('sft-trainWeightVram').textContent = trainingVram.weightVram.toFixed(1);
    document.getElementById('sft-trainGradientVram').textContent = trainingVram.gradientVram.toFixed(1);
    document.getElementById('sft-trainOptimizerVram').textContent = trainingVram.optimizerVram.toFixed(1);
    document.getElementById('sft-trainActivationVram').textContent = trainingVram.activationVram.toFixed(1);
    document.getElementById('sft-trainTotalVram').textContent = trainingVram.totalVram.toFixed(1);

    // 推理显存
    document.getElementById('sft-inferWeightVram').textContent = inferenceVram.weightVram.toFixed(1);
    document.getElementById('sft-inferKvCacheVram').textContent = inferenceVram.kvCacheVram.toFixed(1);
    document.getElementById('sft-inferTotalVram').textContent = inferenceVram.totalVram.toFixed(1);

    // 倍数
    const ratio = inferenceVram.totalVram > 0 ? (trainingVram.totalVram / inferenceVram.totalVram).toFixed(1) : '∞';
    document.getElementById('sft-vramRatio').textContent = ratio;
}

/**
 * 更新 FLOPs 显示
 */
function sftUpdateFlopsDisplay(trainingFlops, inferenceFlops) {
    // 训练 FLOPs
    document.getElementById('sft-trainTotalFlops').textContent = formatLargeNumber(trainingFlops.totalFlops);
    document.getElementById('sft-trainFlopsPerStep').textContent = formatLargeNumber(trainingFlops.totalFlopsPerStep);

    // 推理 FLOPs
    document.getElementById('sft-inferTotalFlops').textContent = formatLargeNumber(inferenceFlops.totalFlops);
    document.getElementById('sft-inferPrefillFlops').textContent = formatLargeNumber(inferenceFlops.prefillFlops);

    // 倍数
    const ratio = inferenceFlops.totalFlops > 0 ? (trainingFlops.totalFlops / inferenceFlops.totalFlops).toFixed(0) : '∞';
    document.getElementById('sft-flopsRatio').textContent = ratio;
}

/**
 * 更新时间显示
 */
function sftUpdateTimeDisplay(trainingTime, inferenceTime, steps) {
    // 训练时间
    document.getElementById('sft-trainTime').textContent = formatTime(trainingTime.timeHours);
    const timePerStepMs = (trainingTime.timeSeconds / steps * 1000);
    document.getElementById('sft-trainTimePerStep').textContent = timePerStepMs.toFixed(1) + ' ms';

    // 推理时间
    document.getElementById('sft-inferLatency').textContent = inferenceTime.latencyMs.toFixed(1) + ' ms';
    document.getElementById('sft-inferPrefillTime').textContent = inferenceTime.prefillTimeMs.toFixed(1) + ' ms';

    // 吞吐量 (tokens/s)
    const throughput = inferenceTime.latencyMs > 0 ? (1000 / inferenceTime.latencyMs).toFixed(1) : '∞';
    document.getElementById('sft-inferThroughput').textContent = throughput + ' tok/s';
}

/**
 * 生成计算过程 HTML
 */
function sftGenerateProcessHtml(model, params, trainingVram, inferenceVram, trainingFlops, inferenceFlops, trainingTime, inferenceTime) {
    const { gpuCount, gpuVram, quantType, batchSize, seqLen, steps, useLora } = params;
    const bytesPerParam = getBytesPerParam(quantType);

    let html = '';

    // 训练显存计算
    html += `<div class="calc-step"><strong>训练显存计算</strong><br>
        模型: ${model.name} (${model.params}B参数，${model.isMoE ? 'MoE' : 'Dense'})<br>
        权重显存: ${model.weightVram[quantType]} GB (${quantType}量化)<br>
        梯度显存: ${model.params}B × 4 bytes × ${useLora ? '0.5%' : '100%'} = ${trainingVram.gradientVram.toFixed(1)} GB<br>
        优化器状态: ${model.params}B × 8 bytes × ${useLora ? '0.5%' : '100%'} = ${trainingVram.optimizerVram.toFixed(1)} GB<br>
        激活显存: ${batchSize} × ${model.layers} × ${model.dModel} × ${seqLen} × 2 ≈ ${trainingVram.activationVram.toFixed(1)} GB<br>
        <strong>总计: ${trainingVram.totalVram.toFixed(1)} GB</strong>
    </div>`;

    // 推理显存计算
    html += `<div class="calc-step"><strong>推理显存计算</strong><br>
        权重显存: ${inferenceVram.weightVram.toFixed(1)} GB<br>
        KV Cache: ${model.layers}层 × ${seqLen}tokens × 2 × ${model.dModel} × 8bit / 8 ≈ ${inferenceVram.kvCacheVram.toFixed(2)} GB<br>
        <strong>总计: ${inferenceVram.totalVram.toFixed(1)} GB</strong><br>
        <em>训练显存约为推理的 ${(trainingVram.totalVram / inferenceVram.totalVram).toFixed(1)} 倍</em>
    </div>`;

    // FLOPs 计算
    html += `<div class="calc-step"><strong>算力需求计算</strong><br>
        训练单步: 6 × ${model.params}B × ${batchSize * seqLen}tokens = ${formatLargeNumber(trainingFlops.totalFlopsPerStep)}<br>
        训练总计: ${formatLargeNumber(trainingFlops.totalFlopsPerStep)} × ${steps}步 = ${formatLargeNumber(trainingFlops.totalFlops)}<br>
        推理单次: 2 × ${model.params}B × ${seqLen}tokens = ${formatLargeNumber(inferenceFlops.totalFlops)}<br>
        <em>训练FLOPs约为推理的 ${(trainingFlops.totalFlops / inferenceFlops.totalFlops).toFixed(0)} 倍</em>
    </div>`;

    // 时间估算
    const gpuConfig = gpuFlopsConfig[gpuVram] || { name: 'Unknown', tflops: 200 };
    html += `<div class="calc-step"><strong>时间估算</strong><br>
        GPU: ${gpuCount}× ${gpuConfig.name} (${gpuConfig.tflops} TFLOPS)<br>
        训练: ${formatLargeNumber(trainingFlops.totalFlops)} / (${gpuCount} × ${gpuConfig.tflops}T × 35%) = ${formatTime(trainingTime.timeHours)}<br>
        推理: ${formatLargeNumber(inferenceFlops.totalFlops)} / (${gpuConfig.tflops}T × 50%) = ${inferenceTime.latencyMs.toFixed(1)} ms
    </div>`;

    // 训练建议
    if (trainingVram.totalVram > gpuCount * gpuVram) {
        html += `<div class="calc-step bg-danger text-white"><strong>显存不足警告</strong><br>
            训练需要 ${trainingVram.totalVram.toFixed(1)} GB，但只有 ${gpuCount * gpuVram} GB 可用<br>
            建议: 减小 batch size、使用 LoRA、或增加显卡数量
        </div>`;
    } else if (useLora) {
        html += `<div class="calc-step" style="border-left-color: #198754;"><strong>LoRA 优化建议</strong><br>
            使用 LoRA 显著降低了梯度(${trainingVram.gradientVram.toFixed(1)} GB)和优化器状态(${trainingVram.optimizerVram.toFixed(1)} GB)<br>
            相比全量微调节省约 ${((1 - trainingVram.totalVram / (trainingVram.totalVram + model.params * 12 / 1024)) * 100).toFixed(0)}% 显存
        </div>`;
    }

    return html;
}

/**
 * 生成对比总结
 */
function sftGenerateSummaryHtml(trainingVram, inferenceVram, trainingTime, trainingFlops, params) {
    const { gpuCount, gpuVram, steps, batchSize, seqLen } = params;
    const gpuConfig = gpuFlopsConfig[gpuVram] || { tflops: 200 };

    let html = '<div class="table-responsive"><table class="table table-sm">';
    html += '<thead><tr><th>指标</th><th>训练</th><th>推理</th><th>比值</th></tr></thead><tbody>';

    // 显存
    html += `<tr>
        <td>显存占用</td>
        <td>${trainingVram.totalVram.toFixed(1)} GB</td>
        <td>${inferenceVram.totalVram.toFixed(1)} GB</td>
        <td>${(trainingVram.totalVram / inferenceVram.totalVram).toFixed(1)}×</td>
    </tr>`;

    // 算力
    html += `<tr>
        <td>单步/单次算力</td>
        <td>${formatLargeNumber(trainingFlops.totalFlopsPerStep)} FLOPs</td>
        <td>${formatLargeNumber(inferenceVram.weightVram * 1e9 * 2)} FLOPs</td>
        <td>-</td>
    </tr>`;

    // 时间
    html += `<tr>
        <td>时间</td>
        <td>${formatTime(trainingTime.timeHours)}</td>
        <td>${(inferenceVram.weightVram * 1e9 * 2 / (gpuConfig.tflops * 1e12 * 0.5) * 1000).toFixed(1)} ms</td>
        <td>-</td>
    </tr>`;

    // 训练配置
    html += `<tr>
        <td>配置</td>
        <td colspan="3">${steps}步 × batch_size=${batchSize} × seq_len=${seqLen}</td>
    </tr>`;

    html += '</tbody></table></div>';

    return html;
}

/**
 * 主计算函数
 */
function sftCalculate() {
    // 1. 获取配置参数
    const modelKey = document.getElementById('sft-modelSelect').value;
    const gpuCount = parseInt(document.getElementById('sft-gpuCount').value);
    const gpuVram = document.getElementById('sft-gpuVram').value;
    const quantType = document.getElementById('sft-quantType').value;
    const batchSize = parseInt(document.getElementById('sft-batchSize').value);
    const seqLen = parseInt(document.getElementById('sft-seqLen').value);
    const steps = parseInt(document.getElementById('sft-steps').value);
    const useLora = document.getElementById('sft-useLora').checked;

    const model = modelConfig[modelKey];
    const params = { gpuCount, gpuVram, quantType, batchSize, seqLen, steps, useLora };

    // 2. 计算训练资源
    const trainingVram = calcTrainingVram(model, batchSize, seqLen, quantType, useLora);
    const trainingFlops = calcTrainingFlops(model, batchSize, seqLen, steps, useLora);
    const trainingTime = calcTrainingTime(trainingFlops.totalFlops, gpuCount, gpuVram);

    // 3. 计算推理资源
    const inferenceVram = calcInferenceVram(model, seqLen, quantType);
    const inferenceFlops = calcInferenceFlops(model, seqLen);
    const inferenceTime = calcInferenceTime(inferenceFlops.totalFlops, 1, gpuVram);

    // 4. 计算其他资源
    const otherResources = calcOtherResources(model, gpuCount, steps);

    // 5. 更新显示
    sftUpdateVramDisplay(trainingVram, inferenceVram);
    sftUpdateFlopsDisplay(trainingFlops, inferenceFlops);
    sftUpdateTimeDisplay(trainingTime, inferenceTime, steps);

    // 6. 更新图表
    sftUpdateVramChart(trainingVram, inferenceVram);
    sftUpdateFlopsChart(trainingFlops, inferenceFlops);

    // 7. 展示计算过程
    const processHtml = sftGenerateProcessHtml(model, params, trainingVram, inferenceVram, trainingFlops, inferenceFlops, trainingTime, inferenceTime);
    document.getElementById('sft-calcProcess').innerHTML = processHtml;

    // 8. 展示对比总结
    const summaryHtml = sftGenerateSummaryHtml(trainingVram, inferenceVram, trainingTime, trainingFlops, params);
    document.getElementById('sft-summary').innerHTML = summaryHtml;

    // 9. 更新其他资源显示
    document.getElementById('sft-cpuMemory').textContent = otherResources.cpuMemory + ' GB';
    document.getElementById('sft-recommendedCpuCores').textContent = otherResources.recommendedCpuCores + ' 核';
    document.getElementById('sft-checkpointSize').textContent = otherResources.checkpointSize.toFixed(1) + ' GB';
}

/**
 * 初始化下拉框选项
 */
function sftInitSelects() {
    // 初始化模型选择
    const modelSelect = document.getElementById('sft-modelSelect');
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

    // 初始化显卡数量
    const gpuCountSelect = document.getElementById('sft-gpuCount');
    gpuCountSelect.innerHTML = '';
    gpuCountOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        gpuCountSelect.appendChild(option);
    });

    // 初始化单卡显存
    const gpuVramSelect = document.getElementById('sft-gpuVram');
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
    const quantSelect = document.getElementById('sft-quantType');
    quantSelect.innerHTML = '';
    quantOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        quantSelect.appendChild(option);
    });

    // 初始化 Batch Size
    const batchSizeSelect = document.getElementById('sft-batchSize');
    batchSizeSelect.innerHTML = '';
    batchSizeOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        batchSizeSelect.appendChild(option);
    });

    // 初始化序列长度
    const seqLenSelect = document.getElementById('sft-seqLen');
    seqLenSelect.innerHTML = '';
    seqLenOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        seqLenSelect.appendChild(option);
    });

    // 初始化训练步数
    const stepsSelect = document.getElementById('sft-steps');
    stepsSelect.innerHTML = '';
    stepsOptions.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.text;
        if (opt.selected) option.selected = true;
        stepsSelect.appendChild(option);
    });
}

// 初始化 SFT 计算器
function initSftPage() {
    sftInitSelects();
    sftInitCharts();
    document.getElementById('sft-calcBtn').addEventListener('click', sftCalculate);

    // LoRA 复选框变化时自动计算
    document.getElementById('sft-useLora').addEventListener('change', sftCalculate);

    // 页面加载时默认计算一次
    sftCalculate();
}
