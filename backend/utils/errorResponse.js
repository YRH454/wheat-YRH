/**
 * 自定义错误响应类
 * 用于生成统一格式的错误响应对象
 */
class ErrorResponse extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = ErrorResponse; 