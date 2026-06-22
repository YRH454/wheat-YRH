const mongoose = require('mongoose');

const ReadingSchema = new mongoose.Schema({
  sensor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Sensor',
    required: true
  },
  value: {
    type: Number,
    required: true
  },
  unit: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  // 用于存储附加信息，如读数状态（正常、警告、危险）等
  metadata: {
    type: Object,
    default: {}
  }
}, {
  timestamps: true
});

// 添加索引以提高查询性能
ReadingSchema.index({ sensor: 1, timestamp: -1 });
ReadingSchema.index({ timestamp: -1 });

// 创建Reading模型
const Reading = mongoose.model('Reading', ReadingSchema);

module.exports = Reading; 