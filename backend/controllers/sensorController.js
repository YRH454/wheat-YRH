const Sensor = require('../models/Sensor');
const Field = require('../models/Field');
// const mdns = require('mdns'); // 引入mdns模块用于服务发现
const ping = require('ping'); // 引入ping模块用于测试连通性
const axios = require('axios'); // 用于HTTP请求
const Reading = require('../models/Reading');
const sensorSimulator = require('../utils/sensorSimulator');

// @desc    获取所有传感器
// @route   GET /api/sensors
// @access  Private
exports.getSensors = async (req, res) => {
  try {
    const sensors = await Sensor.find({ owner: req.user.id }).populate('fieldId', 'name location');
    res.status(200).json({ success: true, count: sensors.length, data: sensors });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || '获取传感器失败' });
  }
};

// @desc    获取单个传感器
// @route   GET /api/sensors/:id
// @access  Private
exports.getSensor = async (req, res) => {
  try {
    const sensor = await Sensor.findById(req.params.id).populate('fieldId', 'name location');
    if (!sensor) {
      return res.status(404).json({ success: false, message: '未找到该传感器' });
    }
    if (sensor.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权访问此传感器' });
    }
    res.status(200).json({ success: true, data: sensor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || '获取传感器失败' });
  }
};

// @desc    创建新传感器
// @route   POST /api/sensors
// @access  Private
exports.createSensor = async (req, res) => {
  try {
    req.body.owner = req.user.id;
    
    // 如果提供了fieldId，检查该地块是否存在且属于该用户
    if (req.body.fieldId) {
      const field = await Field.findById(req.body.fieldId);
      if (!field) {
        return res.status(404).json({ success: false, message: '未找到指定地块' });
      }
      if (field.owner.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: '无权将传感器关联到此地块' });
      }
    }
    
    // 处理坐标精度，确保保留8位小数
    if (req.body.location && req.body.location.coordinates && req.body.location.coordinates.length === 2) {
      req.body.location.coordinates = req.body.location.coordinates.map(coord => parseFloat(coord.toFixed(8)));
    }
    
    const sensor = await Sensor.create(req.body);
    res.status(201).json({ success: true, data: sensor });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message || '创建传感器失败' });
  }
};

// @desc    更新传感器
// @route   PUT /api/sensors/:id
// @access  Private
exports.updateSensor = async (req, res) => {
  try {
    const sensor = await Sensor.findById(req.params.id);
    if (!sensor) {
      return res.status(404).json({ success: false, message: '未找到该传感器' });
    }
    if (sensor.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权访问此传感器' });
    }
    
    // 如果提供了fieldId，检查该地块是否存在且属于该用户
    if (req.body.fieldId) {
      const field = await Field.findById(req.body.fieldId);
      if (!field) {
        return res.status(404).json({ success: false, message: '未找到指定地块' });
      }
      if (field.owner.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: '无权将传感器关联到此地块' });
      }
    }
    
    // 处理坐标精度，确保保留8位小数
    if (req.body.location && req.body.location.coordinates && req.body.location.coordinates.length === 2) {
      req.body.location.coordinates = req.body.location.coordinates.map(coord => parseFloat(coord.toFixed(8)));
    }
    
    const updatedSensor = await Sensor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.status(200).json({ success: true, data: updatedSensor });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message || '更新传感器失败' });
  }
};

// @desc    删除传感器
// @route   DELETE /api/sensors/:id
// @access  Private
exports.deleteSensor = async (req, res) => {
  try {
    const sensor = await Sensor.findById(req.params.id);
    if (!sensor) {
      return res.status(404).json({ success: false, message: '未找到该传感器' });
    }
    if (sensor.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权访问此传感器' });
    }
    await Sensor.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || '删除传感器失败' });
  }
};

// @desc    记录传感器读数
// @route   POST /api/sensors/:id/readings
// @access  Private
exports.recordReading = async (req, res) => {
  try {
    const { value, unit } = req.body;
    
    if (!value || !unit) {
      return res.status(400).json({ success: false, message: '请提供读数值和单位' });
    }
    
    const sensor = await Sensor.findById(req.params.id);
    if (!sensor) {
      return res.status(404).json({ success: false, message: '未找到该传感器' });
    }
    if (sensor.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权访问此传感器' });
    }
    
    await sensor.recordReading(value, unit);
    res.status(200).json({ success: true, data: sensor });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message || '记录传感器读数失败' });
  }
};

