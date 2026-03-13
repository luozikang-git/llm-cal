<template>
  <div class="chart-container">
    <Bar :data="chartData" :options="chartOptions" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend, Title } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend, Title)

const props = defineProps({
  trainingVram: {
    type: Object,
    default: () => ({ weightVram: 0, gradientVram: 0, optimizerVram: 0, activationVram: 0 })
  },
  inferenceVram: {
    type: Object,
    default: () => ({ weightVram: 0, kvVram: 0 })
  }
})

const chartData = computed(() => ({
  labels: ['训练', '推理'],
  datasets: [
    {
      label: '权重',
      data: [props.trainingVram.weightVram, props.inferenceVram.weightVram],
      backgroundColor: '#6c757d'
    },
    {
      label: '梯度/优化器',
      data: [props.trainingVram.gradientVram + props.trainingVram.optimizerVram, 0],
      backgroundColor: '#ffc107'
    },
    {
      label: '激活/KV Cache',
      data: [props.trainingVram.activationVram, props.inferenceVram.kvVram],
      backgroundColor: '#198754'
    }
  ]
}))

const chartOptions = {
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
</script>
