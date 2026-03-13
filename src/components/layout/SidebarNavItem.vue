<template>
  <a
    href="#"
    class="block px-5 py-3.5 text-sm border-l-3 transition-all duration-150"
    :class="[
      isActive
        ? 'bg-accent-blue-light border-l-accent-blue text-accent-blue font-medium'
        : 'text-text-secondary border-l-transparent hover:bg-bg-hover hover:text-text-primary'
    ]"
    @click.prevent="$emit('click')"
  >
    <span class="mr-2.5">{{ icon }}</span>
    <slot />
  </a>
</template>

<script setup>
defineProps({
  icon: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: false
  }
})

defineEmits(['click'])
</script>
