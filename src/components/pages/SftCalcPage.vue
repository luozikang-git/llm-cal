<template>
  <div class="container mx-auto max-w-6xl px-6 py-10">
    <h2 class="text-center text-4xl font-bold text-text-primary mb-10 tracking-tight">
      SFT 训练资源 vs 推理资源对比计算器
    </h2>

    <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
      <!-- 配置区 -->
      <div class="md:col-span-4">
        <ConfigCard title="基础配置">
          <BaseSelect
            v-model="modelKey"
            label="选择模型"
            :groups="modelSelectGroups"
          />
          <BaseSelect
            v-model="machineCount"
            label="机器数量"
            :options="machineCountOptions"
          />
          <BaseSelect
            v-model="gpuVram"
            label="单卡显存（GB）"
            :groups="gpuSelectGroups"
          />
          <BaseSelect
            v-model="quantType"
            label="权重量化方式"
            :options="quantOptions"
          />
        </ConfigCard>

        <ConfigCard title="训练参数">
          <BaseSelect
            v-model="batchSize"
            label="Batch Size"
            :options="batchSizeOptions"
          />
          <BaseSelect
            v-model="seqLen"
            label="序列长度（tokens）"
            :options="seqLenOptions"
          />
          <BaseSelect
            v-model="steps"
            label="训练步数"
            :options="stepsOptions"
          />
          <BaseCheckbox
            v-model="useLora"
            label="使用 LoRA（推荐）"
            hint="LoRA 只训练约 0.5% 参数，大幅降低显存需求"
          />
          <CalcButton @click="handleCalculate">
            开始对比计算
          </CalcButton>
        </ConfigCard>
      </div>

      <!-- 结果展示区 -->
      <div class="md:col-span-8">
        <!-- 显存对比卡片 -->
        <ResultCard title="显存占用对比">
          <VramBarChart
            v-if="trainingVram && inferenceVram"
            :training-vram="trainingVram"
            :inference-vram="inferenceVram"
          />
          <div v-if="trainingVram && inferenceVram" class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <!-- 训练显存 -->
            <div class="p-3 rounded bg-accent-blue-light">
              <h6 class="text-accent-blue font-semibold mb-3">训练显存</h6>
              <div class="grid grid-cols-2 gap-2 text-center">
                <div>
                  <small class="text-text-secondary">权重</small>
                  <div class="text-xl font-bold text-text-primary">{{ trainingVram.weightVram.toFixed(1) }} GB</div>
                </div>
                <div>
                  <small class="text-text-secondary">梯度</small>
                  <div class="text-xl font-bold text-accent-orange">{{ trainingVram.gradientVram.toFixed(1) }} GB</div>
                </div>
                <div>
                  <small class="text-text-secondary">优化器</small>
                  <div class="text-xl font-bold text-accent-orange">{{ trainingVram.optimizerVram.toFixed(1) }} GB</div>
                </div>
                <div>
                  <small class="text-text-secondary">激活</small>
                  <div class="text-xl font-bold text-accent-green">{{ trainingVram.activationVram.toFixed(1) }} GB</div>
                </div>
              </div>
              <hr class="my-3 border-border">
              <div class="text-center">
                <strong class="text-2xl text-accent-blue">{{ trainingVram.totalVram.toFixed(1) }} GB</strong>
              </div>
            </div>

            <!-- 推理显存 -->
            <div class="p-3 rounded bg-accent-green-light">
              <h6 class="text-accent-green font-semibold mb-3">推理显存</h6>
              <div class="grid grid-cols-2 gap-2 text-center">
                <div>
                  <small class="text-text-secondary">权重</small>
                  <div class="text-xl font-bold text-text-primary">{{ inferenceVram.weightVram.toFixed(1) }} GB</div>
                </div>
                <div>
                  <small class="text-text-secondary">KV Cache</small>
                  <div class="text-xl font-bold text-accent-green">{{ inferenceVram.kvCacheVram.toFixed(1) }} GB</div>
                </div>
              </div>
              <hr class="my-3 border-border">
              <div class="text-center">
                <strong class="text-2xl text-accent-green">{{ inferenceVram.totalVram.toFixed(1) }} GB</strong>
              </div>
            </div>
          </div>
          <div v-if="vramRatio" class="mt-4 text-center">
            <span class="inline-block px-4 py-2 bg-accent-blue text-white rounded text-base">
              训练显存约为推理的 <strong>{{ vramRatio }}</strong> 倍
            </span>
          </div>
        </ResultCard>

        <!-- 算力对比卡片 -->
        <ResultCard title="算力需求对比">
          <FlopsBarChart
            v-if="trainingFlops && inferenceFlops"
            :training-flops="trainingFlops.totalFlops"
            :inference-flops="inferenceFlops.totalFlops"
          />
          <div v-if="trainingFlops && inferenceFlops" class="grid grid-cols-2 gap-4 mt-4">
            <StatCard label="训练总 FLOPs" :value="formatLargeNumber(trainingFlops.totalFlops)" color="blue" />
            <StatCard label="推理单次 FLOPs" :value="formatLargeNumber(inferenceFlops.totalFlops)" color="green" />
          </div>
          <div v-if="trainingFlops && inferenceFlops" class="grid grid-cols-2 gap-4 mt-2">
            <small class="text-text-light">单步 FLOPs: {{ formatLargeNumber(trainingFlops.totalFlopsPerStep) }}</small>
            <small class="text-text-light">预填充 FLOPs: {{ formatLargeNumber(inferenceFlops.prefillFlops) }}</small>
          </div>
          <div v-if="flopsRatio" class="mt-4 text-center">
            <span class="inline-block px-4 py-2 bg-accent-blue text-white rounded text-base">
              训练算力约为推理的 <strong>{{ flopsRatio }}</strong> 倍
            </span>
          </div>
        </ResultCard>

        <!-- 时间对比卡片 -->
        <ResultCard title="时间成本对比">
          <div v-if="trainingTime && inferenceTime" class="grid grid-cols-2 gap-4">
            <div class="p-4 rounded bg-accent-orange-light">
              <h6 class="text-accent-orange font-semibold mb-2">训练时间</h6>
              <div class="text-3xl font-bold text-accent-orange">
                {{ formatTime(trainingTime.timeHours) }}
              </div>
              <small class="text-text-light">单步耗时: {{ (trainingTime.timeSeconds / steps * 1000).toFixed(1) }} ms</small>
            </div>
            <div class="p-4 rounded bg-accent-green-light">
              <h6 class="text-accent-green font-semibold mb-2">推理延迟</h6>
              <div class="text-3xl font-bold text-accent-green">
                {{ inferenceTime.latencyMs.toFixed(1) }} ms
              </div>
              <small class="text-text-light">预填充: {{ inferenceTime.prefillTimeMs.toFixed(1) }} ms</small>
              <br>
              <small class="text-text-light">吞吐量: {{ inferenceTime.latencyMs > 0 ? (1000 / inferenceTime.latencyMs).toFixed(1) : '∞' }} tok/s</small>
            </div>
          </div>
        </ResultCard>

        <!-- 其他资源对比卡片 -->
        <ResultCard title="其他资源需求">
          <div v-if="otherResources" class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="CPU 内存" :value="otherResources.cpuMemory + ' GB'" color="gray" />
            <StatCard label="推荐 CPU 核数" :value="otherResources.recommendedCpuCores + ' 核'" color="gray" />
            <StatCard label="Checkpoint 大小" :value="otherResources.checkpointSize.toFixed(1) + ' GB'" color="gray" />
            <StatCard label="数据带宽" value="~500 MB/s" color="gray" />
          </div>
        </ResultCard>

        <!-- 详细计算过程 -->
        <ResultCard title="详细计算过程">
          <template v-if="trainingVram && inferenceVram && trainingFlops && inferenceFlops && trainingTime">
            <CalcStep title="训练显存计算">
              模型: {{ model.name }} ({{ model.params }}B参数，{{ model.isMoE ? 'MoE' : 'Dense' }})
              权重显存: {{ model.weightVram[quantType] }} GB ({{ quantType }}量化)
              梯度显存: {{ model.params }}B × 4 bytes × {{ useLora ? '0.5%' : '100%' }} = {{ trainingVram.gradientVram.toFixed(1) }} GB
              优化器状态: {{ model.params }}B × 8 bytes × {{ useLora ? '0.5%' : '100%' }} = {{ trainingVram.optimizerVram.toFixed(1) }} GB
              激活显存: {{ batchSize }} × {{ model.layers }} × {{ model.dModel }} × {{ seqLen }} × 2 ≈ {{ trainingVram.activationVram.toFixed(1) }} GB
              总计: {{ trainingVram.totalVram.toFixed(1) }} GB
            </CalcStep>

            <CalcStep title="推理显存计算">
              权重显存: {{ inferenceVram.weightVram.toFixed(1) }} GB
              KV Cache: {{ model.layers }}层 × {{ seqLen }}tokens × 2 × {{ model.dModel }} × 8bit / 8 ≈ {{ inferenceVram.kvCacheVram.toFixed(2) }} GB
              总计: {{ inferenceVram.totalVram.toFixed(1) }} GB
              训练显存约为推理的 {{ (trainingVram.totalVram / inferenceVram.totalVram).toFixed(1) }} 倍
            </CalcStep>

            <CalcStep title="算力需求计算">
              训练单步: 6 × {{ model.params }}B × {{ batchSize * seqLen }}tokens = {{ formatLargeNumber(trainingFlops.totalFlopsPerStep) }}
              训练总计: {{ formatLargeNumber(trainingFlops.totalFlopsPerStep) }} × {{ steps }}步 = {{ formatLargeNumber(trainingFlops.totalFlops) }}
              推理单次: 2 × {{ model.params }}B × {{ seqLen }}tokens = {{ formatLargeNumber(inferenceFlops.totalFlops) }}
              训练FLOPs约为推理的 {{ (trainingFlops.totalFlops / inferenceFlops.totalFlops).toFixed(0) }} 倍
            </CalcStep>

            <CalcStep title="时间估算">
              GPU: {{ gpuCount }}× {{ gpuConfig.name }} ({{ gpuConfig.tflops }} TFLOPS)
              训练: {{ formatLargeNumber(trainingFlops.totalFlops) }} / ({{ gpuCount }} × {{ gpuConfig.tflops }}T × 35%) = {{ formatTime(trainingTime.timeHours) }}
              推理: {{ formatLargeNumber(inferenceFlops.totalFlops) }} / ({{ gpuConfig.tflops }}T × 50%) = {{ inferenceTime.latencyMs.toFixed(1) }} ms
            </CalcStep>

            <CalcStep v-if="isVramInsufficient" title="显存不足警告" :is-error="true">
              训练需要 {{ trainingVram.totalVram.toFixed(1) }} GB，但只有 {{ gpuCount * parseInt(gpuVram) }} GB 可用
              建议: 减小 batch size、使用 LoRA、或增加显卡数量
            </CalcStep>

            <CalcStep v-else-if="useLora" title="LoRA 优化建议">
              使用 LoRA 显著降低了梯度({{ trainingVram.gradientVram.toFixed(1) }} GB)和优化器状态({{ trainingVram.optimizerVram.toFixed(1) }} GB)
              相比全量微调节省约 {{ ((1 - trainingVram.totalVram / (trainingVram.totalVram + model.params * 12 / 1024)) * 100).toFixed(0) }}% 显存
            </CalcStep>
          </template>
        </ResultCard>

        <!-- 对比总结表格 -->
        <ResultCard title="对比总结">
          <SummaryTable
            v-if="trainingVram && inferenceVram && trainingTime && trainingFlops"
            :headers="['指标', '训练', '推理', '比值']"
            :rows="summaryRows"
          />
        </ResultCard>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  modelGroups,
  modelConfig as _modelConfig,
  machineCountOptions as _machineCountOptions,
  gpuCountOptions as _gpuCountOptions,
  gpuOptions as _gpuOptions,
  quantOptions as _quantOptions,
  batchSizeOptions as _batchSizeOptions,
  seqLenOptions as _seqLenOptions,
  stepsOptions as _stepsOptions
} from '../../config/modelConfig.js'
import { useSftCalculator } from '../../composables/useSftCalculator.js'
import { formatLargeNumber, formatTime } from '../../utils/formatUtils.js'
import ConfigCard from '../results/ConfigCard.vue'
import ResultCard from '../results/ResultCard.vue'
import BaseSelect from '../forms/BaseSelect.vue'
import BaseCheckbox from '../forms/BaseCheckbox.vue'
import CalcButton from '../forms/CalcButton.vue'
import StatCard from '../results/StatCard.vue'
import CalcStep from '../results/CalcStep.vue'
import VramBarChart from '../charts/VramBarChart.vue'
import FlopsBarChart from '../charts/FlopsBarChart.vue'
import SummaryTable from '../results/SummaryTable.vue'

