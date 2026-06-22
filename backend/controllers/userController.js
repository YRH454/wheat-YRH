const User = require('../models/User');
const Field = require('../models/Field');
const Sensor = require('../models/Sensor');
const PestDetection = require('../models/PestDetection');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

// @desc    更新用户信息
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { username, email, phone, organization } = req.body;
    
    // 检查用户名和邮箱是否已被其他用户使用
    const existingUser = await User.findOne({
      $or: [
        { username, _id: { $ne: req.user.id } },
        { email, _id: { $ne: req.user.id } }
      ]
    });
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: '用户名或电子邮箱已被其他用户使用'
      });
    }
    
    // 更新用户信息
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { username, email, phone, organization },
      { new: true }
    );
    
    res.status(200).json({
      success: true,
      user: {
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email,
        phone: updatedUser.phone,
        organization: updatedUser.organization,
        avatarColor: updatedUser.avatarColor,
        createdAt: updatedUser.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '服务器错误，请稍后再试'
    });
  }
};

// @desc    更新用户密码
// @route   PUT /api/users/password
// @access  Private
exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    // 获取包含密码的用户
    const user = await User.findById(req.user.id).select('+password');
    
    // 检查当前密码是否正确
    const isMatch = await user.matchPassword(currentPassword);
    
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: '当前密码不正确'
      });
    }
    
    // 更新密码
    user.password = newPassword;
    await user.save();
    
    res.status(200).json({
      success: true,
      message: '密码已成功更新'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '服务器错误，请稍后再试'
    });
  }
};

// @desc    更新用户头像
// @route   PUT /api/users/avatar
// @access  Private
exports.updateAvatar = async (req, res) => {
  try {
    const { avatarColor } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatarColor },
      { new: true }
    );
    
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

// @desc    获取用户统计数据
// @route   GET /api/users/stats
// @access  Private
exports.getUserStats = async (req, res) => {
  try {
    console.log('开始获取用户统计数据, 用户ID:', req.user.id);
    
    // 查询用户拥有的地块数量
    let fieldsCount = 0;
    try {
      fieldsCount = await Field.countDocuments({ owner: req.user.id });
      console.log('地块数量查询结果:', fieldsCount);
    } catch (err) {
      console.error('查询地块数量失败:', err.message);
    }
    
    // 查询用户拥有的传感器数量
    let sensorsCount = 0;
    try {
      sensorsCount = await Sensor.countDocuments({ owner: req.user.id });
      console.log('传感器数量查询结果:', sensorsCount);
    } catch (err) {
      console.error('查询传感器数量失败:', err.message);
    }
    
    // 查询用户的病虫害检测数量
    let pestDetectionsCount = 0;
    try {
      pestDetectionsCount = await PestDetection.countDocuments({ createdBy: req.user.id });
      console.log('病虫害检测数量查询结果:', pestDetectionsCount);
    } catch (err) {
      console.error('查询病虫害检测数量失败:', err.message);
    }
    
    // 查询用户的活动记录数量
    let activitiesCount = 0;
    try {
      // 检查UserActivity模型是否可用
      const UserActivity = mongoose.models.UserActivity || 
                          (mongoose.connection.models && mongoose.connection.models.UserActivity);
      
      if (UserActivity) {
        activitiesCount = await UserActivity.countDocuments({ user: req.user.id });
        console.log('活动记录数量查询结果:', activitiesCount);
      }
    } catch (err) {
      console.error('查询活动记录数量失败:', err.message);
    }
    
    // 返回统计数据
    const stats = {
      fields: fieldsCount,
      sensors: sensorsCount,
      pestDetections: pestDetectionsCount,
      activities: activitiesCount
    };
    
    console.log(`用户[${req.user.id}]统计数据:`, stats);
    
    res.status(200).json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('获取用户统计数据失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户统计数据失败',
      stats: {
        fields: 0,
        sensors: 0,
        pestDetections: 0,
        activities: 0
      }
    });
  }
};

// @desc    获取用户活动记录
// @route   GET /api/users/activities
// @access  Private
exports.getUserActivities = async (req, res) => {
  try {
    let activities = [];
    
    // 尝试获取用户的活动记录
    try {
      // 尝试访问UserActivity模型
      const UserActivity = mongoose.models.UserActivity || 
                         (mongoose.connection.models && mongoose.connection.models.UserActivity) || 
                         require('../models/UserActivity');
      
      if (UserActivity) {
        // 获取用户的活动记录，按时间倒序排列
        activities = await UserActivity.find({ user: req.user.id })
          .sort({ timestamp: -1 })
          .limit(20);
          
        console.log(`获取到用户[${req.user.id}]的${activities.length}条活动记录`);
      }
    } catch (err) {
      console.error('无法获取用户活动记录:', err.message);
    }
    
    res.status(200).json({
      success: true,
      activities
    });
  } catch (error) {
    console.error('获取用户活动失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户活动记录失败',
      activities: []
    });
  }
}; 