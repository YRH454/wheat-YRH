const Sensor = require('../models/Sensor');
const mongoose = require('mongoose');

/**
 * 传感器数据模拟器
 * 为系统中的所有传感器生成合理的模拟数据并保存到数据库
 */
class SensorSimulator {
  constructor() {
    this.interval = null;
    this.isRunning = false;
    this.intervalMinutes = 30; // 默认30分钟生成一次数据
    this.lastValues = new Map(); // 存储每个传感器的上一次读数，用于生成连续性数据
  }

  /**
   * 开始模拟数据生成定时任务
   * @param {number} intervalMinutes 数据生成间隔（分钟）
   */
  start(intervalMinutes) {
    if (this.isRunning) {
      console.log('传感器数据模拟器已经在运行中');
      return;
    }

    if (intervalMinutes && intervalMinutes > 0) {
      this.intervalMinutes = intervalMinutes;
    }

    // 立即执行一次
    this.generateAndSaveReadings();

    // 设置定时任务
    const intervalMs = this.intervalMinutes * 60 * 1000;
    this.interval = setInterval(() => {
      this.generateAndSaveReadings();
    }, intervalMs);

    this.isRunning = true;
    console.log(`传感器数据模拟器已启动，将每${this.intervalMinutes}分钟生成一次数据`);
  }

  /**
   * 停止模拟数据生成
   */
  stop() {
    if (!this.isRunning) {
      console.log('传感器数据模拟器未运行');
      return;
    }

    clearInterval(this.interval);
    this.interval = null;
    this.isRunning = false;
    console.log('传感器数据模拟器已停止');
  }

  /**
   * 为所有传感器生成并保存模拟数据
   */
  async generateAndSaveReadings() {
    try {
      console.log(`[${new Date().toISOString()}] 开始生成传感器模拟数据...`);
      
      // 获取所有传感器
      const sensors = await Sensor.find({ status: '在线' });
      console.log(`找到${sensors.length}个在线传感器`);
      
      if (sensors.length === 0) {
        console.log('没有在线传感器，跳过数据生成');
        return;
      }

      let successCount = 0;
      let failCount = 0;

      // 为每个传感器生成数据
      for (const sensor of sensors) {
        try {
          // 生成模拟读数
          const reading = this.generateReading(sensor);
          
          // 保存到数据库
          await this.saveReading(sensor._id, reading);
          
          // 更新传感器的最新读数
          await Sensor.findByIdAndUpdate(sensor._id, {
            lastReading: {
              value: reading.value,
              unit: reading.unit,
              timestamp: reading.timestamp
            }
          });

          successCount++;
        } catch (error) {
          console.error(`为传感器 ${sensor._id} 生成数据失败:`, error);
          failCount++;
        }
      }

      console.log(`模拟数据生成完成。成功: ${successCount}, 失败: ${failCount}`);
    } catch (error) {
      console.error('生成传感器模拟数据时出错:', error);
    }
  }

