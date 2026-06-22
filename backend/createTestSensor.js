/**
 * 创建测试传感器脚本
 * 
 * 此脚本创建几个测试传感器用于测试模拟器功能
 */

// 导入必要的模块
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 导入传感器模型
const Sensor = require('./models/Sensor');
const User = require('./models/User');

// 连接MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/wheat-farming')
  .then(() => {
    console.log('已连接到MongoDB');
    createTestSensors();
  })
  .catch(err => {
    console.error('MongoDB连接失败:', err);
    process.exit(1);
  });

// 使用默认用户
let defaultOwnerId = "65eb325f209e7b57078e84ee"; // 默认ID，如果找不到用户将使用这个

// 测试传感器数据模板（稍后会添加owner字段）
const testSensorTemplates = [
  {
    name: '测试温度传感器',
    type: '温度',
    model: 'TS-2000',
    status: '在线',
    battery: 85,
    location: {
      type: 'Point',
      coordinates: [114.3055, 35.8617]
    }
  },
  {
    name: '测试湿度传感器',
    type: '湿度',
    model: 'HS-1000',
    status: '在线',
    battery: 95,
    location: {
      type: 'Point',
      coordinates: [114.3058, 35.8619]
    }
  },
  {
    name: '测试光照传感器',
    type: '光照',
    model: 'LS-500',
    status: '在线',
    battery: 90,
    location: {
      type: 'Point',
      coordinates: [114.3060, 35.8615]
    }
  },
  {
    name: '测试土壤湿度传感器',
    type: '土壤湿度',
    model: 'SMS-100',
    status: '在线',
    battery: 88,
    location: {
      type: 'Point',
      coordinates: [114.3053, 35.8613]
    }
  },
  {
    name: '测试气压传感器',
    type: '气压',
    model: 'BP-300',
    status: '在线',
    battery: 92,
    location: {
      type: 'Point',
      coordinates: [114.3062, 35.8612]
    }
  },
  {
    name: '测试风速传感器1',
    type: '风速',
    model: 'WS-100',
    status: '在线',
    battery: 87,
    location: {
      type: 'Point',
      coordinates: [114.3050, 35.8610]
    }
  },
  {
    name: '测试风速传感器2',
    type: '风速',
    model: 'WS-200',
    status: '在线',
    battery: 93,
    location: {
      type: 'Point',
      coordinates: [114.3052, 35.8612]
    }
  },
  {
    name: '测试风速传感器3',
    type: '风速',
    model: 'WS-300',
    status: '在线',
    battery: 89,
    location: {
      type: 'Point',
      coordinates: [114.3054, 35.8614]
    }
  },
  {
    name: '测试风速传感器4',
    type: '风速',
    model: 'WS-400',
    status: '在线',
    battery: 91,
    location: {
      type: 'Point',
      coordinates: [114.3056, 35.8616]
    }
  },
  {
    name: '测试降雨量传感器1',
    type: '降雨量',
    model: 'RG-100',
    status: '在线',
    battery: 86,
    location: {
      type: 'Point',
      coordinates: [114.3058, 35.8618]
    }
  },
  {
    name: '测试降雨量传感器2',
    type: '降雨量',
    model: 'RG-200',
    status: '在线',
    battery: 94,
    location: {
      type: 'Point',
      coordinates: [114.3060, 35.8620]
    }
  },
  {
    name: '测试二氧化碳传感器1',
    type: '二氧化碳',
    model: 'CO2-100',
    status: '在线',
    battery: 88,
    location: {
      type: 'Point',
      coordinates: [114.3062, 35.8622]
    }
  },
  {
    name: '测试二氧化碳传感器2',
    type: '二氧化碳',
    model: 'CO2-200',
    status: '在线',
    battery: 92,
    location: {
      type: 'Point',
      coordinates: [114.3064, 35.8624]
    }
  },
  {
    name: '测试叶面湿度传感器1',
    type: '叶面湿度',
    model: 'LH-100',
    status: '在线',
    battery: 85,
    location: {
      type: 'Point',
      coordinates: [114.3066, 35.8626]
    }
  },
  {
    name: '测试叶面湿度传感器2',
    type: '叶面湿度',
    model: 'LH-200',
    status: '在线',
    battery: 95,
    location: {
      type: 'Point',
      coordinates: [114.3068, 35.8628]
    }
  },
  {
    name: '测试土壤温度传感器1',
    type: '土壤温度',
    model: 'ST-100',
    status: '在线',
    battery: 87,
    location: {
      type: 'Point',
      coordinates: [114.3070, 35.8630]
    }
  },
  {
    name: '测试土壤温度传感器2',
    type: '土壤温度',
    model: 'ST-200',
    status: '在线',
    battery: 93,
    location: {
      type: 'Point',
      coordinates: [114.3072, 35.8632]
    }
  },
  {
    name: '测试土壤pH传感器1',
    type: '土壤pH',
    model: 'SPH-100',
    status: '在线',
    battery: 89,
    location: {
      type: 'Point',
      coordinates: [114.3074, 35.8634]
    }
  },
  {
    name: '测试土壤pH传感器2',
    type: '土壤pH',
    model: 'SPH-200',
    status: '在线',
    battery: 91,
    location: {
      type: 'Point',
      coordinates: [114.3076, 35.8636]
    }
  },
  {
    name: '测试氮含量传感器1',
    type: '氮含量',
    model: 'NC-100',
    status: '在线',
    battery: 86,
    location: {
      type: 'Point',
      coordinates: [114.3078, 35.8638]
    }
  },
  {
    name: '测试氮含量传感器2',
    type: '氮含量',
    model: 'NC-200',
    status: '在线',
    battery: 94,
    location: {
      type: 'Point',
      coordinates: [114.3080, 35.8640]
    }
  },
  {
    name: '测试磷含量传感器1',
    type: '磷含量',
    model: 'PC-100',
    status: '在线',
    battery: 88,
    location: {
      type: 'Point',
      coordinates: [114.3082, 35.8642]
    }
  },
  {
    name: '测试磷含量传感器2',
    type: '磷含量',
    model: 'PC-200',
    status: '在线',
    battery: 92,
    location: {
      type: 'Point',
      coordinates: [114.3084, 35.8644]
    }
  },
  {
    name: '测试钾含量传感器1',
    type: '钾含量',
    model: 'KC-100',
    status: '在线',
    battery: 85,
    location: {
      type: 'Point',
      coordinates: [114.3086, 35.8646]
    }
  },
  {
    name: '测试钾含量传感器2',
    type: '钾含量',
    model: 'KC-200',
    status: '在线',
    battery: 95,
    location: {
      type: 'Point',
      coordinates: [114.3088, 35.8648]
    }
  }
];

