/**
 * KV Cache 计算工具
 */
import { moe128kKvFactor, reserveRatio, kvBits } from '../config/modelConfig.js';

/**
 * 计算单请求KV Cache大小
 * @param {Object} model - 模型配置对象
 * @param {string} ctxLen - 上下文长度（如 '8k', '128k'）
 * @param {string} modelKey - 模型键名（用于MoE非线性增长修正）
 * @returns {number} KV Cache大小（GB）
 */
export function calcKvCacheSize(model, ctxLen, modelKey) {
    const ctxLenNum = parseInt(ctxLen.replace('k', '')) * 1024; // 转成token数
    const L = model.layers;       // 层数
    const d = model.dModel;       // 隐藏维度
    const bits = kvBits;          // KV Cache精度（FP8=8bit）

    // 基础公式：KV Cache(GB) = (L × N × 2 × d × bits) / (8 × 1024³)
    const kvBytes = L * ctxLenNum * 2 * d * (bits / 8);
    const kvGB = kvBytes / (1024 ** 3);

    // MoE模型128K非线性增长修正
    if (model.isMoE && ctxLen === '128k') {
        const factor = moe128kKvFactor[modelKey] || 6;
        return Math.min(kvGB * factor, 100); // 上限100GB，避免异常
    }
    return kvGB;
}

/**
 * 计算显存分配
 * @param {number} machineCount - 机器数量
 * @param {number} gpuCount - 单机显卡数量
 * @param {number} gpuVram - 单卡显存（GB）
 * @param {number} singleWeightVram - 单卡权重显存（GB）
 * @returns {Object} 显存分配结果
 */
export function calculateVram(machineCount, gpuCount, gpuVram, singleWeightVram) {
    const totalGpuCount = machineCount * gpuCount;  // 总 GPU 数
    const totalVram = totalGpuCount * gpuVram;
    const totalWeightVram = singleWeightVram;  // 权重只加载一次,分布在所有GPU上
    const reserveVram = totalVram * reserveRatio;
    const kvVram = Math.max(0, totalVram - totalWeightVram - reserveVram);

    return {
        totalVram,
        totalWeightVram,
        reserveVram,
        kvVram,
        totalGpuCount
    };
}

/**
 * 计算并发数
 * @param {number} kvVram - KV Cache可用显存（GB）
 * @param {number} singleKvSize - 单请求KV大小（GB）
 * @param {number} kv128k - 128K上下文KV大小（GB）
 * @returns {Object} 并发数结果
 */
export function calcConcurrency(kvVram, singleKvSize, kv128k) {
    const pureConcurrency = kvVram > 0 ? Math.floor(kvVram / singleKvSize) : 0;
    const remainingKvAfter128k = Math.max(0, kvVram - kv128k);
    const mixedConcurrency = remainingKvAfter128k > 0 ? Math.floor(remainingKvAfter128k / singleKvSize) : 0;

    return {
        pureConcurrency,
        mixedConcurrency,
        remainingKvAfter128k
    };
}
