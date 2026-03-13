/**
 * SFT Calculator Composable
 * Handles all SFT training resource calculations
 */
import { ref, computed } from 'vue'
import { modelConfig } from '../config/modelConfig.js'
import {
  calcTrainingVram,
  calcInferenceVram,
  calcTrainingFlops,
  calcInferenceFlops,
  calcTrainingTime,
  calcInferenceTime,
  calcOtherResources,
  gpuFlopsConfig
} from '../utils/sftCalculator.js'

export function useSftCalculator() {
  // Form state
  const modelKey = ref('qwen3-8b')
  const machineCount = ref('1')
  const gpuCount = ref(8)
  const gpuVram = ref('80')
  const quantType = ref('fp16')
  const batchSize = ref(8)
  const seqLen = ref(2048)
  const steps = ref(1000)
  const useLora = ref(true)

  // Results
  const trainingVram = ref(null)
  const inferenceVram = ref(null)
  const trainingFlops = ref(null)
  const inferenceFlops = ref(null)
  const trainingTime = ref(null)
  const inferenceTime = ref(null)
  const otherResources = ref(null)

  // Computed
  const model = computed(() => modelConfig[modelKey.value])

  const gpuConfig = computed(() => gpuFlopsConfig[gpuVram.value] || gpuFlopsConfig['80'])

  const totalGpuCount = computed(() => parseInt(machineCount.value) * gpuCount.value)

  const vramRatio = computed(() => {
    if (!trainingVram.value || !inferenceVram.value) return 0
    return inferenceVram.value.totalVram > 0
      ? (trainingVram.value.totalVram / inferenceVram.value.totalVram).toFixed(1)
      : '∞'
  })

  const flopsRatio = computed(() => {
    if (!trainingFlops.value || !inferenceFlops.value) return 0
    return inferenceFlops.value.totalFlops > 0
      ? (trainingFlops.value.totalFlops / inferenceFlops.value.totalFlops).toFixed(0)
      : '∞'
  })

  const isVramInsufficient = computed(() => {
    if (!trainingVram.value) return false
    return trainingVram.value.totalVram > gpuCount.value * parseInt(gpuVram.value)
  })

  // Calculate function
  function calculate() {
    // Training resources
    trainingVram.value = calcTrainingVram(
      model.value,
      batchSize.value,
      seqLen.value,
      quantType.value,
      useLora.value
    )

    trainingFlops.value = calcTrainingFlops(
      model.value,
      batchSize.value,
      seqLen.value,
      steps.value,
      useLora.value
    )

    trainingTime.value = calcTrainingTime(
      trainingFlops.value.totalFlops,
      totalGpuCount.value,
      gpuVram.value
    )

    // Inference resources
    inferenceVram.value = calcInferenceVram(
      model.value,
      seqLen.value,
      quantType.value
    )

    inferenceFlops.value = calcInferenceFlops(
      model.value,
      seqLen.value
    )

    inferenceTime.value = calcInferenceTime(
      inferenceFlops.value.totalFlops,
      1,
      gpuVram.value
    )

    // Other resources
    otherResources.value = calcOtherResources(
      model.value,
      gpuCount.value,
      steps.value
    )
  }

  // Get current params object
  function getParams() {
    return {
      machineCount: machineCount.value,
      gpuCount: gpuCount.value,
      gpuVram: gpuVram.value,
      quantType: quantType.value,
      batchSize: batchSize.value,
      seqLen: seqLen.value,
      steps: steps.value,
      useLora: useLora.value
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
    steps,
    useLora,

    // Computed
    model,
    gpuConfig,
    totalGpuCount,
    vramRatio,
    flopsRatio,
    isVramInsufficient,

    // Results
    trainingVram,
    inferenceVram,
    trainingFlops,
    inferenceFlops,
    trainingTime,
    inferenceTime,
    otherResources,

    // Methods
    calculate,
    getParams
  }
}
