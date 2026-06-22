const path = require('path');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 为Node.js设置环境变量，强制使用IPv4
process.env.NODE_OPTIONS = process.env.NODE_OPTIONS || '--dns-result-order=ipv4first';

module.exports = {
  // 基本配置
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // MongoDB配置
  MONGO_URI: process.env.MONGO_URI || 'mongodb://localhost:27017/wheat-farming',
  
  // JWT配置
  JWT_SECRET: process.env.JWT_SECRET || 'wheat-farming-secret-key',
  JWT_EXPIRE: process.env.JWT_EXPIRE || '30d',
  
  // 上传文件配置
  UPLOAD_DIR: path.join(__dirname, 'uploads'),
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  
  // API配置
  API_URL: process.env.API_URL || 'http://localhost:5000',
  
  // AI服务配置
  AI_SERVICE_URL: process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000', // 使用IPv4地址而非localhost
  
  // 传感器模拟器配置
  ENABLE_SENSOR_SIMULATOR: process.env.ENABLE_SENSOR_SIMULATOR === 'true',
  SIMULATOR_INTERVAL_MINUTES: parseInt(process.env.SIMULATOR_INTERVAL_MINUTES) || 30,
  
  // 其他配置
  DEFAULT_PAGINATION_LIMIT: 10
}; 