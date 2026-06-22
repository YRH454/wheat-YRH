const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');
// 根据需要引入中间件，如果有认证系统
const { protect } = require('../middleware/auth');

// 创建一个可选的认证中间件，如果用户已登录则添加用户信息，否则使用默认用户
const optionalAuth = (req, res, next) => {
  try {
    // 检查请求头中是否有令牌
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      // 尝试保护路由，但不强制验证
      protect(req, res, (err) => {
        if (err) {
          // 如果验证失败，设置默认用户
          req.user = { id: 'default-user' };
        }
        next();
      });
    } else {
      // 无令牌，设置默认用户
      req.user = { id: 'default-user' };
      next();
    }
  } catch (error) {
    // 出错时设置默认用户
    req.user = { id: 'default-user' };
    next();
  }
};

// 使用可选认证中间件替代强制认证
// 获取用户的所有对话历史
router.get('/', optionalAuth, conversationController.getConversations);

// 获取收藏的对话
router.get('/favorites', optionalAuth, conversationController.getFavoriteConversations);

// 获取单个对话详情
router.get('/:id', optionalAuth, conversationController.getConversationById);

// 创建新对话
router.post('/', optionalAuth, conversationController.createConversation);

// 向对话添加消息
router.post('/:id/messages', optionalAuth, conversationController.addMessage);

// 更新对话标题
router.put('/:id/title', optionalAuth, conversationController.updateTitle);

// 收藏/取消收藏对话
router.put('/:id/favorite', optionalAuth, conversationController.toggleFavorite);

// 删除对话
router.delete('/:id', optionalAuth, conversationController.deleteConversation);

module.exports = router; 