// @desc    获取传感器的历史读数
// @route   GET /api/sensors/:id/readings
// @access  Private
exports.getReadings = async (req, res) => {
  try {
    const sensorId = req.params.id;
    
    // 可选的查询参数
    const limit = parseInt(req.query.limit) || 10; // 默认每页10条
    const page = parseInt(req.query.page) || 1; // 默认第一页
    const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
    const endDate = req.query.endDate ? new Date(req.query.endDate) : null;
    const sortBy = req.query.sortBy || 'timestamp'; // 默认按时间排序
    const sortOrder = req.query.sortOrder || 'desc'; // 默认降序
    
    // 构建查询条件
    let query = { sensor: sensorId };
    
    // 添加日期范围条件
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = startDate;
      if (endDate) query.timestamp.$lte = endDate;
    }
    
    // 获取总记录数
    const total = await Reading.countDocuments(query);
    
    // 创建排序对象
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    // 获取读数数据，根据排序条件
    const readings = await Reading.find(query)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit);
    
    // 计算总页数
    const totalPages = Math.ceil(total / limit) || 1;
    
    // 返回结果
    res.status(200).json({
      success: true,
      count: readings.length,
      data: readings,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (error) {
    console.error('获取传感器读数失败:', error);
    res.status(500).json({ success: false, message: error.message || '获取传感器读数失败' });
  }
};

// @desc    获取附近的传感器
// @route   GET /api/sensors/nearby
// @access  Private
exports.getNearbySensors = async (req, res) => {
  try {
    const { longitude, latitude, distance = 10000 } = req.query; // 默认10km
    
    if (!longitude || !latitude) {
      return res.status(400).json({ success: false, message: '请提供经纬度坐标' });
    }
    
    const sensors = await Sensor.find({
      owner: req.user.id,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: parseInt(distance)
        }
      }
    }).populate('fieldId', 'name location');
    
    res.status(200).json({ success: true, count: sensors.length, data: sensors });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || '获取附近传感器失败' });
  }
};

// @desc    更新传感器状态
// @route   PUT /api/sensors/:id/status
// @access  Private
exports.updateStatus = async (req, res) => {
  try {
    const { status, battery } = req.body;
    
    if (!status) {
      return res.status(400).json({ success: false, message: '请提供传感器状态' });
    }
    
    const sensor = await Sensor.findById(req.params.id);
    if (!sensor) {
      return res.status(404).json({ success: false, message: '未找到该传感器' });
    }
    if (sensor.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权访问此传感器' });
    }
    
    sensor.status = status;
    if (battery !== undefined) {
      sensor.battery = battery;
    }
    
    await sensor.save();
    res.status(200).json({ success: true, data: sensor });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message || '更新传感器状态失败' });
  }
};

// @desc    批量绑定传感器到地块
// @route   POST /api/sensors/bind
// @access  Private
exports.bindSensorsToField = async (req, res) => {
  try {
    const { sensorIds, fieldId } = req.body;
    
    if (!sensorIds || !Array.isArray(sensorIds) || sensorIds.length === 0) {
      return res.status(400).json({ success: false, message: '请提供有效的传感器ID列表' });
    }
    
    if (!fieldId) {
      return res.status(400).json({ success: false, message: '请提供地块ID' });
    }
    
    // 验证地块是否存在且属于当前用户
    const field = await Field.findById(fieldId);
    if (!field) {
      return res.status(404).json({ success: false, message: '未找到指定地块' });
    }
    if (field.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权将传感器关联到此地块' });
    }
    
    // 验证所有传感器是否都存在且属于当前用户
    const sensors = await Sensor.find({
      _id: { $in: sensorIds },
      owner: req.user.id
    });
    
    if (sensors.length !== sensorIds.length) {
      return res.status(400).json({ 
        success: false, 
        message: '部分传感器不存在或不属于当前用户',
        found: sensors.length,
        requested: sensorIds.length
      });
    }
    
    // 批量更新传感器的地块ID
    const updatePromises = sensors.map(sensor => 
      Sensor.findByIdAndUpdate(sensor._id, { fieldId }, { new: true })
    );
    
    await Promise.all(updatePromises);
    
    res.status(200).json({ 
      success: true, 
      message: `成功绑定 ${sensors.length} 个传感器到地块 "${field.name}"`,
      count: sensors.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || '批量绑定传感器失败' });
  }
};

