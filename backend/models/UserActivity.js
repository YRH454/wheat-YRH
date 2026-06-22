const mongoose = require('mongoose');

const UserActivitySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['login', 'field', 'sensor', 'pest', 'profile', 'password', 'other'],
    default: 'other'
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// 创建索引以便于查询
UserActivitySchema.index({ user: 1, timestamp: -1 });

module.exports = mongoose.model('UserActivity', UserActivitySchema); 