  /**
   * 根据传感器类型生成合理的模拟读数
   * @param {Object} sensor 传感器对象
   * @returns {Object} 生成的读数对象
   */
  generateReading(sensor) {
    const sensorId = sensor._id.toString();
    let lastValue = this.lastValues.get(sensorId);
    
    // 获取当前时间
    const timestamp = new Date();
    let value, unit;

    // 添加地块影响因子 - 根据fieldId生成不同的基础值
    let fieldFactor = 1.0;
    if (sensor.fieldId) {
      // 使用fieldId的最后几个字符作为随机种子
      let fieldIdStr = sensor.fieldId.toString();
      let fieldSeed = fieldIdStr.substring(fieldIdStr.length - 6);
      // 转换为数字并规范化到0.7-1.3范围
      let fieldNum = parseInt(fieldSeed, 16) % 1000;
      fieldFactor = 0.7 + (fieldNum / 1000) * 0.6;
    }

    // 根据传感器ID生成一个稳定的偏移值
    let sensorOffset = 0;
    if (sensorId) {
      let hashCode = 0;
      for (let i = 0; i < sensorId.length; i++) {
        hashCode = ((hashCode << 5) - hashCode) + sensorId.charCodeAt(i);
        hashCode |= 0; // 转换为32位整数
      }
      // 将hashCode规范化到-0.2到0.2的范围
      sensorOffset = (Math.abs(hashCode) % 100) / 100 * 0.4 - 0.2;
    }

    // 添加异常生成逻辑
    // 1. 基础异常概率：5%可能生成危险值，10%可能生成警戒值
    // 2. 如果上次是异常值，增加本次也是异常的概率（模拟连续异常事件）
    let isInDangerState = false;
    let isInWarningState = false;
    
    // 确定当前异常状态概率
    let dangerProbability = 0.05;  // 基础危险概率5%
    let warningProbability = 0.10; // 基础警戒概率10%
    
    // 检查传感器是否已经处于异常状态（基于lastValue的判断）
    if (lastValue) {
      const sensorType = sensor.type;
      const lastValueNum = parseFloat(lastValue);
      
      // 根据传感器类型和上次的值，判断上次是否为异常状态
      if (this.isInDangerRange(sensorType, lastValueNum)) {
        // 上次是危险值，本次有60%概率继续危险
        dangerProbability = 0.60;
        warningProbability = 0.25;
      } else if (this.isInWarningRange(sensorType, lastValueNum)) {
        // 上次是警戒值，本次有40%概率继续警戒，20%概率恶化为危险
        dangerProbability = 0.20;
        warningProbability = 0.40;
      }
    }
    
    // 确定本次生成的状态
    const randomState = Math.random();
    isInDangerState = randomState < dangerProbability;
    isInWarningState = !isInDangerState && randomState < (dangerProbability + warningProbability);
    
    // 根据传感器类型和当前状态生成值
    switch (sensor.type) {
      case '温度':
        if (isInDangerState) {
          // 危险温度：过低(<15°C)或过高(>30°C)
          const isTooHigh = Math.random() > 0.5;
          if (isTooHigh) {
            value = 30 + Math.random() * 5; // 30-35°C
          } else {
            value = 5 + Math.random() * 10; // 5-15°C
          }
        } else if (isInWarningState) {
          // 警戒温度：偏低(15-22°C)或偏高(28-30°C)
          const isHighWarning = Math.random() > 0.5;
          if (isHighWarning) {
            value = 28 + Math.random() * 2; // 28-30°C
          } else {
            value = 15 + Math.random() * 7; // 15-22°C
          }
        } else if (lastValue) {
          // 正常范围内波动
          const fluctuation = (Math.random() * 1.2 - 0.6);
          value = Math.max(22, Math.min(28, parseFloat(lastValue) + fluctuation));
        } else {
          // 初始正常温度
          value = 22 + Math.random() * 6; // 22-28°C
        }
        // 应用地块影响因子
        value = value * fieldFactor + sensorOffset * 5;
        value = parseFloat(value.toFixed(1));
        unit = '°C';
        break;

      case '湿度':
        if (isInDangerState) {
          // 危险湿度：过低(<30%)或过高(>80%)
          const isTooHigh = Math.random() > 0.5;
          if (isTooHigh) {
            value = 80 + Math.random() * 10; // 80-90%
          } else {
            value = 15 + Math.random() * 15; // 15-30%
          }
        } else if (isInWarningState) {
          // 警戒湿度：偏低(30-40%)或偏高(70-80%)
          const isHighWarning = Math.random() > 0.5;
          if (isHighWarning) {
            value = 70 + Math.random() * 10; // 70-80%
          } else {
            value = 30 + Math.random() * 10; // 30-40%
          }
        } else if (lastValue) {
          // 正常范围内波动
          const fluctuation = (Math.random() * 4 - 2);
          value = Math.max(40, Math.min(70, parseFloat(lastValue) + fluctuation));
        } else {
          // 初始正常湿度
          value = 40 + Math.random() * 30; // 40-70%
        }
        // 应用地块影响因子
        value = value * fieldFactor + sensorOffset * 10;
        value = parseFloat(value.toFixed(1));
        unit = '%';
        break;

      case '光照':
        const hour = timestamp.getHours();
        const isDaytime = hour >= 6 && hour < 18;
        
        if (isDaytime) {
          // 白天光照
          if (isInDangerState) {
            // 危险光照：过低(<5000)或过高(>50000)
            const isTooHigh = Math.random() > 0.5;
            if (isTooHigh) {
              value = 50000 + Math.random() * 10000; // 50000-60000 lux
            } else {
              value = 1000 + Math.random() * 4000; // 1000-5000 lux
            }
          } else if (isInWarningState) {
            // 警戒光照：偏低(5000-10000)或偏高(40000-50000)
            const isHighWarning = Math.random() > 0.5;
            if (isHighWarning) {
              value = 40000 + Math.random() * 10000; // 40000-50000 lux
            } else {
              value = 5000 + Math.random() * 5000; // 5000-10000 lux
            }
          } else if (lastValue) {
            // 正常范围内波动
            const fluctuation = (Math.random() * 6000 - 3000);
            value = Math.max(10000, Math.min(40000, parseFloat(lastValue) + fluctuation));
          } else {
            // 初始正常光照
            value = 10000 + Math.random() * 30000; // 10000-40000 lux
          }
        } else {
          // 夜间光照
          if (isInDangerState) {
            // 危险光照（夜间）：过高(>1000)
            value = 1000 + Math.random() * 1000; // 1000-2000 lux
          } else if (isInWarningState) {
            // 警戒光照（夜间）：偏高(500-1000)
            value = 500 + Math.random() * 500; // 500-1000 lux
          } else if (lastValue) {
            // 正常范围内波动
            const fluctuation = (Math.random() * 200 - 100);
            value = Math.max(0, Math.min(500, parseFloat(lastValue) + fluctuation));
          } else {
            // 初始正常光照（夜间）
            value = Math.random() * 500; // 0-500 lux
          }
        }
        // 应用地块影响因子
        value = value * fieldFactor + sensorOffset * 2000;
        value = Math.floor(value);
        unit = 'lux';
        break;

      case '土壤湿度':
        if (isInDangerState) {
          // 危险土壤湿度：过低(<20%)或过高(>80%)
          const isTooHigh = Math.random() > 0.5;
          if (isTooHigh) {
            value = 80 + Math.random() * 10; // 80-90%
          } else {
            value = 10 + Math.random() * 10; // 10-20%
          }
        } else if (isInWarningState) {
          // 警戒土壤湿度：偏低(20-35%)或偏高(65-80%)
          const isHighWarning = Math.random() > 0.5;
          if (isHighWarning) {
            value = 65 + Math.random() * 15; // 65-80%
          } else {
            value = 20 + Math.random() * 15; // 20-35%
          }
        } else if (lastValue) {
          // 正常范围内波动
          const fluctuation = (Math.random() * 4 - 2);
          value = Math.max(35, Math.min(65, parseFloat(lastValue) + fluctuation));
        } else {
          // 初始正常土壤湿度
          value = 35 + Math.random() * 30; // 35-65%
        }
        // 应用地块影响因子，让不同地块的土壤湿度差异更加明显
        value = value * fieldFactor + sensorOffset * 15;
        // 确保不同地块的初始值有明显差距，土壤湿度对墒情预测最重要
        if (!lastValue && !isInDangerState && !isInWarningState) {
          // 根据fieldId初始化不同区间的土壤湿度
          if (sensor.fieldId) {
            const idSum = sensor.fieldId.toString().split('').reduce((a, b) => a + b.charCodeAt(0), 0);
            const fieldZone = idSum % 3;  // 分成3个区域
            
            if (fieldZone === 0) {
              value = 30 + Math.random() * 10; // 低湿度区域 30-40%
            } else if (fieldZone === 1) {
              value = 45 + Math.random() * 10; // 中湿度区域 45-55%
            } else {
              value = 60 + Math.random() * 10; // 高湿度区域 60-70%
            }
          }
        }
        value = parseFloat(value.toFixed(1));
        unit = '%';
        break;

      case '气压':
        if (isInDangerState) {
          // 危险气压：过低(<980)或过高(>1040)
          const isTooHigh = Math.random() > 0.5;
          if (isTooHigh) {
            value = 1040 + Math.random() * 10; // 1040-1050 hPa
          } else {
            value = 960 + Math.random() * 20; // 960-980 hPa
          }
        } else if (isInWarningState) {
          // 警戒气压：偏低(980-1000)或偏高(1025-1040)
          const isHighWarning = Math.random() > 0.5;
          if (isHighWarning) {
            value = 1025 + Math.random() * 15; // 1025-1040 hPa
          } else {
            value = 980 + Math.random() * 20; // 980-1000 hPa
          }
        } else if (lastValue) {
          // 正常范围内波动
          const fluctuation = (Math.random() * 1 - 0.5);
          value = Math.max(1000, Math.min(1025, parseFloat(lastValue) + fluctuation));
        } else {
          // 初始正常气压
          value = 1000 + Math.random() * 25; // 1000-1025 hPa
        }
        // 应用地块影响因子
        value = value * fieldFactor + sensorOffset * 5;
        value = parseFloat(value.toFixed(1));
        unit = 'hPa';
        break;

      case '风速':
        if (isInDangerState) {
          // 危险风速：过高(>10)
          value = 10 + Math.random() * 5; // 10-15 m/s
        } else if (isInWarningState) {
          // 警戒风速：偏高(5-10)
          value = 5 + Math.random() * 5; // 5-10 m/s
        } else if (lastValue) {
          // 正常范围内波动
          const fluctuation = (Math.random() * 1.5 - 0.75);
          value = Math.max(0, Math.min(5, parseFloat(lastValue) + fluctuation));
        } else {
          // 初始正常风速
          value = 1 + Math.random() * 4; // 1-5 m/s
        }
        // 应用地块影响因子
        value = value * fieldFactor + sensorOffset * 2;
        value = parseFloat(value.toFixed(1));
        unit = 'm/s';
        break;

      case '雨量':
        if (isInDangerState) {
          // 危险雨量：过高(>20)
          value = 20 + Math.random() * 30; // 20-50 mm
        } else if (isInWarningState) {
          // 警戒雨量：偏高(5-20)
          value = 5 + Math.random() * 15; // 5-20 mm
        } else {
          // 正常雨量(0-5)或无雨(0)
          const isRaining = Math.random() < 0.2; // 20%概率有小雨
          if (isRaining) {
            value = Math.random() * 5; // 0-5 mm
          } else {
            value = 0; // 无雨
          }
        }
        // 应用地块影响因子，雨量差异不要太大
        value = value * fieldFactor + sensorOffset * 3;
        value = parseFloat(value.toFixed(1));
        unit = 'mm';
        break;

      default:
        // 默认数据范围，正常状态占主导
        if (isInDangerState) {
          // 危险值：80-100
          value = 80 + Math.random() * 20;
        } else if (isInWarningState) {
          // 警戒值：60-80
          value = 60 + Math.random() * 20;
        } else if (lastValue) {
          // 正常范围内波动
          const fluctuation = (Math.random() * 10 - 5);
          value = Math.max(0, Math.min(60, parseFloat(lastValue) + fluctuation));
        } else {
          // 初始正常值
          value = 30 + Math.random() * 30; // 30-60
        }
        // 应用地块影响因子
        value = value * fieldFactor + sensorOffset * 10;
        value = parseFloat(value.toFixed(1));
        unit = '单位';
    }

    // 保存当前值作为下一次的lastValue
    this.lastValues.set(sensorId, value.toString());

    return {
      value,
      unit,
      timestamp
    };
  }

