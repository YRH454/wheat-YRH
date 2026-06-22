const express = require('express');
const { 
  updateProfile, 
  updatePassword, 
  updateAvatar, 
  getUserStats, 
  getUserActivities 
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { recordActivity } = require('../middleware/activity');

const router = express.Router();

// 所有路由都需要认证
router.use(protect);

// 更新用户信息
router.put('/profile', 
  recordActivity({
    type: 'profile',
    title: '更新个人信息',
    description: '您更新了个人资料信息'
  }),
  updateProfile
);

// 更新密码
router.put('/password', 
  recordActivity({
    type: 'profile',
    title: '修改密码',
    description: '您修改了账户密码'
  }),
  updatePassword
);

// 更新头像
router.put('/avatar', 
  recordActivity({
    type: 'profile',
    title: '更新头像',
    description: '您更新了个人头像'
  }),
  updateAvatar
);

// 获取用户统计数据
router.get('/stats', getUserStats);

// 获取用户活动记录
router.get('/activities', getUserActivities);

module.exports = router; 