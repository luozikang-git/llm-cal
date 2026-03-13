<template>
  <div class="bg-bg-primary p-6 border border-border rounded mb-4">
    <h5 class="text-base font-semibold text-text-primary mb-3">
      {{ title }}
    </h5>
    <hr class="border-0 h-px bg-border my-4">
    <slot />
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    default: '结果'
  }
})
</script>
