<template>
  <div class="mb-4">
    <label class="flex items-center cursor-pointer">
      <input
        type="checkbox"
        :checked="modelValue"
        class="w-4 h-4 text-accent-blue border-border rounded focus:ring-accent-blue"
        @change="$emit('update:modelValue', $event.target.checked)"
      >
      <span class="ml-2 text-sm text-text-primary">
        <slot>{{ label }}</slot>
      </span>
    </label>
    <p v-if="hint" class="mt-1 text-xs text-text-light">
      {{ hint }}
    </p>
  </div>
</template>

<script setup>
defineProps({
  label: {
    type: String,
    default: ''
  },
  modelValue: {
    type: Boolean,
    default: false
  },
  hint: {
    type: String,
    default: ''
  }
})

defineEmits(['update:modelValue'])
</script>
