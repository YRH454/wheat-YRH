const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mongoose = require('mongoose');

// 生成JWT令牌
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'wheat_farming_secret', {
    expiresIn: '30d'
  });
};

// @desc    注册用户
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // 检查用户是否已存在
    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: '用户名或电子邮箱已被使用'
      });
    }
    
    // 创建用户
    const user = await User.create({
      username,
      email,
      password
    });
    
    // 生成令牌
    const token = generateToken(user._id);
    
    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '服务器错误，请稍后再试'
    });
  }
};

// @desc    用户登录
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // 检查用户是否存在
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '无效的凭据'
      });
    }
    
    // 检查密码是否匹配
    const isMatch = await user.matchPassword(password);
    
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: '无效的凭据'
      });
    }
    
    // 生成令牌
    const token = generateToken(user._id);
    
    // 尝试记录登录活动
    try {
      // 检查UserActivity模型是否已定义
      let UserActivity;
      try {
        // 首先尝试从已加载的模型中获取
        UserActivity = mongoose.models.UserActivity;
        if (!UserActivity && mongoose.connection.models) {
          UserActivity = mongoose.connection.models.UserActivity;
        }
                      
        if (!UserActivity) {
          // 如果模型未加载，尝试导入
          UserActivity = require('../models/UserActivity');
        }
        
        if (UserActivity) {
          // 记录登录活动
          await UserActivity.create({
            user: user._id,
            type: 'login',
            title: '用户登录',
            description: '您已成功登录系统',
            timestamp: new Date()
          });
          console.log(`已记录用户[${user._id}]的登录活动`);
        }
      } catch (err) {
        console.error('无法获取UserActivity模型:', err.message);
      }
    } catch (activityError) {
      console.error('记录登录活动失败:', activityError.message);
      // 不影响登录流程，继续执行
    }
    
    res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        organization: user.organization,
        avatarColor: user.avatarColor,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '服务器错误，请稍后再试'
    });
  }
};

// @desc    获取当前用户信息
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        organization: user.organization,
        avatarColor: user.avatarColor,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '服务器错误，请稍后再试'
    });
  }
}; 