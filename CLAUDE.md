# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a static web application for LLM (Large Language Model) resource planning. It provides two calculators:
1. **Inference VRAM Calculator** - Estimates GPU memory usage and concurrent request capacity for model deployment
2. **SFT Training Calculator** - Compares training vs inference resource requirements

Supports models from Qwen2.5/Qwen3, Llama 3.1/3.2/3.3, and DeepSeek-R1/V series.

## Running the Application

No build process required. Simply open `index.html` in a browser, or serve it locally:

```bash
# Using Python
python -m http.server 8080

# Using npx
npx serve .
```

## Architecture

### File Structure
- `index.html` - Single-page app with tabbed navigation (calc / sft pages)
- `js/config/modelConfig.js` - Model configurations (params, layers, dimensions, VRAM per quantization)
- `js/utils/kvCalculator.js` - KV Cache size and concurrency calculations
- `js/utils/sftCalculator.js` - Training VRAM, FLOPs, and time estimation functions
- `js/index-calc.js` - Inference calculator UI logic (prefixed with `calc*`)
- `js/index-sft-calc.js` - SFT calculator UI logic (prefixed with `sft*`)
- `lib/` - External dependencies (Bootstrap CSS, Chart.js)

### Key Design Patterns

**Prefix Convention**: Functions in `index-calc.js` use `calc*` prefix, functions in `index-sft-calc.js` use `sft*` prefix to avoid naming conflicts since both scripts share the same HTML page.

**Script Load Order** (defined in index.html):
1. `modelConfig.js` - Config data
2. `kvCalculator.js` / `sftCalculator.js` - Utility functions
3. `index-calc.js` / `index-sft-calc.js` - Page logic

**Lazy Initialization**: Charts are initialized only when their tab becomes active to avoid issues with hidden DOM elements.

### Calculation Models

**KV Cache Formula**: `KV(GB) = (layers × tokens × 2 × d_model × bits) / (8 × 1024³)`

**Training VRAM Components**:
- Weight VRAM (quantized)
- Gradient VRAM (FP32, reduced with LoRA)
- Optimizer state VRAM (Adam: 2× params × FP32)
- Activation VRAM (with gradient checkpointing: 30% of full)

**MoE Models**: Use non-linear KV Cache growth factors for 128K context (defined in `moe128kKvFactor`).

## Adding New Models

1. Add model entry to `modelConfig` object in `js/config/modelConfig.js`
2. Include: `name`, `params`, `isMoE`, `layers`, `dModel`, `weightVram` (per quantization), `modelPath`, `trustRemoteCode`
3. Add model key to appropriate group in `modelGroups` array
4. If MoE with 128K context, add KV factor to `moe128kKvFactor`

## Browser Automation Testing

This project includes a `playwright-cli` skill for browser automation. See `.claude/skills/playwright-cli/SKILL.md` for available commands.

Example workflow:
```bash
playwright-cli open file:///d:/code/agents/playwright/index.html
playwright-cli snapshot
playwright-cli click e15  # based on snapshot element refs
playwright-cli close
```
