/**
 * Pretrain Calculator Composable
 * Handles all pre-training resource calculations
 */
import { ref, computed } from 'vue'
import { modelConfig } from '../config/modelConfig.js'
import {
  calcPretrainVram,
  calcPretrainFlops,
  calcPretrainTime,
  calcOtherResources,
  calcThroughput,
  gpuFlopsConfig,
  distributedEfficiency
} from '../utils/pretrainCalculator.js'

export function usePretrainCalculator() {
  // Form state
  const modelKey = ref('qwen3-8b')
  const machineCount = ref(1)
  const gpuCount = ref(8)
  const gpuVram = ref('80')
  const quantType = ref('fp16')
  const batchSize = ref(8)
  const seqLen = ref(2048)
  const totalTokens = ref(100)  // 单位: B
  const activationType = ref('selective')
  const efficiencyType = ref('single')

  // Results
  const vramResult = ref(null)
  const flopsResult = ref(null)
  const timeResult = ref(null)
  const otherResources = ref(null)
  const throughput = ref(null)

  // Computed
  const model = computed(() => modelConfig[modelKey.value])

  const gpuConfig = computed(() => gpuFlopsConfig[gpuVram.value] || gpuFlopsConfig['80'])

  const totalGpuCount = computed(() => machineCount.value * gpuCount.value)

  const distEfficiencyValue = computed(() => distributedEfficiency[efficiencyType.value] || 0.60)

  const isVramInsufficient = computed(() => {
    if (!vramResult.value) return false
    return vramResult.value.totalVram > totalGpuCount.value * parseInt(gpuVram.value)
  })

  const vramPerGpu = computed(() => {
    if (!vramResult.value) return 0
    return vramResult.value.totalVram / totalGpuCount.value
  })

  const isVramPerGpuExceeded = computed(() => {
    if (!vramResult.value) return false
    return vramPerGpu.value > parseInt(gpuVram.value)
  })

  // Calculate function
  function calculate() {
    // 1. 计算显存
    vramResult.value = calcPretrainVram(
      model.value,
      batchSize.value,
      seqLen.value,
      quantType.value,
      activationType.value
    )

    // 2. 计算FLOPs
    flopsResult.value = calcPretrainFlops(
      model.value,
      totalTokens.value,
      activationType.value
    )

    // 3. 计算时间
    timeResult.value = calcPretrainTime(
      flopsResult.value.totalFlops,
      machineCount.value,
      gpuCount.value,
      gpuVram.value,
      efficiencyType.value
    )

    // 4. 计算其他资源
    otherResources.value = calcOtherResources(
      model.value,
      totalGpuCount.value,
      totalTokens.value
    )

    // 5. 计算吞吐量
    throughput.value = calcThroughput(
      totalTokens.value,
      timeResult.value.timeSeconds
    )
  }

  // Get current params object
  function getParams() {
    return {
      modelKey: modelKey.value,
      machineCount: machineCount.value,
      gpuCount: gpuCount.value,
      gpuVram: gpuVram.value,
      quantType: quantType.value,
      batchSize: batchSize.value,
      seqLen: seqLen.value,
      totalTokens: totalTokens.value,
      activationType: activationType.value,
      efficiencyType: efficiencyType.value
    }
  }

  return {
    // Form state
    modelKey,
    machineCount,
    gpuCount,
    gpuVram,
    quantType,
    batchSize,
    seqLen,
    totalTokens,
    activationType,
    efficiencyType,

    // Computed
    model,
    gpuConfig,
    totalGpuCount,
    distEfficiencyValue,
    isVramInsufficient,
    vramPerGpu,
    isVramPerGpuExceeded,

    // Results
    vramResult,
    flopsResult,
    timeResult,
    otherResources,
    throughput,

    // Methods
    calculate,
    getParams
  }
}
