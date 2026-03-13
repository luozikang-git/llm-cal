<template>
  <div class="chart-container">
    <Doughnut :data="chartData" :options="chartOptions" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend, Title } from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend, Title)

const props = defineProps({
  weightVram: {
    type: Number,
    default: 0
  },
  reserveVram: {
    type: Number,
    default: 0
  },
  kvVram: {
    type: Number,
    default: 0
  }
})

const chartData = computed(() => ({
  labels: ['权重显存', '预留显存', 'KV Cache显存'],
  datasets: [{
    data: [props.weightVram, props.reserveVram, props.kvVram],
    backgroundColor: ['#6c757d', '#ffc107', '#198754']
  }]
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' },
    title: { display: true, text: '显存使用分布' }
  }
}
</script>