// @desc    批量解除传感器与地块的绑定
// @route   POST /api/sensors/unbind
// @access  Private
exports.unbindSensorsFromField = async (req, res) => {
  try {
    const { sensorIds, fieldId } = req.body;
    
    // 验证传感器ID列表
    if (!sensorIds || !Array.isArray(sensorIds) || sensorIds.length === 0) {
      return res.status(400).json({ success: false, message: '请提供有效的传感器ID列表' });
    }
    
    // 如果提供了地块ID，仅解绑与该地块关联的传感器
    let query = {
      _id: { $in: sensorIds },
      owner: req.user.id
    };
    
    if (fieldId) {
      query.fieldId = fieldId;
    }
    
    // 查找符合条件的传感器
    const sensors = await Sensor.find(query);
    
    if (sensors.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '未找到符合条件的传感器'
      });
    }
    
    // 批量更新传感器，将fieldId设为null
    const sensorIdsToUpdate = sensors.map(sensor => sensor._id);
    const result = await Sensor.updateMany(
      { _id: { $in: sensorIdsToUpdate } },
      { $set: { fieldId: null } }
    );
    
    res.status(200).json({ 
      success: true, 
      message: `成功解除 ${result.modifiedCount} 个传感器的地块绑定`,
      count: result.modifiedCount
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || '批量解绑传感器失败' });
  }
};

// @desc    搜索局域网传感器设备
// @route   GET /api/sensors/discover
// @access  Private
exports.discoverSensors = async (req, res) => {
  try {
    // 模拟延迟，模拟网络搜索过程
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // 创建模拟设备数据
    const mockDevices = [
      {
        id: 'mock-device-1',
        name: '模拟温度传感器',
        host: '192.168.1.100',
        ip: '192.168.1.100',
        port: 80,
        type: '温度',
        model: 'TS-2000',
        battery: 85,
        status: '在线',
        discoveredAt: new Date(),
        coordinates: {
          lat: 35.123456,
          lng: 117.654321
        }
      },
      {
        id: 'mock-device-2',
        name: '模拟湿度传感器',
        host: '192.168.1.101',
        ip: '192.168.1.101',
        port: 80,
        type: '湿度',
        model: 'HS-1000',
        battery: 72,
        status: '在线',
        discoveredAt: new Date()
      },
      {
        id: 'mock-device-3',
        name: '模拟土壤湿度传感器',
        host: '192.168.1.102',
        ip: '192.168.1.102',
        port: 80,
        type: '土壤湿度',
        model: 'SMS-500',
        battery: 93,
        status: '在线',
        discoveredAt: new Date(),
        coordinates: {
          lat: 35.127890,
          lng: 117.661234
        }
      },
      {
        id: 'mock-device-4',
        name: '模拟光照传感器',
        host: '192.168.1.103',
        ip: '192.168.1.103',
        port: 80,
        type: '光照',
        model: 'LS-800',
        battery: 45,
        status: '在线',
        discoveredAt: new Date()
      },
      {
        id: 'mock-device-5',
        name: '模拟气压传感器',
        host: '192.168.1.104',
        ip: '192.168.1.104',
        port: 80,
        type: '气压',
        model: 'PS-300',
        battery: 68,
        status: '在线',
        discoveredAt: new Date()
      }
    ];
    
    // 随机选择2-5个设备返回，增加真实感
    const numberOfDevices = Math.floor(Math.random() * 4) + 2; // 2到5之间的随机数
    const shuffledDevices = [...mockDevices].sort(() => 0.5 - Math.random());
    const selectedDevices = shuffledDevices.slice(0, numberOfDevices);
    
    // 返回模拟设备数据
    return res.status(200).json({
      success: true,
      count: selectedDevices.length,
      data: selectedDevices
    });
    
  } catch (error) {
    console.error(`模拟扫描局域网设备失败: ${error.message}`);
    res.status(500).json({ 
      success: false, 
      message: error.message || '扫描局域网设备失败，请检查网络连接'
    });
  }
};

