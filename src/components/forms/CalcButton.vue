<template>
  <button
    class="w-full px-4 py-2.5 text-sm font-medium text-white bg-accent-blue border-none rounded cursor-pointer transition-colors"
    @click="$emit('click')"
    @mouseover="$event.target.style.backgroundColor = '#1a6fc9'"
    @mouseout="$event.target.style.backgroundColor = '#2383e2'"
    @mousedown="$event.target.style.backgroundColor = '#1560b5'"
  >
    <slot>计算</slot>
  </button>
</template>

<script setup>
defineEmits(['click'])
</script>