  /**
   * 判断给定值是否在危险范围内
   * @param {string} sensorType 传感器类型
   * @param {number} value 传感器值
   * @returns {boolean} 是否为危险值
   */
  isInDangerRange(sensorType, value) {
    switch (sensorType) {
      case '温度':
        return value < 15 || value > 30;
      case '湿度':
        return value < 30 || value > 80;
      case '光照':
        const hour = new Date().getHours();
        if (hour >= 6 && hour < 18) {
          // 白天
          return value < 5000 || value > 50000;
        } else {
          // 夜间
          return value > 1000;
        }
      case '土壤湿度':
        return value < 20 || value > 80;
      case '气压':
        return value < 980 || value > 1040;
      case '风速':
        return value > 10;
      case '雨量':
        return value > 20;
      default:
        return value > 80;
    }
  }

  /**
   * 判断给定值是否在警戒范围内
   * @param {string} sensorType 传感器类型
   * @param {number} value 传感器值
   * @returns {boolean} 是否为警戒值
   */
  isInWarningRange(sensorType, value) {
    // 如果已经是危险状态，那就不是警戒状态
    if (this.isInDangerRange(sensorType, value)) {
      return false;
    }
    
    switch (sensorType) {
      case '温度':
        return value < 22 || value > 28;
      case '湿度':
        return value < 40 || value > 70;
      case '光照':
        const hour = new Date().getHours();
        if (hour >= 6 && hour < 18) {
          // 白天
          return value < 10000 || value > 40000;
        } else {
          // 夜间
          return value > 500;
        }
      case '土壤湿度':
        return value < 35 || value > 65;
      case '气压':
        return value < 1000 || value > 1025;
      case '风速':
        return value > 5;
      case '雨量':
        return value > 5;
      default:
        return value > 60;
    }
  }

  /**
   * 将读数保存到数据库
   * @param {string} sensorId 传感器ID
   * @param {Object} reading 读数对象
   */
  async saveReading(sensorId, reading) {
    try {
      // 检查sensorId是否有效
      if (!mongoose.Types.ObjectId.isValid(sensorId)) {
        throw new Error(`无效的传感器ID: ${sensorId}`);
      }

      // 创建读数记录
      // 通常会使用一个专门的Reading模型，这里我们假设已经存在这样的模型
      // 如果没有，可以直接使用MongoDB原生操作或者添加到Sensor文档中
      await mongoose.model('Reading').create({
        sensor: sensorId,
        value: reading.value,
        unit: reading.unit,
        timestamp: reading.timestamp
      });

      console.log(`已保存传感器 ${sensorId} 的模拟读数: ${reading.value} ${reading.unit}`);
    } catch (error) {
      console.error(`保存传感器 ${sensorId} 的读数失败:`, error);
      throw error;
    }
  }
}

// 创建单例
const simulator = new SensorSimulator();

module.exports = simulator; 