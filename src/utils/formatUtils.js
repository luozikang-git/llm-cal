/**
 * 格式化工具函数
 */

/**
 * 格式化大数字
 * @param {number} num - 数字
 * @param {number} decimals - 小数位数
 * @returns {string} 格式化后的字符串
 */
export function formatLargeNumber(num, decimals = 2) {
    if (num >= 1e15) return (num / 1e15).toFixed(decimals) + ' P';
    if (num >= 1e12) return (num / 1e12).toFixed(decimals) + ' T';
    if (num >= 1e9) return (num / 1e9).toFixed(decimals) + ' G';
    if (num >= 1e6) return (num / 1e6).toFixed(decimals) + ' M';
    if (num >= 1e3) return (num / 1e3).toFixed(decimals) + ' K';
    return num.toFixed(decimals);
}

/**
 * 格式化时间
 * @param {number} hours - 小时数
 * @returns {string} 格式化后的时间字符串
 */
export function formatTime(hours) {
    if (hours >= 24) {
        const days = Math.floor(hours / 24);
        const remainHours = hours % 24;
        return `${days}天 ${remainHours.toFixed(1)}小时`;
    } else if (hours >= 1) {
        return `${hours.toFixed(1)}小时`;
    } else if (hours >= 1/60) {
        return `${(hours * 60).toFixed(1)}分钟`;
    } else {
        return `${(hours * 3600).toFixed(1)}秒`;
    }
}