// @desc    获取设备详细信息
// @route   GET /api/sensors/device-info
// @access  Private
exports.getDeviceInfo = async (req, res) => {
  try {
    const { ip, port = 80 } = req.query;
    
    if (!ip) {
      return res.status(400).json({ success: false, message: '请提供设备IP地址' });
    }
    
    // 检查是否为模拟设备
    const mockDevices = {
      '192.168.1.100': {
        id: 'mock-device-1',
        name: '模拟温度传感器',
        type: '温度',
        model: 'TS-2000',
        battery: 85,
        status: '在线',
        ip: '192.168.1.100',
        port: 80,
        coordinates: {
          lat: 35.123456,
          lng: 117.654321
        }
      },
      '192.168.1.101': {
        id: 'mock-device-2',
        name: '模拟湿度传感器',
        type: '湿度',
        model: 'HS-1000',
        battery: 72,
        status: '在线',
        ip: '192.168.1.101',
        port: 80
      },
      '192.168.1.102': {
        id: 'mock-device-3',
        name: '模拟土壤湿度传感器',
        type: '土壤湿度',
        model: 'SMS-500',
        battery: 93,
        status: '在线',
        ip: '192.168.1.102',
        port: 80,
        coordinates: {
          lat: 35.127890,
          lng: 117.661234
        }
      },
      '192.168.1.103': {
        id: 'mock-device-4',
        name: '模拟光照传感器',
        type: '光照',
        model: 'LS-800',
        battery: 45,
        status: '在线',
        ip: '192.168.1.103',
        port: 80
      },
      '192.168.1.104': {
        id: 'mock-device-5',
        name: '模拟气压传感器',
        type: '气压',
        model: 'PS-300',
        battery: 68,
        status: '在线',
        ip: '192.168.1.104',
        port: 80
      }
    };
    
    // 模拟延迟
    await new Promise(resolve => setTimeout(resolve, 800));
    
    if (mockDevices[ip]) {
      return res.status(200).json({
        success: true,
        data: mockDevices[ip]
      });
    }
    
    // 如果请求的不是模拟设备，尝试ping实际设备
    try {
      const pingResult = await ping.promise.probe(ip, {
        timeout: 1,
        extra: ['-c', '1'],
      });
      
      if (!pingResult.alive) {
        return res.status(404).json({ success: false, message: '设备不可达，请检查IP地址是否正确' });
      }
      
      // 尝试获取实际设备信息
      try {
        const deviceApiUrl = `http://${ip}:${port}/info`;
        const response = await axios.get(deviceApiUrl, { timeout: 3000 });
        
        if (!response.data) {
          return res.status(404).json({ success: false, message: '无法获取设备信息' });
        }
        
        // 格式化设备信息
        const deviceInfo = {
          id: `${ip}:${port}`,
          name: response.data.name || '未命名设备',
          type: response.data.type || '未知',
          model: response.data.model || '未知',
          battery: response.data.battery || 100,
          status: response.data.status || '在线',
          ip: ip,
          port: port
        };
        
        // 获取设备坐标
        if (response.data.location && response.data.location.coordinates) {
          deviceInfo.coordinates = {
            lat: response.data.location.coordinates[1],
            lng: response.data.location.coordinates[0]
          };
        }
        
        // 返回设备详细信息
        return res.status(200).json({
          success: true,
          data: deviceInfo
        });
        
      } catch (apiError) {
        // 如果实际API调用失败，返回一个通用模拟设备
        return res.status(200).json({
          success: true,
          data: {
            id: `${ip}:${port}`,
            name: `未知设备 (${ip})`,
            type: '未知',
            model: '通用型',
            battery: 50,
            status: '在线',
            ip: ip,
            port: port
          }
        });
      }
    } catch (error) {
      return res.status(500).json({ 
        success: false, 
        message: `无法连接到设备: ${error.message}`
      });
    }
  } catch (error) {
    console.error(`获取设备详情失败: ${error.message}`);
    res.status(500).json({ 
      success: false, 
      message: error.message || '获取设备详情失败'
    });
  }
};

