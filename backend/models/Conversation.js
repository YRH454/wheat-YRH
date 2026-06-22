const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// 对话消息模式（用于存储对话中的每条消息）
const MessageSchema = new Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// 对话上下文模式（存储对话时的上下文信息）
const ContextSchema = new Schema({
  fieldId: {
    type: Schema.Types.ObjectId,
    ref: 'Field',
    default: null
  },
  fieldName: String,
  sensorIds: [{
    type: Schema.Types.ObjectId,
    ref: 'Sensor'
  }],
  sensorNames: [String]
});

// 对话历史模式
const ConversationSchema = new Schema({
  userId: {
    type: String,
    required: true
  },
  title: {
    type: String,
    default: function() {
      // 默认使用第一条用户消息的前20个字符作为标题
      if (this.messages && this.messages.length > 0 && this.messages[0].role === 'user') {
        return this.messages[0].content.substring(0, 20) + (this.messages[0].content.length > 20 ? '...' : '');
      }
      return '新对话';
    }
  },
  messages: [MessageSchema],
  context: ContextSchema,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  }
});

// 更新updatedAt字段
ConversationSchema.pre('save', function(next) {
  if (this.isModified('messages') || this.isModified('title') || this.isModified('isFavorite')) {
    this.updatedAt = Date.now();
  }
  next();
});

module.exports = mongoose.model('Conversation', ConversationSchema); 