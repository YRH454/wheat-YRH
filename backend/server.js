const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth');
const fieldRoutes = require('./routes/fields');
const sensorRoutes = require('./routes/sensors');
const conversationRoutes = require('./routes/conversationRoutes');
const qaRoutes = require('./routes/qa');
const pestDetectionRoutes = require('./routes/pestDetectionRoutes');
const userRoutes = require('./routes/users');
const errorHandler = require('./middleware/error');
const path = require('path');

// 加载环境变量
dotenv.config();

// 创建Express应用
const app = express();

// 确保上传目录存在
const { initUploadDirs } = require('./utils/fileUpload');
console.log('初始化上传目录...');
initUploadDirs();

// 中间件
app.use(cors());
app.use(express.json());

// 静态文件目录
app.use('/uploads', express.static('uploads'));
// 添加更详细的调试
app.use('/uploads', (req, res, next) => {
  console.log(`正在访问静态文件: ${req.url}`);
  next();
}, express.static(path.join(__dirname, 'uploads')));

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/fields', fieldRoutes);
app.use('/api/sensors', sensorRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/qa', qaRoutes);
app.use('/api/pest-detection', pestDetectionRoutes);
app.use('/api/users', userRoutes);

// 健康检查路由
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: '服务器运行正常' });
});

// 错误处理中间件
app.use(errorHandler);

// 初始化传感器数据模拟器
const sensorSimulator = require('./utils/sensorSimulator');

// 根据环境变量决定是否启动模拟器
if (process.env.ENABLE_SENSOR_SIMULATOR === 'true') {
  // 参数为数据生成的间隔分钟数，可以从环境变量中获取，默认为30分钟
  const intervalMinutes = parseInt(process.env.SIMULATOR_INTERVAL_MINUTES) || 30;
  sensorSimulator.start(intervalMinutes);
  
  // 确保应用关闭时停止模拟器
  process.on('SIGINT', () => {
    console.log('应用关闭，停止传感器数据模拟器...');
    sensorSimulator.stop();
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    console.log('应用关闭，停止传感器数据模拟器...');
    sensorSimulator.stop();
    process.exit(0);
  });
}

// 连接MongoDB（优先使用环境变量，否则启动嵌入式MongoDB）
const { MongoMemoryServer } = require('mongodb-memory-server');

const connectDB = async () => {
  try {
    // 如果配置了外部MongoDB就用外部的，否则自动启动嵌入式MongoDB
    if (process.env.MONGO_URI) {
      await mongoose.connect(process.env.MONGO_URI);
      console.log('MongoDB 连接成功（外部）:', process.env.MONGO_URI);
    } else {
      console.log('启动嵌入式 MongoDB...');
      const mongod = await MongoMemoryServer.create({
        instance: { dbName: 'wheat-farming' }
      });
      const uri = mongod.getUri();
      await mongoose.connect(uri);
      console.log('MongoDB 嵌入式启动成功:', uri);
    }
  } catch (error) {
    console.error('MongoDB 连接失败:', error.message);
    process.exit(1);
  }
};

// 启动服务器
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`);
  });
});