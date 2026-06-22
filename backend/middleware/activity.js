const mongoose = require('mongoose');

/**
 * 记录用户活动的中间件
 * @param {Object} activityData - 活动数据对象
 * @returns {Function} 返回中间件函数
 */
exports.recordActivity = (activityData) => {
  return async (req, res, next) => {
    // 先调用下一个中间件，确保API请求不会被阻塞
    next();
    
    try {
      // 检查UserActivity模型是否已定义
      let UserActivity;
      try {
        UserActivity = mongoose.model('UserActivity');
      } catch (err) {
        // 如果模型未定义，尝试导入
        try {
          UserActivity = require('../models/UserActivity');
        } catch (importErr) {
          console.log('UserActivity模型不存在:', importErr.message);
          return;
        }
      }
      
      // 检查用户信息是否可用
      if (!req.user || !req.user.id) {
        console.log('无法记录活动：用户信息不可用');
        return;
      }
      
      // 准备活动数据
      const activity = {
        user: req.user.id,
        type: activityData.type || 'other',
        title: activityData.title || '用户活动',
        description: activityData.description || '进行了操作',
        timestamp: new Date()
      };
      
      // 记录活动
      await UserActivity.create(activity);
    } catch (error) {
      // 记录失败不应该影响API响应，只记录错误日志
      console.error('记录用户活动失败:', error.message);
    }
  };
}; 