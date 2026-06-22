/**
 * 异步处理中间件
 * 包装异步控制器函数，统一处理异步错误，避免在每个控制器中重复编写try-catch
 * @param {Function} fn 需要包装的异步控制器函数
 * @returns {Function} 包装后的中间件函数
 */
const asyncHandler = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler; 