<template>
  <div class="container mx-auto max-w-6xl px-6 py-10">
    <h2 class="text-center text-4xl font-bold text-text-primary mb-10 tracking-tight">
      大模型部署显存&并发计算工具（支持Llama/DeepSeek/Qwen）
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
            label="显卡数量"
            :options="gpuCountOptions"
          />
          <BaseSelect
            v-model="gpuVram"
            label="单卡显存（GB）"
            :groups="gpuSelectGroups"
          />
          <BaseSelect
            v-model="quantType"
            label="量化方式"
            :options="quantOptions"
          />
          <BaseSelect
            v-model="ctxLen"
            label="上下文长度"
            :options="ctxLenOptions"
          />
          <CalcButton @click="handleCalculate">
            计算显存&并发
          </CalcButton>
        </ConfigCard>
      </div>

      <!-- 结果展示区 -->
      <div class="md:col-span-8">
        <!-- 显存分布 -->
        <ResultCard title="显存分布（GB）">
          <VramDoughnutChart
            v-if="vramResult"
            :weight-vram="Math.min(vramResult.totalWeightVram, vramResult.totalVram)"
            :reserve-vram="vramResult.reserveVram"
            :kv-vram="vramResult.kvVram"
          />
          <div v-if="vramResult" class="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
            <StatCard label="总显存" :value="vramResult.totalVram.toFixed(1)" unit="GB" color="blue" />
            <StatCard label="权重显存" :value="vramResult.totalWeightVram.toFixed(1)" unit="GB" color="gray" />
            <StatCard label="预留显存" :value="vramResult.reserveVram.toFixed(1)" unit="GB" color="orange" />
            <StatCard label="KV Cache显存" :value="vramResult.kvVram.toFixed(1)" unit="GB" color="green" />
          </div>
        </ResultCard>

        <!-- 计算过程 -->
        <ResultCard title="并发数计算过程">
          <template v-if="vramResult && concurrencyResult">
            <CalcStep title="步骤1：基础参数">
              模型：{{ model.name }}（{{ model.isMoE ? 'MoE模型，激活参数约' + effectiveParams + 'B' : '非MoE模型，参数' + model.params + 'B' }}）
              核心参数：层数={{ model.layers }}，隐藏维度={{ model.dModel }}
              显卡配置：{{ machineCount }}台 × {{ gpuCount }}卡 = {{ vramResult.totalGpuCount }} GPU → 总显存 = {{ vramResult.totalGpuCount }}×{{ gpuVram }} = {{ vramResult.totalVram }}GB
              量化方式：{{ quantInfo.name }}（{{ quantInfo.desc }}，{{ quantInfo.bits }}bit/参数）
                  单卡权重显存 = 参数量(B) × {{ quantInfo.bits }}/8(字节) ≈ {{ model.weightVram[quantType] }}GB
            </CalcStep>

            <CalcStep title="步骤2：显存分配">
              总权重显存 = 单卡权重显存 × 总GPU数 = {{ model.weightVram[quantType] }}×{{ vramResult.totalGpuCount }} = {{ vramResult.totalWeightVram.toFixed(1) }}GB
              预留显存（8%）= 总显存 × 0.08 = {{ vramResult.totalVram }}×0.08 = {{ vramResult.reserveVram.toFixed(1) }}GB
              KV Cache显存 = 总显存 - 总权重显存 - 预留显存 = {{ vramResult.totalVram }} - {{ vramResult.totalWeightVram.toFixed(1) }} - {{ vramResult.reserveVram.toFixed(1) }} = {{ vramResult.kvVram.toFixed(1) }}GB
            </CalcStep>

            <CalcStep title="步骤3：单请求KV Cache大小（FP8精度）">
              公式：KV Cache(GB) = (层数×上下文token数×2×隐藏维度×精度) / (8×1024³)
              代入：({{ model.layers }}×{{ ctxLenNum }}×2×{{ model.dModel }}×8) / (8×1024³) = {{ singleKvSize.toFixed(2) }}GB
              <span v-if="model.isMoE && ctxLen === '128k'" class="text-accent-red">
                注：MoE模型128K上下文KV Cache非线性增长，实际={{ kv128k.toFixed(1) }}GB
              </span>
            </CalcStep>

            <CalcStep title="步骤4：并发数计算">
              纯{{ ctxLen.toUpperCase() }}并发数 = KV Cache显存 ÷ 单请求KV大小 = {{ vramResult.kvVram.toFixed(1) }} ÷ {{ singleKvSize.toFixed(2) }} = {{ concurrencyResult.pureConcurrency }}个
              混合场景：1个128K（占用{{ kv128k.toFixed(1) }}GB）→ 剩余KV显存 = {{ vramResult.kvVram.toFixed(1) }} - {{ kv128k.toFixed(1) }} = {{ concurrencyResult.remainingKvAfter128k.toFixed(1) }}GB
              混合场景{{ ctxLen.toUpperCase() }}并发数 = {{ concurrencyResult.remainingKvAfter128k.toFixed(1) }} ÷ {{ singleKvSize.toFixed(2) }} = {{ concurrencyResult.mixedConcurrency }}个
            </CalcStep>

            <CalcStep v-if="vramResult.totalWeightVram > vramResult.totalVram" title="注意" :is-error="true">
              当前配置下权重显存（{{ vramResult.totalWeightVram.toFixed(1) }}GB）超过总显存（{{ vramResult.totalVram }}GB），无法部署！建议切换量化方式或增加显卡数量。
            </CalcStep>
          </template>

          <div v-if="concurrencyResult" class="mt-4">
            <h6 class="font-semibold text-sm mb-2">最终结果</h6>
            <div class="p-3 bg-accent-blue-light text-accent-blue rounded">
              纯{{ ctxLen.toUpperCase() }}上下文并发数：<strong>{{ concurrencyResult.pureConcurrency }}</strong> 个<br>
              混合场景（1个128K + {{ ctxLen.toUpperCase() }}）并发数：<strong>{{ concurrencyResult.mixedConcurrency }}</strong> 个
            </div>
          </div>
        </ResultCard>

        <!-- vLLM 执行命令 -->
        <ResultCard title="vLLM 执行命令">
          <div class="relative">
            <button
              @click="copyCommand"
              class="absolute top-2 right-2 px-3 py-1 text-xs bg-accent-blue text-white rounded hover:bg-accent-blue-dark transition-colors"
              :class="{ 'bg-accent-green': copySuccess }"
            >
              {{ copySuccess ? '已复制' : '复制' }}
            </button>
            <pre class="bg-text-primary text-gray-200 rounded p-4 overflow-x-auto text-sm font-mono leading-relaxed pr-16">{{ vllmCommand }}</pre>
          </div>
          <SummaryTable
            v-if="commandParams.length"
            :headers="['参数', '值', '说明']"
            :rows="commandParams.map(p => [p.param, p.value, p.desc])"
          />
        </ResultCard>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  modelGroups,
  modelConfig as _modelConfig,
  machineCountOptions as _machineCountOptions,
  gpuCountOptions as _gpuCountOptions,
  gpuOptions as _gpuOptions,
  quantOptions as _quantOptions,
  ctxLenOptions as _ctxLenOptions
} from '../../config/modelConfig.js'
import { useInferenceCalculator } from '../../composables/useInferenceCalculator.js'
import ConfigCard from '../results/ConfigCard.vue'
import ResultCard from '../results/ResultCard.vue'
import BaseSelect from '../forms/BaseSelect.vue'
import CalcButton from '../forms/CalcButton.vue'
import StatCard from '../results/StatCard.vue'
import CalcStep from '../results/CalcStep.vue'
import VramDoughnutChart from '../charts/VramDoughnutChart.vue'
import SummaryTable from '../results/SummaryTable.vue'

