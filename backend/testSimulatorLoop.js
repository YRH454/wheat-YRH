/**
 * 传感器模拟器连续测试脚本
 * 
 * 此脚本简化测试过程，连续运行模拟器3次，每次间隔10秒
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
    console.log('开始测试传感器模拟器连续运行...');
    
    // 获取在线传感器数量
    const sensorCount = await Sensor.countDocuments({ status: '在线' });
    console.log(`系统中有 ${sensorCount} 个在线传感器`);
    
    if (sensorCount === 0) {
      console.log('没有在线传感器，请先运行 createTestSensor.js 创建测试传感器');
      mongoose.disconnect();
      return;
    }
    
    // 获取初始读数数量
    const initialReadingCount = await Reading.countDocuments();
    console.log(`开始测试前系统中有 ${initialReadingCount} 条读数记录`);
    
    // 执行三轮数据生成
    console.log('\n=== 开始第1轮数据生成 ===');
    await sensorSimulator.generateAndSaveReadings();
    await showLatestReadings();
    
    // 等待10秒后执行第二轮
    await new Promise(resolve => setTimeout(resolve, 10000));
    console.log('\n=== 开始第2轮数据生成 ===');
    await sensorSimulator.generateAndSaveReadings();
    await showLatestReadings();
    
    // 等待10秒后执行第三轮
    await new Promise(resolve => setTimeout(resolve, 10000));
    console.log('\n=== 开始第3轮数据生成 ===');
    await sensorSimulator.generateAndSaveReadings();
    await showLatestReadings();
    
    // 测试完成
    const finalReadingCount = await Reading.countDocuments();
    console.log(`\n测试结束，共生成 ${finalReadingCount - initialReadingCount} 条新读数`);
    
    // 查看数据连续性
    await checkContinuity();
    
    // 断开MongoDB连接
    mongoose.disconnect();
    console.log('测试完成！');
    
  } catch (error) {
    console.error('测试过程中出错:', error);
    mongoose.disconnect();
    process.exit(1);
  }
}

// 显示最新读数
async function showLatestReadings() {
  try {
    const readings = await Reading.find()
      .sort({ timestamp: -1 })
      .limit(5)
      .populate('sensor', 'name type');
    
    console.log('最新读数:');
    readings.forEach((reading, index) => {
      console.log(`  ${index + 1}. ${reading.sensor.name} (${reading.sensor.type}): ${reading.value} ${reading.unit} - ${new Date(reading.timestamp).toLocaleString()}`);
    });
  } catch (error) {
    console.error('获取最新读数失败:', error);
  }
}

// 检查数据连续性
async function checkContinuity() {
  try {
    const sensorTypes = ['温度', '湿度', '光照', '土壤湿度', '气压'];
    
    console.log('\n=== 数据连续性检查 ===');
    
    for (const type of sensorTypes) {
      const sensor = await Sensor.findOne({ type });
      if (!sensor) continue;
      
      const readings = await Reading.find({ sensor: sensor._id })
        .sort({ timestamp: -1 })
        .limit(3);
      
      if (readings.length < 2) continue;
      
      console.log(`\n${type}传感器数据变化:`);
      for (let i = readings.length - 1; i > 0; i--) {
        const current = readings[i];
        const next = readings[i - 1];
        const diff = parseFloat(next.value) - parseFloat(current.value);
        
        console.log(`  ${new Date(current.timestamp).toLocaleString()} => ${new Date(next.timestamp).toLocaleString()}`);
        console.log(`  ${current.value} ${current.unit} => ${next.value} ${next.unit} (变化: ${diff.toFixed(2)} ${current.unit})`);
      }
    }
  } catch (error) {
    console.error('检查数据连续性失败:', error);
  }
} 