// 创建测试传感器
async function createTestSensors() {
  try {
    console.log('创建测试传感器...');
    
    // 查找第一个用户作为传感器的拥有者
    const user = await User.findOne();
    if (user) {
      defaultOwnerId = user._id;
      console.log(`使用已存在的用户作为所有者: ${user.username} (${defaultOwnerId})`);
    } else {
      console.log(`未找到用户，使用默认ID: ${defaultOwnerId}`);
    }
    
    // 添加owner字段到每个测试传感器
    const testSensors = testSensorTemplates.map(sensor => ({
      ...sensor,
      owner: defaultOwnerId
    }));
    
    // 先删除同名传感器，避免重复
    for (const sensor of testSensors) {
      await Sensor.deleteOne({ name: sensor.name });
    }
    
    // 创建新传感器
    const createdSensors = await Sensor.create(testSensors);
    
    console.log(`已成功创建 ${createdSensors.length} 个测试传感器：`);
    createdSensors.forEach((sensor, index) => {
      console.log(`${index + 1}. ${sensor.name} (${sensor.type}): 状态=${sensor.status}`);
    });
    
    console.log('\n创建完成！');
    
    // 断开MongoDB连接
    mongoose.disconnect();
  } catch (error) {
    console.error('创建测试传感器失败:', error);
    mongoose.disconnect();
    process.exit(1);
  }
}