// Initialize calculator
const {
  modelKey,
  machineCount,
  gpuCount,
  gpuVram,
  quantType,
  ctxLen,
  model,
  quantInfo,
  effectiveParams,
  vramResult,
  concurrencyResult,
  singleKvSize,
  kv128k,
  calculate,
  generateVllmCommand,
  getCommandParams
} = useInferenceCalculator()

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
  _machineCountOptions.map(opt => ({ ...opt, selected: opt.value === String(machineCount.value) }))
)

const gpuCountOptions = computed(() =>
  _gpuCountOptions.map(opt => ({ ...opt, selected: opt.value === String(gpuCount.value) }))
)

const gpuSelectGroups = computed(() =>
  _gpuOptions.map(group => ({
    label: group.label,
    options: group.options
  }))
)

const quantOptions = computed(() =>
  _quantOptions.map(opt => ({ ...opt, selected: opt.value === quantType.value }))
)

const ctxLenOptions = computed(() =>
  _ctxLenOptions.map(opt => ({ ...opt, selected: opt.value === ctxLen.value }))
)

// Computed
const ctxLenNum = computed(() => parseInt(ctxLen.value.replace('k', '')) * 1024)

const vllmCommand = computed(() => {
  if (!vramResult.value) return ''
  return generateVllmCommand()
})

const commandParams = computed(() => {
  if (!vramResult.value) return []
  return getCommandParams()
})

// Methods
function handleCalculate() {
  calculate()
}

// Copy command to clipboard
const copySuccess = ref(false)
async function copyCommand() {
  try {
    await navigator.clipboard.writeText(vllmCommand.value)
    copySuccess.value = true
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  } catch (err) {
    console.error('Failed to copy:', err)
  }
}

// Initialize on mount
onMounted(() => {
  // Convert string refs to proper types
  machineCount.value = parseInt(machineCount.value)
  gpuCount.value = parseInt(gpuCount.value)
  gpuVram.value = parseInt(gpuVram.value)
  calculate()
})
</script>
