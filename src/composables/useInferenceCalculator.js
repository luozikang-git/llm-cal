/**
 * Inference Calculator Composable
 * Handles all inference VRAM and concurrency calculations
 */
import { ref, computed } from 'vue'
import { modelConfig, reserveRatio, kvBits } from '../config/modelConfig.js'
import { calcKvCacheSize, calculateVram, calcConcurrency } from '../utils/kvCalculator.js'

export function useInferenceCalculator() {
  // Form state
  const modelKey = ref('qwen3-8b')
  const machineCount = ref(1)
  const gpuCount = ref(8)
  const gpuVram = ref(80)
  const quantType = ref('fp16')
  const ctxLen = ref('8k')

  // Results
  const vramResult = ref(null)
  const concurrencyResult = ref(null)
  const singleKvSize = ref(0)
  const kv128k = ref(0)

  // Computed
  const model = computed(() => modelConfig[modelKey.value])

  const quantInfo = computed(() => {
    const info = {
      'fp16': { name: 'FP16', bits: 16, desc: '半精度浮点（不量化）' },
      '4bit': { name: '4-bit AWQ', bits: 4, desc: 'AWQ 4-bit 量化' },
      'fp8': { name: 'FP8', bits: 8, desc: '8-bit 浮点量化' },
      '8bit': { name: '8-bit', bits: 8, desc: 'INT8 量化' }
    }
    return info[quantType.value]
  })

  const effectiveParams = computed(() => {
    if (model.value.isMoE) {
      return Math.round(model.value.weightVram[quantType.value] * 1024 / quantInfo.value.bits)
    }
    return model.value.params
  })

  // Calculate function
  function calculate() {
    const singleWeightVram = model.value.weightVram[quantType.value]
    vramResult.value = calculateVram(
      machineCount.value,
      gpuCount.value,
      gpuVram.value,
      singleWeightVram
    )

    singleKvSize.value = calcKvCacheSize(model.value, ctxLen.value, modelKey.value)
    kv128k.value = calcKvCacheSize(model.value, '128k', modelKey.value)

    concurrencyResult.value = calcConcurrency(vramResult.value.kvVram, singleKvSize.value, kv128k.value)
  }

  // Generate vLLM command
  function generateVllmCommand() {
    const totalGpuCount = machineCount.value * gpuCount.value
    const ctxLenNum = parseInt(ctxLen.value.replace('k', '')) * 1024
    const maxSeqs = Math.max(1, concurrencyResult.value?.pureConcurrency || 1)
    const gpuUtil = 0.92

    const quantMap = {
      '4bit': 'awq',
      'fp8': 'fp8',
      '8bit': 'gptq'
    }

    let cmd = `python -m vllm.entrypoints.openai.api_server \\`
    cmd += `\n    --model ${model.value.modelPath} \\`
    cmd += `\n    --tensor-parallel-size ${totalGpuCount} \\`
    cmd += `\n    --gpu-memory-utilization ${gpuUtil} \\`
    cmd += `\n    --max-model-len ${ctxLenNum} \\`

    if (quantType.value !== 'fp16') {
      cmd += `\n    --quantization ${quantMap[quantType.value]} \\`
    }

    cmd += `\n    --max-num-seqs ${maxSeqs}`

    if (model.value.trustRemoteCode) {
      cmd += ` \\`
      cmd += `\n    --trust-remote-code`
    }

    return cmd
  }

  // Generate command parameters table
  function getCommandParams() {
    const totalGpuCount = machineCount.value * gpuCount.value
    const ctxLenNum = parseInt(ctxLen.value.replace('k', '')) * 1024
    const maxSeqs = Math.max(1, concurrencyResult.value?.pureConcurrency || 1)

    const quantMap = {
      '4bit': 'awq',
      'fp8': 'fp8',
      '8bit': 'gptq'
    }

    const quantDesc = {
      '4bit': 'AWQ 4-bit 量化',
      'fp8': 'FP8 量化',
      '8bit': 'GPTQ 8-bit 量化'
    }

    const params = [
      { param: '--model', value: model.value.modelPath, desc: '模型路径（HuggingFace 格式）' },
      { param: '--tensor-parallel-size', value: totalGpuCount, desc: `张量并行数（${machineCount.value}台 × ${gpuCount.value}卡 = ${totalGpuCount} GPU）` },
      { param: '--gpu-memory-utilization', value: '0.92', desc: 'GPU 显存利用率（预留 8% 给系统）' },
      { param: '--max-model-len', value: ctxLenNum, desc: `最大上下文长度（${ctxLen.value.toUpperCase()} = ${ctxLenNum} tokens）` }
    ]

    if (quantType.value !== 'fp16') {
      params.push({
        param: '--quantization',
        value: quantMap[quantType.value],
        desc: `量化方式：${quantDesc[quantType.value]}`
      })
    }

    params.push({
      param: '--max-num-seqs',
      value: maxSeqs,
      desc: '最大并发序列数（基于 KV Cache 计算）'
    })

    if (model.value.trustRemoteCode) {
      params.push({
        param: '--trust-remote-code',
        value: '-',
        desc: '信任远程代码（部分模型需要）'
      })
    }

    return params
  }

  return {
    // Form state
    modelKey,
    machineCount,
    gpuCount,
    gpuVram,
    quantType,
    ctxLen,

    // Computed
    model,
    quantInfo,
    effectiveParams,

    // Results
    vramResult,
    concurrencyResult,
    singleKvSize,
    kv128k,

    // Methods
    calculate,
    generateVllmCommand,
    getCommandParams
  }
}
