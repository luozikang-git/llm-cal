<template>
  <div class="mb-4">
    <label v-if="label" class="block text-sm font-medium text-text-secondary mb-1.5">
      {{ label }}
    </label>
    <select
      :value="modelValue"
      class="w-full px-2.5 py-2 text-sm text-text-primary bg-bg-primary border border-border rounded cursor-pointer transition-colors appearance-none"
      style="background-image: url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 12 12%27%3E%3Cpath fill=%27%23787774%27 d=%27M6 8L1 3h10z%27/%3E%3C/svg%3E'); background-repeat: no-repeat; background-position: right 10px center; padding-right: 28px;"
      @change="$emit('update:modelValue', $event.target.value)"
      @mouseover="$event.target.style.backgroundColor = '#efefef'"
      @mouseout="$event.target.style.backgroundColor = '#ffffff'"
      @focus="$event.target.style.borderColor = '#2383e2'; $event.target.style.backgroundColor = '#ffffff'; $event.target.style.outline = 'none'"
      @blur="$event.target.style.borderColor = '#e8e8e8'"
    >
      <optgroup
        v-for="group in groups"
        :key="group.label"
        :label="group.label"
      >
        <option
          v-for="option in group.options"
          :key="option.value"
          :value="option.value"
        >
          {{ option.text }}
        </option>
      </optgroup>
      <option
        v-for="option in flatOptions"
        :key="option.value"
        :value="option.value"
      >
        {{ option.text }}
      </option>
    </select>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: {
    type: String,
    default: ''
  },
  modelValue: {
    type: [String, Number],
    default: ''
  },
  options: {
    type: Array,
    default: () => []
  },
  groups: {
    type: Array,
    default: () => []
  }
})

defineEmits(['update:modelValue'])

// If no groups, treat options as flat list
const flatOptions = computed(() => {
  return props.groups.length === 0 ? props.options : []
})
</script>
