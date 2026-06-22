/**
 * 传感器模拟器自动运行测试脚本
 * 
 * 此脚本测试传感器模拟器的自动运行功能，使其按照设定的间隔时间持续生成数据
 * 可以观察数据的连续性变化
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

// 模拟器运行时间（毫秒）
const RUNTIME = 5 * 60 * 1000; // 5分钟
// 生成数据的间隔（分钟）
const INTERVAL_MINUTES = 1;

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
    console.log('开始测试传感器模拟器自动运行功能...');
    
    // 获取在线传感器数量
    const sensorCount = await Sensor.countDocuments({ status: '在线' });
    console.log(`系统中有 ${sensorCount} 个在线传感器`);
    
    if (sensorCount === 0) {
      console.log('没有在线传感器，请先运行 createTestSensor.js 创建测试传感器');
      mongoose.disconnect();
      return;
    }
    
    // 获取初始读数数量，用于后续比较
    const initialReadingCount = await Reading.countDocuments();
    console.log(`开始测试前系统中有 ${initialReadingCount} 条读数记录`);
    
    // 启动模拟器
    console.log(`启动模拟器，将每 ${INTERVAL_MINUTES} 分钟生成一次数据，持续运行 ${RUNTIME/60000} 分钟...`);
    sensorSimulator.start(INTERVAL_MINUTES);
    
    // 显示当前时间
    console.log(`开始时间: ${new Date().toLocaleString()}`);
    console.log('自动生成数据中...');
    
    // 设置定时检查
    const checkInterval = setInterval(async () => {
      const currentReadingCount = await Reading.countDocuments();
      const newReadings = currentReadingCount - initialReadingCount;
      console.log(`当前时间: ${new Date().toLocaleString()}, 已生成 ${newReadings} 条新读数`);
      
      // 如果有新读数，显示最新的几条
      if (newReadings > 0) {
        const latestReadings = await Reading.find()
          .sort({ timestamp: -1 })
          .limit(3)
          .populate('sensor', 'name type');
        
        console.log('最新读数示例:');
        latestReadings.forEach((reading, index) => {
          console.log(`  ${index + 1}. ${reading.sensor.name} (${reading.sensor.type}): ${reading.value} ${reading.unit}`);
        });
        
        // 对于温度传感器，检查数据连续性
        const tempSensor = await Sensor.findOne({ type: '温度' });
        if (tempSensor) {
          const tempReadings = await Reading.find({ sensor: tempSensor._id })
            .sort({ timestamp: -1 })
            .limit(5);
          
          if (tempReadings.length >= 2) {
            console.log('\n温度传感器数据连续性检查:');
            for (let i = 0; i < tempReadings.length - 1; i++) {
              const current = tempReadings[i];
              const previous = tempReadings[i + 1];
              const diff = parseFloat(current.value) - parseFloat(previous.value);
              console.log(`  ${new Date(current.timestamp).toLocaleTimeString()}: ${current.value}°C, 变化: ${diff.toFixed(1)}°C`);
            }
          }
        }
        
        console.log('\n继续生成数据中...');
      }
    }, 60000); // 每分钟检查一次
    
    // 设置运行时间限制
    setTimeout(() => {
      // 停止模拟器
      sensorSimulator.stop();
      clearInterval(checkInterval);
      
      // 总结报告
      summarize();
    }, RUNTIME);
    
    // 总结函数
    async function summarize() {
      const finalReadingCount = await Reading.countDocuments();
      const totalNewReadings = finalReadingCount - initialReadingCount;
      
      console.log('\n=== 测试完成 ===');
      console.log(`总共生成了 ${totalNewReadings} 条新读数`);
      console.log(`每个传感器大约生成了 ${Math.round(totalNewReadings / sensorCount)} 条读数`);
      
      // 生成各类传感器的统计信息
      const sensorTypes = ['温度', '湿度', '光照', '土壤湿度', '气压'];
      console.log('\n各类传感器数据统计:');
      
      for (const type of sensorTypes) {
        const sensor = await Sensor.findOne({ type });
        if (sensor) {
          const readings = await Reading.find({ sensor: sensor._id })
            .sort({ timestamp: -1 })
            .limit(totalNewReadings);
          
          if (readings.length > 0) {
            const values = readings.map(r => parseFloat(r.value));
            const min = Math.min(...values);
            const max = Math.max(...values);
            const avg = values.reduce((a, b) => a + b, 0) / values.length;
            
            console.log(`${type}传感器:`);
            console.log(`  数据范围: ${min} - ${max} ${readings[0].unit}`);
            console.log(`  平均值: ${avg.toFixed(2)} ${readings[0].unit}`);
            console.log(`  波动范围: ${(max - min).toFixed(2)} ${readings[0].unit}`);
          }
        }
      }
      
      console.log('\n模拟器功能测试完成！');
      mongoose.disconnect();
      process.exit(0);
    }
    
  } catch (error) {
    console.error('测试过程中出错:', error);
    sensorSimulator.stop();
    mongoose.disconnect();
    process.exit(1);
  }
} 