const jwt = require('jsonwebtoken');
const User = require('../models/User');

// 保护路由中间件
exports.protect = async (req, res, next) => {
  let token;
  
  // 检查请求头中是否有令牌
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    // 从Bearer令牌中提取token
    token = req.headers.authorization.split(' ')[1];
  }
  
  // 检查是否有令牌
  if (!token) {
    return res.status(401).json({
      success: false,
      message: '未授权访问，请登录'
    });
  }
  
  try {
    // 验证令牌
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'wheat_farming_secret');
    
    // 将用户信息添加到请求对象
    req.user = await User.findById(decoded.id);
    
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: '未授权访问，请登录'
    });
  }
}; 