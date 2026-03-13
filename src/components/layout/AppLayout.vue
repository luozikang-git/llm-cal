<template>
  <div class="flex min-h-screen">
    <SidebarNav>
      <SidebarNavItem
        v-for="item in navItems"
        :key="item.id"
        :icon="item.icon"
        :is-active="activePage === item.id"
        @click="$emit('update:activePage', item.id)"
      >
        {{ item.label }}
      </SidebarNavItem>
    </SidebarNav>
    <main class="flex-1 overflow-y-auto bg-bg-secondary">
      <slot />
    </main>
  </div>
</template>

<script setup>
import SidebarNav from './SidebarNav.vue'
import SidebarNavItem from './SidebarNavItem.vue'

defineProps({
  activePage: {
    type: String,
    default: 'calc'
  },
  navItems: {
    type: Array,
    default: () => [
      { id: 'calc', label: '推理显存计算', icon: '📊' },
      { id: 'sft', label: 'SFT训练计算', icon: '🔧' },
      { id: 'pretrain', label: '预训练计算', icon: '🚀' }
    ]
  }
})

defineEmits(['update:activePage'])
</script>

<style scoped>
@media (max-width: 768px) {
  main {
    flex-direction: column;
  }
}
</style>
