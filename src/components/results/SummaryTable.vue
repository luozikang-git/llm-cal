<template>
  <div class="overflow-x-auto">
    <table class="w-full text-sm border border-border rounded overflow-hidden">
      <thead class="bg-bg-secondary">
        <tr>
          <th
            v-for="header in headers"
            :key="header"
            class="font-semibold text-text-secondary border-b border-border px-3 py-2.5 text-left text-xs uppercase tracking-wide"
          >
            {{ header }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, index) in rows"
          :key="index"
          class="hover:bg-bg-hover transition-colors"
        >
          <td
            v-for="(cell, cellIndex) in row"
            :key="cellIndex"
            class="px-3 py-2.5 border-b border-border align-middle"
            :class="{ 'border-b-0': index === rows.length - 1 }"
          >
            <code
              v-if="isCode(cell)"
              class="bg-bg-secondary px-1.5 py-0.5 rounded text-accent-purple text-xs font-mono"
            >
              {{ cell }}
            </code>
            <span v-else>{{ cell }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
defineProps({
  headers: {
    type: Array,
    required: true
  },
  rows: {
    type: Array,
    required: true
  }
})

// Helper to detect if cell should be rendered as code
function isCode(cell) {
  return typeof cell === 'string' && cell.startsWith('--')
}
</script>
