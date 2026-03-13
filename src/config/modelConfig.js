// 全模型核心参数配置（含Llama/DeepSeek/Qwen，含层数/隐藏维度）
export const modelConfig = {
    // ==================== Qwen2.5 系列 ====================
    "qwen25-7b": {
        name: "Qwen2.5-7B",
        params: 7,
        isMoE: false,
        layers: 28,
        dModel: 3584,
        weightVram: { "fp16": 14, "4bit": 4.5, "fp8": 9, "8bit": 14 },
        modelPath: "Qwen/Qwen2.5-7B-Instruct",
        trustRemoteCode: false
    },
    "qwen25-14b": {
        name: "Qwen2.5-14B",
        params: 14,
        isMoE: false,
        layers: 48,
        dModel: 5120,
        weightVram: { "fp16": 28, "4bit": 9, "fp8": 18, "8bit": 28 },
        modelPath: "Qwen/Qwen2.5-14B-Instruct",
        trustRemoteCode: false
    },
    "qwen25-32b": {
        name: "Qwen2.5-32B",
        params: 32,
        isMoE: true,
        layers: 64,
        dModel: 5120,
        weightVram: { "fp16": 64, "4bit": 20, "fp8": 32, "8bit": 36 },
        modelPath: "Qwen/Qwen2.5-32B-Instruct",
        trustRemoteCode: false
    },
    "qwen25-72b": {
        name: "Qwen2.5-72B",
        params: 72,
        isMoE: false,
        layers: 80,
        dModel: 8192,
        weightVram: { "fp16": 144, "4bit": 45, "fp8": 90, "8bit": 144 },
        modelPath: "Qwen/Qwen2.5-72B-Instruct",
        trustRemoteCode: false
    },

    // ==================== Qwen3 系列 ====================
    "qwen3-8b": {
        name: "Qwen3-8B",
        params: 8,
        isMoE: false,
        layers: 36,
        dModel: 4096,
        weightVram: { "fp16": 16, "4bit": 5, "fp8": 10, "8bit": 16 },
        modelPath: "Qwen/Qwen3-8B",
        trustRemoteCode: false
    },
    "qwen3-14b": {
        name: "Qwen3-14B",
        params: 14,
        isMoE: false,
        layers: 40,
        dModel: 5120,
        weightVram: { "fp16": 28, "4bit": 9, "fp8": 18, "8bit": 28 },
        modelPath: "Qwen/Qwen3-14B",
        trustRemoteCode: false
    },
    "qwen3-32b": {
        name: "Qwen3-32B",
        params: 32,
        isMoE: false,
        layers: 64,
        dModel: 5120,
        weightVram: { "fp16": 64, "4bit": 20, "fp8": 32, "8bit": 36 },
        modelPath: "Qwen/Qwen3-32B",
        trustRemoteCode: false
    },
    "qwen3-235b": {
        name: "Qwen3-235B-A22B",
        params: 235,
        isMoE: true,
        layers: 94,
        dModel: 4096,
        weightVram: { "fp16": 44, "4bit": 14, "fp8": 28, "8bit": 44 },
        modelPath: "Qwen/Qwen3-235B-A22B",
        trustRemoteCode: true
    },

    // ==================== Llama 3.1 系列 ====================
    "llama31-8b": {
        name: "Llama 3.1-8B",
        params: 8,
        isMoE: false,
        layers: 32,
        dModel: 4096,
        weightVram: { "fp16": 16, "4bit": 5, "fp8": 10, "8bit": 16 },
        modelPath: "meta-llama/Llama-3.1-8B-Instruct",
        trustRemoteCode: false
    },
    "llama31-70b": {
        name: "Llama 3.1-70B",
        params: 70,
        isMoE: false,
        layers: 80,
        dModel: 8192,
        weightVram: { "fp16": 140, "4bit": 45, "fp8": 70, "8bit": 88 },
        modelPath: "meta-llama/Llama-3.1-70B-Instruct",
        trustRemoteCode: false
    },
    "llama31-405b": {
        name: "Llama 3.1-405B",
        params: 405,
        isMoE: true,
        layers: 126,
        dModel: 16384,
        weightVram: { "fp16": 810, "4bit": 250, "fp8": 405, "8bit": 500 },
        modelPath: "meta-llama/Llama-3.1-405B-Instruct",
        trustRemoteCode: false
    },

    // ==================== Llama 3.2 系列 ====================
    "llama32-1b": {
        name: "Llama 3.2-1B",
        params: 1,
        isMoE: false,
        layers: 16,
        dModel: 2048,
        weightVram: { "fp16": 2, "4bit": 0.6, "fp8": 1.2, "8bit": 2 },
        modelPath: "meta-llama/Llama-3.2-1B-Instruct",
        trustRemoteCode: false
    },
    "llama32-3b": {
        name: "Llama 3.2-3B",
        params: 3,
        isMoE: false,
        layers: 28,
        dModel: 3072,
        weightVram: { "fp16": 6, "4bit": 2, "fp8": 4, "8bit": 6 },
        modelPath: "meta-llama/Llama-3.2-3B-Instruct",
        trustRemoteCode: false
    },

    // ==================== Llama 3.3 系列 ====================
    "llama33-70b": {
        name: "Llama 3.3-70B",
        params: 70,
        isMoE: false,
        layers: 80,
        dModel: 8192,
        weightVram: { "fp16": 140, "4bit": 45, "fp8": 70, "8bit": 88 },
        modelPath: "meta-llama/Llama-3.3-70B-Instruct",
        trustRemoteCode: false
    },

    // ==================== DeepSeek-R1 系列 ====================
    "deepseek-r1-1.5b": {
        name: "DeepSeek-R1-1.5B",
        params: 1.5,
        isMoE: false,
        layers: 28,
        dModel: 1536,
        weightVram: { "fp16": 3, "4bit": 1, "fp8": 2, "8bit": 3 },
        modelPath: "deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B",
        trustRemoteCode: true
    },
    "deepseek-r1-7b": {
        name: "DeepSeek-R1-7B",
        params: 7,
        isMoE: false,
        layers: 28,
        dModel: 3584,
        weightVram: { "fp16": 14, "4bit": 4.5, "fp8": 9, "8bit": 14 },
        modelPath: "deepseek-ai/DeepSeek-R1-Distill-Qwen-7B",
        trustRemoteCode: true
    },
    "deepseek-r1-14b": {
        name: "DeepSeek-R1-14B",
        params: 14,
        isMoE: false,
        layers: 40,
        dModel: 5120,
        weightVram: { "fp16": 28, "4bit": 9, "fp8": 18, "8bit": 28 },
        modelPath: "deepseek-ai/DeepSeek-R1-Distill-Qwen-14B",
        trustRemoteCode: true
    },
    "deepseek-r1-32b": {
        name: "DeepSeek-R1-32B",
        params: 32,
        isMoE: false,
        layers: 64,
        dModel: 5120,
        weightVram: { "fp16": 64, "4bit": 20, "fp8": 32, "8bit": 36 },
        modelPath: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
        trustRemoteCode: true
    },
    "deepseek-r1-8b": {
        name: "DeepSeek-R1-8B",
        params: 8,
        isMoE: false,
        layers: 32,
        dModel: 4096,
        weightVram: { "fp16": 16, "4bit": 5, "fp8": 10, "8bit": 16 },
        modelPath: "deepseek-ai/DeepSeek-R1-Distill-Llama-8B",
        trustRemoteCode: false
    },
    "deepseek-r1-70b": {
        name: "DeepSeek-R1-70B",
        params: 70,
        isMoE: false,
        layers: 80,
        dModel: 8192,
        weightVram: { "fp16": 140, "4bit": 45, "fp8": 70, "8bit": 88 },
        modelPath: "deepseek-ai/DeepSeek-R1-Distill-Llama-70B",
        trustRemoteCode: false
    },

    // ==================== DeepSeek-V 系列 ====================
    "deepseek-v2.5": {
        name: "DeepSeek-V2.5",
        params: 236,
        isMoE: true,
        layers: 60,
        dModel: 5120,
        weightVram: { "fp16": 47, "4bit": 15, "fp8": 30, "8bit": 47 },
        modelPath: "deepseek-ai/DeepSeek-V2.5",
        trustRemoteCode: true
    },
    "deepseek-v3": {
        name: "DeepSeek-V3",
        params: 671,
        isMoE: true,
        layers: 61,
        dModel: 2048,
        weightVram: { "fp16": 134, "4bit": 42, "fp8": 84, "8bit": 134 },
        modelPath: "deepseek-ai/DeepSeek-V3",
        trustRemoteCode: true
    }
};

