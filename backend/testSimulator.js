/**
 * 传感器模拟器测试脚本
 * 
 * 此脚本直接测试传感器模拟器的功能，不需要通过API调用
 */

// 导入必要的模块
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 导入传感器模拟器
const sensorSimulator = require('./utils/sensorSimulator');

// 导入传感器模型
const Sensor = require('./models/Sensor');
const Reading = require('./models/Reading');

// 连接MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/wheat-farming')
  .then(() => {
    console.log('已连接到MongoDB');
    runTest();
  })
  .catch(err => {
    console.error('MongoDB连接失败:', err);
    process.exit(1);
  });

// 测试函数
async function runTest() {
  try {
    console.log('开始测试传感器模拟器...');
    
    // 获取在线传感器数量
    const sensorCount = await Sensor.countDocuments({ status: '在线' });
    console.log(`系统中有 ${sensorCount} 个在线传感器`);
    
    // 手动触发数据生成过程
    console.log('手动触发数据生成过程...');
    await sensorSimulator.generateAndSaveReadings();
    
    // 查询最新的读数
    const latestReadings = await Reading.find()
      .sort({ timestamp: -1 })
      .limit(10)
      .populate('sensor', 'name type');
    
    console.log(`\n最新的10条模拟读数:`);
    latestReadings.forEach((reading, index) => {
      console.log(`${index + 1}. ${reading.sensor ? reading.sensor.name : 'Unknown'} (${reading.sensor ? reading.sensor.type : 'Unknown'}): ${reading.value} ${reading.unit} - ${new Date(reading.timestamp).toLocaleString()}`);
    });
    
    // 获取所有读数总数
    const readingCount = await Reading.countDocuments();
    console.log(`\n系统中总共有 ${readingCount} 条读数记录`);
    
    // 如果需要，可以启动模拟器以定期生成数据
    // sensorSimulator.start(1); // 每1分钟生成一次数据
    // console.log('模拟器已启动，将每1分钟生成一次数据');
    // console.log('按CTRL+C终止程序');
    
    console.log('\n测试完成！');
    
    // 断开MongoDB连接
    mongoose.disconnect();
  } catch (error) {
    console.error('测试过程中出错:', error);
    mongoose.disconnect();
    process.exit(1);
  }
} 