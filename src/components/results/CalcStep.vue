<template>
  <div
    class="my-2 px-3.5 py-3 bg-bg-secondary rounded text-sm leading-relaxed border-l-3"
    :class="[
      isError
        ? 'bg-red-50 border-l-accent-red'
        : 'border-l-accent-blue'
    ]"
  >
    <strong
      class="font-semibold block mb-1.5"
      :class="isError ? 'text-accent-red' : 'text-text-primary'"
    >
      {{ title }}
    </strong>
    <div class="whitespace-pre-line">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  isError: {
    type: Boolean,
    default: false
  }
})
</script>
