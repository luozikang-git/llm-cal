# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

LLM Resource Calculator (大模型计算工具集) - A Vue 3 web application for calculating LLM inference and SFT training resource requirements including VRAM, concurrency, FLOPs, and time estimates.

## Commands

```bash
npm run dev      # Start dev server (port 3000, auto-opens browser)
npm run build    # Build for production → dist/
npm run preview  # Preview production build
```

## Architecture

### Entry Flow
`index.html` → `src/main.js` → `src/App.vue`

### Directory Structure

```
src/
├── components/
│   ├── pages/        # Page components (InferenceCalcPage, SftCalcPage)
│   ├── forms/        # Form inputs (BaseSelect, BaseCheckbox, CalcButton)
│   ├── results/      # Result displays (ResultCard, StatCard, CalcStep, SummaryTable)
│   ├── charts/       # Chart.js wrappers (VramDoughnutChart, VramBarChart, FlopsBarChart)
│   └── layout/       # AppLayout with sidebar navigation
├── composables/      # Vue composition API state management
│   ├── useInferenceCalculator.js  # Inference VRAM & concurrency calculations
│   └── useSftCalculator.js        # SFT training resource calculations
├── utils/            # Pure calculation functions
│   ├── kvCalculator.js   # KV Cache size & concurrency math
│   ├── sftCalculator.js  # Training VRAM, FLOPs, time estimates
│   └── formatUtils.js    # Number formatting utilities
├── config/
│   └── modelConfig.js    # Model configs (Qwen, Llama, DeepSeek), GPU options
└── assets/styles/
    └── main.css          # TailwindCSS imports
```

### Key Patterns

- **Composables** encapsulate reactive state and calculation logic; pages consume them
- **Config** (`modelConfig.js`) is the single source of truth for model parameters, GPU specs, and dropdown options
- **Utils** contain pure functions with no Vue dependencies - testable independently
- **Component naming**: Page components end with `Page.vue`, form components prefixed with `Base`

### Supported Models

Qwen2.5, Qwen3, Llama 3.1/3.2/3.3, DeepSeek-R1, DeepSeek-V series. Each model config includes layers, hidden dimension, MoE flag, and VRAM by quantization type (fp16/4bit/fp8/8bit).

## Tech Stack

- Vue 3 (Composition API, `<script setup>`)
- Vite 5 with `@` alias pointing to `src/`
- TailwindCSS with Notion-style color theme
- Chart.js / vue-chartjs for visualizations
