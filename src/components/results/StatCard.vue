<template>
  <div
    class="p-3 rounded text-center text-sm transition-transform hover:-translate-y-0.5"
    :class="colorClass"
  >
    <div>{{ label }}</div>
    <span class="text-2xl font-bold block mt-1">{{ value }}</span>
    <span v-if="unit" class="text-sm">{{ unit }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: {
    type: String,
    required: true
  },
  value: {
    type: [String, Number],
    required: true
  },
  unit: {
    type: String,
    default: ''
  },
  color: {
    type: String,
    default: 'blue',
    validator: (v) => ['blue', 'gray', 'orange', 'green', 'red', 'info'].includes(v)
  }
})

const colorClass = computed(() => {
  const colors = {
    blue: 'bg-accent-blue-light text-accent-blue',
    gray: 'bg-bg-hover text-text-primary',
    orange: 'bg-accent-orange-light text-accent-orange',
    green: 'bg-accent-green-light text-accent-green',
    red: 'bg-red-100 text-accent-red',
    info: 'bg-accent-blue-light text-accent-blue'
  }
  return colors[props.color] || colors.blue
})
</script>
