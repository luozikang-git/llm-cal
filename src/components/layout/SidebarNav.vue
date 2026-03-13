<template>
  <nav class="w-55 min-w-55 bg-bg-primary border-r border-border sticky top-0 h-screen overflow-y-auto">
    <div class="px-5 py-5 text-lg font-semibold border-b border-border text-text-primary bg-bg-secondary">
      计算工具集
    </div>
    <div class="nav-list">
      <slot />
    </div>
  </nav>
</template>

<style scoped>
@media (max-width: 768px) {
  nav {
    width: 100%;
    min-width: auto;
    height: auto;
    position: relative;
    border-right: none;
    border-bottom: 1px solid #e8e8e8;
  }
  .nav-list {
    display: flex;
    overflow-x: auto;
  }
}
</style>
