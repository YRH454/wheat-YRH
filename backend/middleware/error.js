const ErrorResponse = require('../utils/errorResponse');

/**
 * 错误处理中间件
 * 统一处理API错误响应
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // 记录错误日志
  console.error(err);

  // Mongoose错误处理
  // 无效ObjectId
  if (err.name === 'CastError') {
    const message = `找不到ID为${err.value}的资源`;
    error = new ErrorResponse(message, 404);
  }

  // Mongoose重复键错误
  if (err.code === 11000) {
    const message = '数据已存在，请勿重复添加';
    error = new ErrorResponse(message, 400);
  }

  // Mongoose验证错误
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = new ErrorResponse(message, 400);
  }

  // 返回标准错误响应
  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || '服务器错误'
  });
};

module.exports = errorHandler; 