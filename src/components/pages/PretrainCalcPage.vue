<template>
  <div class="container mx-auto max-w-6xl px-6 py-10">
    <h2 class="text-center text-4xl font-bold text-text-primary mb-10 tracking-tight">
      再次预训练资源计算器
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
            v-model="gpuCount"
            label="每机GPU数"
            :options="gpuCountOptions"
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
            v-model="totalTokens"
            label="训练Tokens规模"
            :options="totalTokensOpts"
          />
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
            v-model="activationType"
            label="激活重计算策略"
            :options="activationTypeOpts"
          />
          <BaseSelect
            v-model="efficiencyType"
            label="分布式效率"
            :options="efficiencyOpts"
          />
          <CalcButton @click="handleCalculate">
            开始计算
          </CalcButton>
        </ConfigCard>
      </div>

      <!-- 结果展示区 -->
      <div class="md:col-span-8">
        <!-- 显存占用卡片 -->
        <ResultCard title="显存占用（全参数训练）">
          <div v-if="vramResult" class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="权重" :value="vramResult.weightVram.toFixed(1) + ' GB'" color="blue" />
            <StatCard label="梯度" :value="vramResult.gradientVram.toFixed(1) + ' GB'" color="orange" />
            <StatCard label="优化器" :value="vramResult.optimizerVram.toFixed(1) + ' GB'" color="orange" />
            <StatCard label="激活" :value="vramResult.activationVram.toFixed(1) + ' GB'" color="green" />
          </div>
          <div v-if="vramResult" class="mt-4 p-4 rounded bg-accent-blue-light">
            <div class="flex justify-between items-center">
              <span class="text-text-secondary">总显存需求:</span>
              <strong class="text-2xl text-accent-blue">{{ vramResult.totalVram.toFixed(1) }} GB</strong>
            </div>
            <div class="flex justify-between items-center mt-2">
              <span class="text-text-secondary">单卡显存:</span>
              <strong class="text-xl" :class="isVramPerGpuExceeded ? 'text-red-500' : 'text-accent-green'">
                {{ vramPerGpu.toFixed(1) }} GB / {{ gpuVram }} GB
              </strong>
            </div>
          </div>
          <div v-if="isVramPerGpuExceeded" class="mt-4 p-3 rounded bg-red-100 text-red-700">
            <strong>显存不足!</strong> 单卡需要 {{ vramPerGpu.toFixed(1) }} GB，但只有 {{ gpuVram }} GB 可用。
            <br>建议: 增加GPU数量、使用更大显存的显卡、或使用 Full 激活重计算。
          </div>
        </ResultCard>

        <!-- 算力需求卡片 -->
        <ResultCard title="算力需求">
          <div v-if="flopsResult" class="grid grid-cols-3 gap-4">
            <StatCard label="总 FLOPs" :value="formatLargeNumber(flopsResult.totalFlops)" color="blue" />
            <StatCard label="FLOPs系数" :value="flopsResult.flopsMultiplier + '×'" color="green" />
            <StatCard label="总Tokens" :value="formatTokens(flopsResult.totalTokensB)" color="orange" />
          </div>
          <div v-if="flopsResult" class="mt-4 p-3 rounded bg-bg-tertiary text-sm">
            <p class="text-text-secondary">
              计算公式: <code class="bg-bg-primary px-2 py-1 rounded">{{ flopsResult.flopsMultiplier }} × {{ flopsResult.totalTokensB }}B tokens × {{ flopsResult.params }}B params</code>
            </p>
            <p class="text-text-secondary mt-2">
              策略: <strong>{{ activationType === 'full' ? 'Full重计算 (系数8, 省显存)' : 'Selective重计算 (系数6, 推荐)' }}</strong>
            </p>
          </div>
        </ResultCard>

        <!-- 时间成本卡片 -->
        <ResultCard title="训练时间估算">
          <div v-if="timeResult" class="grid grid-cols-2 gap-4">
            <div class="p-4 rounded bg-accent-orange-light">
              <h6 class="text-accent-orange font-semibold mb-2">预计训练时间</h6>
              <div class="text-3xl font-bold text-accent-orange">
                {{ formatTime(timeResult.timeHours) }}
              </div>
              <small class="text-text-light">{{ timeResult.timeDays.toFixed(1) }} 天</small>
            </div>
            <div class="p-4 rounded bg-accent-green-light">
              <h6 class="text-accent-green font-semibold mb-2">训练吞吐量</h6>
              <div class="text-3xl font-bold text-accent-green">
                {{ throughput ? throughput.tokensPerSecondFormatted : '-' }}
              </div>
              <small class="text-text-light">每秒处理tokens</small>
            </div>
          </div>
          <div v-if="timeResult" class="mt-4 p-3 rounded bg-bg-tertiary text-sm">
            <div class="grid grid-cols-2 gap-2">
              <div>
                <span class="text-text-secondary">GPU配置:</span>
                <strong>{{ timeResult.totalGpuCount }}× {{ timeResult.gpuName }}</strong>
              </div>
              <div>
                <span class="text-text-secondary">有效算力:</span>
                <strong>{{ timeResult.effectiveTflops.toFixed(0) }} TFLOPS</strong>
              </div>
              <div>
                <span class="text-text-secondary">分布式效率:</span>
                <strong>{{ (timeResult.distEfficiency * 100).toFixed(0) }}%</strong>
              </div>
              <div>
                <span class="text-text-secondary">GPU利用率:</span>
                <strong>{{ (timeResult.gpuUtilization * 100).toFixed(0) }}%</strong>
              </div>
            </div>
          </div>
        </ResultCard>

        <!-- 其他资源需求卡片 -->
        <ResultCard title="其他资源需求">
          <div v-if="otherResources" class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="CPU内存" :value="otherResources.cpuMemory + ' GB'" color="gray" />
            <StatCard label="推荐CPU核数" :value="otherResources.recommendedCpuCores + ' 核'" color="gray" />
            <StatCard label="Checkpoint大小" :value="otherResources.checkpointSize.toFixed(1) + ' GB'" color="gray" />
            <StatCard label="数据存储" :value="otherResources.dataSizeGB.toFixed(1) + ' GB'" color="gray" />
          </div>
          <div v-if="otherResources" class="mt-4 p-3 rounded bg-bg-tertiary text-sm">
            <p class="text-text-secondary">
              预估训练步数: <strong>{{ formatLargeNumber(otherResources.estimatedSteps) }}</strong> 步
              (假设 batch_size={{ batchSize }}, seq_len={{ seqLen }})
            </p>
          </div>
        </ResultCard>

        <!-- 详细计算过程 -->
        <ResultCard title="详细计算过程">
          <template v-if="vramResult && flopsResult && timeResult">
            <CalcStep title="显存计算（全参数训练）">
              模型: {{ model.name }} ({{ model.params }}B参数，{{ model.isMoE ? 'MoE' : 'Dense' }})
              权重显存: {{ model.weightVram[quantType] }} GB ({{ quantType }}量化)
              梯度显存: {{ model.params }}B × 4 bytes = {{ vramResult.gradientVram.toFixed(1) }} GB
              优化器状态: {{ model.params }}B × 8 bytes = {{ vramResult.optimizerVram.toFixed(1) }} GB
              激活显存: {{ vramResult.baseActivationVram.toFixed(1) }} GB × {{ vramResult.activationFactor }} = {{ vramResult.activationVram.toFixed(1) }} GB ({{ activationType === 'full' ? 'Full重计算' : 'Selective重计算' }})
              总计: {{ vramResult.totalVram.toFixed(1) }} GB
              单卡显存: {{ vramPerGpu.toFixed(1) }} GB ({{ totalGpuCount }} GPUs)
            </CalcStep>

            <CalcStep title="FLOPs计算">
              激活重计算策略: {{ activationType === 'full' ? 'Full (系数=8)' : 'Selective (系数=6)' }}
              训练Tokens: {{ formatTokens(totalTokens) }}
              计算公式: {{ flopsResult.flopsMultiplier }} × {{ totalTokens }}B × {{ model.params }}B = {{ formatLargeNumber(flopsResult.totalFlops) }}
            </CalcStep>

            <CalcStep title="时间估算">
              GPU配置: {{ machineCount }}机 × {{ gpuCount }}卡 = {{ totalGpuCount }} × {{ gpuConfig.name }}
              单卡算力: {{ gpuConfig.tflops }} TFLOPS
              分布式效率: {{ efficiencyType === 'single' ? '单机多卡 (NVLink, 60%)' : '多机多卡 (IB, 50%)' }}
              有效算力: {{ timeResult.effectiveTflops.toFixed(0) }} TFLOPS
              训练时间: {{ formatTime(timeResult.timeHours) }}
            </CalcStep>

            <CalcStep v-if="isVramPerGpuExceeded" title="显存不足警告" :is-error="true">
              单卡需要 {{ vramPerGpu.toFixed(1) }} GB，但只有 {{ gpuVram }} GB 可用
              建议: 增加GPU数量、使用更大显存的显卡、或使用 Full 激活重计算
            </CalcStep>
          </template>
        </ResultCard>

        <!-- 总结表格 -->
        <ResultCard title="计算总结">
          <SummaryTable
            v-if="vramResult && flopsResult && timeResult"
            :headers="['指标', '数值', '备注']"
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
  totalTokensOptions,
  activationTypeOptions,
  efficiencyOptions
} from '../../config/modelConfig.js'
import { usePretrainCalculator } from '../../composables/usePretrainCalculator.js'
import { formatLargeNumber, formatTime } from '../../utils/formatUtils.js'
import ConfigCard from '../results/ConfigCard.vue'
import ResultCard from '../results/ResultCard.vue'
import BaseSelect from '../forms/BaseSelect.vue'
import CalcButton from '../forms/CalcButton.vue'
import StatCard from '../results/StatCard.vue'
import CalcStep from '../results/CalcStep.vue'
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
  totalTokens,
  activationType,
  efficiencyType,
  model,
  gpuConfig,
  totalGpuCount,
  isVramInsufficient,
  vramPerGpu,
  isVramPerGpuExceeded,
  vramResult,
  flopsResult,
  timeResult,
  otherResources,
  throughput,
  calculate
} = usePretrainCalculator()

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