// Initialize calculator
const {
  modelKey,
  machineCount,
  gpuCount,
  gpuVram,
  quantType,
  batchSize,
  seqLen,
  steps,
  useLora,
  model,
  gpuConfig,
  vramRatio,
  flopsRatio,
  isVramInsufficient,
  trainingVram,
  inferenceVram,
  trainingFlops,
  inferenceFlops,
  trainingTime,
  inferenceTime,
  otherResources,
  calculate
} = useSftCalculator()

// Select options
const modelSelectGroups = computed(() =>
  modelGroups.map(group => ({
    label: group.label,
    options: group.models.map(key => {
      const m = _modelConfig[key]
      return {
        value: key,
        text: m.isMoE ? `${m.name}（MoE）` : m.name
      }
    })
  }))
)

const machineCountOptions = computed(() =>
  _machineCountOptions.map(opt => ({ ...opt }))
)

const gpuCountOptions = computed(() =>
  _gpuCountOptions.map(opt => ({ ...opt }))
)

const gpuSelectGroups = computed(() =>
  _gpuOptions.map(group => ({
    label: group.label,
    options: group.options
  }))
)

const quantOptions = computed(() =>
  _quantOptions.map(opt => ({ ...opt }))
)

const batchSizeOptions = computed(() =>
  _batchSizeOptions.map(opt => ({ ...opt }))
)

