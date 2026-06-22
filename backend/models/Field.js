const mongoose = require('mongoose');

const FieldSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, '请提供地块名称'],
    trim: true
  },
  area: {
    type: Number,
    required: [true, '请提供地块面积'],
    min: [0.1, '地块面积不能小于0.1亩']
  },
  location: {
    type: String,
    required: [true, '请提供地块位置'],
    trim: true
  },
  coordinates: {
    lat: {
      type: Number,
      default: 35.8617 // 默认为中国小麦主产区
    },
    lng: {
      type: Number,
      default: 114.3055
    }
  },
  polygon: {
    type: [
      {
        lat: Number,
        lng: Number
      }
    ],
    default: []
  },
  geometry: {
    type: {
      type: String,
      enum: ['Polygon'],
      default: 'Polygon'
    },
    coordinates: {
      type: [[[Number]]],
      default: []
    },
    centerCoordinates: {
      type: [Number],
      default: []
    }
  },
  plantingDate: {
    type: Date,
    required: [true, '请提供种植日期']
  },
  expectedHarvestDate: {
    type: Date,
    required: [true, '请提供预计收获日期']
  },
  status: {
    type: String,
    enum: ['准备中', '种植中', '生长中', '收获中', '已收获', '休耕中'],
    default: '准备中'
  },
  wheatVariety: {
    type: String,
    required: [true, '请提供小麦品种'],
    trim: true
  },
  soilType: {
    type: String,
    enum: ['砂质土', '粘土', '壤土', '石灰土', '其他'],
    default: '壤土'
  },
  irrigationMethod: {
    type: String,
    enum: ['滴灌', '喷灌', '漫灌', '沟灌', '其他'],
    default: '沟灌'
  },
  notes: {
    type: String,
    trim: true
  },
  owner: {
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


// 更新时自动更新updatedAt字段
FieldSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Field', FieldSchema); 