// MoE模型128K KV Cache非线性增长系数（实测值）
export const moe128kKvFactor = {
    "qwen25-32b": 6,
    "qwen3-235b": 8,
    "llama31-405b": 8,
    "deepseek-v2.5": 5,
    "deepseek-v3": 5.6
};

// 预留显存比例（8%）
export const reserveRatio = 0.08;

// KV Cache精度（默认FP8=8bit）
export const kvBits = 8;

// ==================== 下拉框选项配置 ====================

// 模型分组配置
export const modelGroups = [
    {
        label: "Qwen2.5 系列",
        models: ["qwen25-7b", "qwen25-14b", "qwen25-32b", "qwen25-72b"]
    },
    {
        label: "Qwen3 系列",
        models: ["qwen3-8b", "qwen3-14b", "qwen3-32b", "qwen3-235b"]
    },
    {
        label: "Llama 3.1 系列",
        models: ["llama31-8b", "llama31-70b", "llama31-405b"]
    },
    {
        label: "Llama 3.2/3.3 系列",
        models: ["llama32-1b", "llama32-3b", "llama33-70b"]
    },
    {
        label: "DeepSeek-R1 系列",
        models: ["deepseek-r1-1.5b", "deepseek-r1-7b", "deepseek-r1-14b", "deepseek-r1-32b", "deepseek-r1-8b", "deepseek-r1-70b"]
    },
    {
        label: "DeepSeek-V 系列",
        models: ["deepseek-v2.5", "deepseek-v3"]
    }
];

