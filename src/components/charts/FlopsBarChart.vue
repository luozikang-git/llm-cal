<template>
  <div class="chart-container">
    <Bar :data="chartData" :options="chartOptions" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Title } from 'chart.js'
import { formatLargeNumber } from '../../utils/formatUtils.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Title)

const props = defineProps({
  trainingFlops: {
    type: Number,
    default: 0
  },
  inferenceFlops: {
    type: Number,
    default: 0
  }
})

const chartData = computed(() => ({
  labels: ['训练 (总)', '推理 (单次)'],
  datasets: [{
    label: 'FLOPs',
    data: [props.trainingFlops, props.inferenceFlops],
    backgroundColor: ['#2383e2', '#0f7b6c']
  }]
}))

const chartOptions = {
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
          return formatLargeNumber(value)
        }
      }
    }
  }
}
</script>