const seqLenOptions = computed(() =>
  _seqLenOptions.map(opt => ({ ...opt }))
)

const stepsOptions = computed(() =>
  _stepsOptions.map(opt => ({ ...opt }))
)

// Summary table rows
const summaryRows = computed(() => {
  if (!trainingVram.value || !inferenceVram.value || !trainingTime.value || !trainingFlops.value) return []

  return [
    ['显存占用', `${trainingVram.value.totalVram.toFixed(1)} GB`, `${inferenceVram.value.totalVram.toFixed(1)} GB`, `${(trainingVram.value.totalVram / inferenceVram.value.totalVram).toFixed(1)}×`],
    ['单步/单次算力', `${formatLargeNumber(trainingFlops.value.totalFlopsPerStep)} FLOPs`, `${formatLargeNumber(inferenceVram.value.weightVram * 1e9 * 2)} FLOPs`, '-'],
    ['时间', formatTime(trainingTime.value.timeHours), `${(inferenceVram.value.weightVram * 1e9 * 2 / (gpuConfig.value.tflops * 1e12 * 0.5) * 1000).toFixed(1)} ms`, '-'],
    ['配置', `${steps.value}步 × batch_size=${batchSize.value} × seq_len=${seqLen.value}`, '-', '-']
  ]
})

// Methods
function handleCalculate() {
  calculate()
}

// Watch useLora changes
watch(useLora, () => {
  calculate()
})

// Initialize on mount
onMounted(() => {
  // Convert string refs to proper types
  gpuCount.value = parseInt(gpuCount.value)
  batchSize.value = parseInt(batchSize.value)
  seqLen.value = parseInt(seqLen.value)
  steps.value = parseInt(steps.value)
  calculate()
})
</script>