const totalTokensOpts = computed(() =>
  totalTokensOptions.map(opt => ({ ...opt }))
)

const activationTypeOpts = computed(() =>
  activationTypeOptions.map(opt => ({ ...opt }))
)

const efficiencyOpts = computed(() =>
  efficiencyOptions.map(opt => ({ ...opt }))
)

// Summary table rows
const summaryRows = computed(() => {
  if (!vramResult.value || !flopsResult.value || !timeResult.value) return []

  return [
    ['模型', model.value.name, `${model.value.params}B参数`],
    ['训练Tokens', formatTokens(totalTokens.value), `${totalTokens.value}B`],
    ['总显存', `${vramResult.value.totalVram.toFixed(1)} GB`, `单卡 ${vramPerGpu.value.toFixed(1)} GB`],
    ['总FLOPs', formatLargeNumber(flopsResult.value.totalFlops), `系数 ${flopsResult.value.flopsMultiplier}`],
    ['训练时间', formatTime(timeResult.value.timeHours), `${timeResult.value.timeDays.toFixed(1)} 天`],
    ['GPU配置', `${totalGpuCount.value}× ${gpuConfig.value.name}`, `${machineCount.value}机 × ${gpuCount.value}卡`]
  ]
})

// Format tokens
function formatTokens(tokensB) {
  if (tokensB >= 1000) {
    return `${(tokensB / 1000).toFixed(1)}T tokens`
  }
  return `${tokensB}B tokens`
}

// Methods
function handleCalculate() {
  calculate()
}

// Watch relevant changes
watch([activationType, efficiencyType], () => {
  calculate()
})

// Initialize on mount
onMounted(() => {
  // Convert string refs to proper types
  machineCount.value = parseInt(machineCount.value)
  gpuCount.value = parseInt(gpuCount.value)
  batchSize.value = parseInt(batchSize.value)
  seqLen.value = parseInt(seqLen.value)
  totalTokens.value = parseInt(totalTokens.value)
  calculate()
})
</script>
