const Conversation = require('../models/Conversation');
const Field = require('../models/Field');
const Sensor = require('../models/Sensor');

// 获取用户的所有对话历史
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id || 'default-user'; // 如果有用户认证系统，使用实际用户ID
    
    // 查询用户的所有对话，只返回必要的字段
    const conversations = await Conversation.find({ userId })
      .select('title createdAt updatedAt isFavorite isActive messages.content')
      .sort({ updatedAt: -1 });
    
    // 处理返回数据，添加预览信息
    const processedConversations = conversations.map(conv => {
      // 获取第一条用户消息作为预览
      const firstUserMessage = conv.messages.find(m => m.role === 'user');
      const preview = firstUserMessage ? firstUserMessage.content.substring(0, 50) : '';
      
      return {
        id: conv._id,
        title: conv.title,
        preview: preview,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        isFavorite: conv.isFavorite,
        isActive: conv.isActive,
        messageCount: conv.messages.length
      };
    });
    
    res.status(200).json({
      success: true,
      count: processedConversations.length,
      data: processedConversations
    });
  } catch (error) {
    console.error('获取对话历史失败:', error);
    res.status(500).json({
      success: false,
      message: '获取对话历史失败',
      error: error.message
    });
  }
};

// 获取收藏的对话
exports.getFavoriteConversations = async (req, res) => {
  try {
    const userId = req.user.id || 'default-user';
    
    const favorites = await Conversation.find({ 
      userId,
      isFavorite: true 
    })
    .select('title createdAt updatedAt messages.content')
    .sort({ updatedAt: -1 });
    
    const processedFavorites = favorites.map(conv => {
      const firstUserMessage = conv.messages.find(m => m.role === 'user');
      const preview = firstUserMessage ? firstUserMessage.content.substring(0, 50) : '';
      
      return {
        id: conv._id,
        title: conv.title,
        preview: preview,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        messageCount: conv.messages.length
      };
    });
    
    res.status(200).json({
      success: true,
      count: processedFavorites.length,
      data: processedFavorites
    });
  } catch (error) {
    console.error('获取收藏对话失败:', error);
    res.status(500).json({
      success: false,
      message: '获取收藏对话失败',
      error: error.message
    });
  }
};

// 获取单个对话详情
exports.getConversationById = async (req, res) => {
  try {
    const conversationId = req.params.id;
    const userId = req.user.id || 'default-user';
    
    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId
    });
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: '对话不存在或无权访问'
      });
    }
    
    res.status(200).json({
      success: true,
      data: conversation
    });
  } catch (error) {
    console.error('获取对话详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取对话详情失败',
      error: error.message
    });
  }
};

// 创建新对话
exports.createConversation = async (req, res) => {
  try {
    const { message, fieldId, sensorIds, title } = req.body;
    const userId = req.user.id || 'default-user';
    
    // 准备上下文信息
    const context = { fieldId: null, fieldName: '', sensorIds: [], sensorNames: [] };
    
    // 如果提供了地块ID，获取地块信息
    if (fieldId) {
      const field = await Field.findById(fieldId);
      if (field) {
        context.fieldId = field._id;
        context.fieldName = field.name;
      }
    }
    
    // 如果提供了传感器IDs，获取传感器信息
    if (sensorIds && sensorIds.length) {
      const sensors = await Sensor.find({ _id: { $in: sensorIds } });
      context.sensorIds = sensors.map(s => s._id);
      context.sensorNames = sensors.map(s => s.name);
    }
    
    // 创建对话
    const newConversation = new Conversation({
      userId,
      title: title || undefined, // 使用传入的标题或使用默认生成的标题
      messages: [{ role: 'user', content: message }],
      context
    });
    
    await newConversation.save();
    
    res.status(201).json({
      success: true,
      data: newConversation
    });
  } catch (error) {
    console.error('创建对话失败:', error);
    res.status(500).json({
      success: false,
      message: '创建对话失败',
      error: error.message
    });
  }
};

// 向现有对话添加消息
exports.addMessage = async (req, res) => {
  try {
    const conversationId = req.params.id;
    const { role, content } = req.body;
    const userId = req.user.id || 'default-user';
    
    // 验证消息格式
    if (!role || !content || !['user', 'assistant'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: '无效的消息格式'
      });
    }
    
    // 查找对话并添加消息
    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId
    });
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: '对话不存在或无权访问'
      });
    }
    
    // 添加新消息
    conversation.messages.push({
      role,
      content,
      timestamp: new Date()
    });
    
    // 如果是第一条用户消息且没有自定义标题，更新标题
    if (role === 'user' && 
        conversation.messages.filter(m => m.role === 'user').length === 1 && 
        conversation.title === '新对话') {
      conversation.title = content.substring(0, 20) + (content.length > 20 ? '...' : '');
    }
    
    await conversation.save();
    
    res.status(200).json({
      success: true,
      data: conversation
    });
  } catch (error) {
    console.error('添加消息失败:', error);
    res.status(500).json({
      success: false,
      message: '添加消息失败',
      error: error.message
    });
  }
};

// 更新对话标题
exports.updateTitle = async (req, res) => {
  try {
    const conversationId = req.params.id;
    const { title } = req.body;
    const userId = req.user.id || 'default-user';
    
    if (!title) {
      return res.status(400).json({
        success: false,
        message: '标题不能为空'
      });
    }
    
    const conversation = await Conversation.findOneAndUpdate(
      { _id: conversationId, userId },
      { title },
      { new: true }
    );
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: '对话不存在或无权访问'
      });
    }
    
    res.status(200).json({
      success: true,
      data: conversation
    });
  } catch (error) {
    console.error('更新标题失败:', error);
    res.status(500).json({
      success: false,
      message: '更新标题失败',
      error: error.message
    });
  }
};

// 收藏/取消收藏对话
exports.toggleFavorite = async (req, res) => {
  try {
    const conversationId = req.params.id;
    const userId = req.user.id || 'default-user';
    
    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId
    });
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: '对话不存在或无权访问'
      });
    }
    
    // 切换收藏状态
    conversation.isFavorite = !conversation.isFavorite;
    await conversation.save();
    
    res.status(200).json({
      success: true,
      data: {
        id: conversation._id,
        isFavorite: conversation.isFavorite
      }
    });
  } catch (error) {
    console.error('切换收藏状态失败:', error);
    res.status(500).json({
      success: false,
      message: '切换收藏状态失败',
      error: error.message
    });
  }
};

// 删除对话
exports.deleteConversation = async (req, res) => {
  try {
    const conversationId = req.params.id;
    const userId = req.user.id || 'default-user';
    
    const conversation = await Conversation.findOneAndDelete({
      _id: conversationId,
      userId
    });
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: '对话不存在或无权访问'
      });
    }
    
    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    console.error('删除对话失败:', error);
    res.status(500).json({
      success: false,
      message: '删除对话失败',
      error: error.message
    });
  }
}; 