// @desc    手动触发模拟数据生成
// @route   POST /api/sensors/generate-mock-data
// @access  Private (管理员)
exports.generateMockData = async (req, res) => {
  try {
    // 验证用户是否有权限（此处应添加管理员权限检查）
    // 这里简化处理，实际应用中应当检查用户角色
    
    // 调用模拟器生成数据
    await sensorSimulator.generateAndSaveReadings();
    
    res.status(200).json({
      success: true,
      message: '已触发模拟数据生成'
    });
  } catch (error) {
    console.error('生成模拟数据失败:', error);
    res.status(500).json({ success: false, message: error.message || '生成模拟数据失败' });
  }
};

// @desc    获取模拟器状态
// @route   GET /api/sensors/simulator-status
// @access  Private (管理员)
exports.getSimulatorStatus = async (req, res) => {
  try {
    // 验证用户是否有权限（此处应添加管理员权限检查）
    
    const status = {
      isRunning: sensorSimulator.isRunning,
      intervalMinutes: sensorSimulator.intervalMinutes
    };
    
    res.status(200).json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('获取模拟器状态失败:', error);
    res.status(500).json({ success: false, message: error.message || '获取模拟器状态失败' });
  }
};

// @desc    控制模拟器（启动/停止）
// @route   POST /api/sensors/control-simulator
// @access  Private (管理员)
exports.controlSimulator = async (req, res) => {
  try {
    // 验证用户是否有权限（此处应添加管理员权限检查）
    
    const { action, intervalMinutes } = req.body;
    
    if (action === 'start') {
      sensorSimulator.start(intervalMinutes);
      res.status(200).json({
        success: true,
        message: `模拟器已启动，间隔为${sensorSimulator.intervalMinutes}分钟`
      });
    } else if (action === 'stop') {
      sensorSimulator.stop();
      res.status(200).json({
        success: true,
        message: '模拟器已停止'
      });
    } else {
      res.status(400).json({
        success: false,
        message: '无效的操作，请指定 start 或 stop'
      });
    }
  } catch (error) {
    console.error('控制模拟器失败:', error);
    res.status(500).json({ success: false, message: error.message || '控制模拟器失败' });
  }
};

// @desc    批量导入历史读数
// @route   POST /api/sensors/:id/historical-readings
// @access  Private
exports.recordHistoricalReadings = async (req, res) => {
  try {
    const sensorId = req.params.id;
    
    // 验证传感器是否存在
    const sensor = await Sensor.findById(sensorId);
    if (!sensor) {
      return res.status(404).json({ success: false, message: '未找到该传感器' });
    }
    
    // 验证权限
    if (sensor.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权访问此传感器' });
    }
    
    // 获取请求体中的读数数组
    const { readings } = req.body;
    
    // 验证读数数组
    if (!Array.isArray(readings) || readings.length === 0) {
      return res.status(400).json({ success: false, message: '读数数据格式无效' });
    }
    
    // 处理每个读数记录
    const readingDocuments = readings.map(reading => ({
      sensor: sensorId,
      value: reading.value,
      unit: reading.unit,
      timestamp: new Date(reading.timestamp)
    }));
    
    // 批量创建读数记录
    const savedReadings = await Reading.insertMany(readingDocuments);
    
    // 更新传感器最新读数（使用最新时间的读数）
    const latestReading = readingDocuments.reduce((latest, current) => {
      if (!latest || new Date(current.timestamp) > new Date(latest.timestamp)) {
        return current;
      }
      return latest;
    }, null);
    
    if (latestReading) {
      sensor.lastReading = {
        value: latestReading.value,
        unit: latestReading.unit,
        timestamp: latestReading.timestamp
      };
      await sensor.save();
    }
    
    res.status(201).json({
      success: true,
      count: savedReadings.length,
      message: `成功导入 ${savedReadings.length} 条历史读数`
    });
  } catch (error) {
    console.error('批量导入历史读数失败:', error);
    res.status(500).json({ success: false, message: error.message || '批量导入历史读数失败' });
  }
}; 