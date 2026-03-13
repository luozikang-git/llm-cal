import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

// GitHub Pages 部署配置
// 本地开发使用 '/'，GitHub Pages 使用 '/仓库名/'
const base = process.env.GITHUB_PAGES ? '/llm-resource-calculator/' : '/'

export default defineConfig({
  base,
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  server: {
    port: 3000,
    open: true
  }
})