// 显卡配置
export const gpuOptions = [
    {
        label: "NVIDIA 显卡",
        options: [
            { value: "24", text: "24GB（RTX 4090）" },
            { value: "48", text: "48GB（RTX 6000 Ada）" },
            { value: "80", text: "80GB（A100）" }
        ]
    },
    {
        label: "华为昇腾",
        options: [
            { value: "64", text: "64GB（Ascend 910B）" },
            { value: "64", text: "64GB（Ascend 910C）" }
        ]
    }
];

// 机器数量配置
export const machineCountOptions = [
    { value: "1", text: "1 台机器", selected: true },
    { value: "2", text: "2 台机器" },
    { value: "3", text: "3 台机器" },
    { value: "4", text: "4 台机器" },
    { value: "5", text: "5 台机器" },
    { value: "6", text: "6 台机器" },
    { value: "7", text: "7 台机器" },
    { value: "8", text: "8 台机器" }
];

// 显卡数量配置
export const gpuCountOptions = [
    { value: "1", text: "1卡" },
    { value: "2", text: "2卡" },
    { value: "4", text: "4卡" },
    { value: "8", text: "8卡", selected: true }
];

// 量化方式配置
export const quantOptions = [
    { value: "fp16", text: "FP16（不量化）", selected: true },
    { value: "4bit", text: "4-bit AWQ" },
    { value: "fp8", text: "FP8" },
    { value: "8bit", text: "8-bit" }
];

// 上下文长度配置
export const ctxLenOptions = [
    { value: "4k", text: "4K" },
    { value: "8k", text: "8K", selected: true },
    { value: "16k", text: "16K" },
    { value: "32k", text: "32K" },
    { value: "64k", text: "64K" },
    { value: "128k", text: "128K" }
];

// 默认选中的模型
export const defaultModel = "qwen3-8b";

// ==================== SFT 训练配置 ====================

// Batch Size 配置
export const batchSizeOptions = [
    { value: "1", text: "1" },
    { value: "2", text: "2" },
    { value: "4", text: "4" },
    { value: "8", text: "8", selected: true },
    { value: "16", text: "16" },
    { value: "32", text: "32" },
    { value: "64", text: "64" }
];

// 序列长度配置
export const seqLenOptions = [
    { value: "512", text: "512" },
    { value: "1024", text: "1024" },
    { value: "2048", text: "2048", selected: true },
    { value: "4096", text: "4096" },
    { value: "8192", text: "8192" },
    { value: "16384", text: "16384" }
];

// 训练步数配置
export const stepsOptions = [
    { value: "100", text: "100" },
    { value: "500", text: "500" },
    { value: "1000", text: "1000", selected: true },
    { value: "2000", text: "2000" },
    { value: "5000", text: "5000" },
    { value: "10000", text: "10000" }
];

// ==================== 预训练配置 ====================

// 训练Tokens规模配置
export const totalTokensOptions = [
    { value: "10", text: "10B tokens" },
    { value: "50", text: "50B tokens" },
    { value: "100", text: "100B tokens", selected: true },
    { value: "500", text: "500B tokens" },
    { value: "1000", text: "1T tokens" },
    { value: "2000", text: "2T tokens" }
];

// 激活重计算策略配置
export const activationTypeOptions = [
    { value: "selective", text: "Selective（推荐）", selected: true },
    { value: "full", text: "Full（省显存）" }
];

// 分布式效率配置
export const efficiencyOptions = [
    { value: "single", text: "单机多卡 (NVLink, 60%)", selected: true },
    { value: "multi", text: "多机多卡 (IB, 50%)" }
];
