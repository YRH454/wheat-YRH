const mongoose = require('mongoose');

const PestDetectionSchema = new mongoose.Schema({
  field: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Field',
    required: [true, '必须关联到一个地块']
  },
  detectionDate: {
    type: Date,
    default: Date.now
  },
  image: {
    original: {
      type: String, // 原始图像的URL或路径
      required: [true, '必须提供原始图像']
    },
    annotated: {
      type: String, // 标注后的图像URL或路径
      default: ''
    }
  },
  location: {
    lat: Number,
    lng: Number
  },
  detectionResults: {
    success: {
      type: Boolean,
      default: true
    },
    processTime: {
      type: Number,
      default: 0
    },
    detectionCount: {
      type: Number,
      default: 0
    },
    detections: [{
      classId: Number,
      className: String,
      confidence: Number,
      box: {
        x1: Number,
        y1: Number,
        x2: Number,
        y2: Number,
        width: Number,
        height: Number
      }
    }],
    classStatistics: [{
      name: String,
      count: Number
    }]
  },
  severity: {
    type: String,
    enum: ['无', '轻微', '中等', '严重', '极严重'],
    default: '无'
  },
  status: {
    type: String,
    enum: ['待处理', '已处理', '监控中'],
    default: '待处理'
  },
  treatmentRecommendation: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// 设置索引以提高查询效率
PestDetectionSchema.index({ field: 1, detectionDate: -1 });
PestDetectionSchema.index({ 'detectionResults.detections.className': 1 });
PestDetectionSchema.index({ severity: 1 });
PestDetectionSchema.index({ status: 1 });

// 自动计算严重程度
PestDetectionSchema.pre('save', function(next) {
  // 更新时间戳
  this.updatedAt = Date.now();
  
  // 根据检测到的害虫数量计算严重程度
  const count = this.detectionResults.detectionCount || 0;
  
  if (count === 0) {
    this.severity = '无';
  } else if (count <= 3) {
    this.severity = '轻微';
  } else if (count <= 10) {
    this.severity = '中等';
  } else if (count <= 20) {
    this.severity = '严重';
  } else {
    this.severity = '极严重';
  }
  
  next();
});

// 添加虚拟字段：最常见的害虫类型
PestDetectionSchema.virtual('mostCommonPest').get(function() {
  if (!this.detectionResults.classStatistics || this.detectionResults.classStatistics.length === 0) {
    return null;
  }
  
  // 按数量排序并返回最常见的害虫
  const sorted = [...this.detectionResults.classStatistics].sort((a, b) => b.count - a.count);
  return sorted[0].name;
});

module.exports = mongoose.model('PestDetection', PestDetectionSchema); 