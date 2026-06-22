const mongoose = require('mongoose');

const SensorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, '请提供传感器名称'],
  },
  type: {
    type: String,
    required: [true, '请提供传感器类型'],
    enum: ['温度', '湿度', '光照', '土壤湿度', '气压', '风速', '雨量', '其他'],
  },
  model: {
    type: String,
    required: [true, '请提供传感器型号'],
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number],
      required: [true, '请提供传感器位置坐标'],
    },
  },
  status: {
    type: String,
    enum: ['在线', '离线', '维护中', '故障'],
    default: '离线',
  },
  battery: {
    type: Number,
    min: 0,
    max: 100,
    default: 100,
  },
  lastReading: {
    value: Number,
    unit: String,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  readingHistory: [{
    value: Number,
    unit: String,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  }],
  fieldId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Field',
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// 创建地理空间索引
SensorSchema.index({ location: '2dsphere' });

// 更新时自动更新updatedAt字段
SensorSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// 记录传感器读数的方法
SensorSchema.methods.recordReading = function(value, unit) {
  // 更新最后一次读数
  this.lastReading = {
    value,
    unit,
    timestamp: Date.now()
  };
  
  // 将读数添加到历史记录中
  this.readingHistory.push({
    value,
    unit,
    timestamp: Date.now()
  });
  
  // 如果历史记录超过100条，则删除最早的记录
  if (this.readingHistory.length > 100) {
    this.readingHistory.shift();
  }
  
  // 更新传感器状态为"在线"
  this.status = '在线';
  
  return this.save();
};

module.exports = mongoose.model('Sensor', SensorSchema); 