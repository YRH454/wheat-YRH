const express = require('express');
const { 
  createSensor,
  getSensors,
  getSensor,
  updateSensor,
  deleteSensor,
  recordReading,
  getReadings,
  getNearbySensors,
  updateStatus,
  bindSensorsToField,
  unbindSensorsFromField,
  discoverSensors,
  getDeviceInfo,
  generateMockData,
  getSimulatorStatus,
  controlSimulator,
  recordHistoricalReadings
} = require('../controllers/sensorController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// 所有路由都需要认证
router.use(protect);

// 获取附近的传感器
router.route('/nearby').get(getNearbySensors);

// 局域网设备发现相关
router.route('/discover').get(discoverSensors);
router.route('/device-info').get(getDeviceInfo);

// 批量绑定和解绑传感器
router.route('/bind').post(bindSensorsToField);
router.route('/unbind').post(unbindSensorsFromField);

// 传感器基本操作
router.route('/').get(getSensors).post(createSensor);
router.route('/:id').get(getSensor).put(updateSensor).delete(deleteSensor);

// 传感器读数和状态相关
router.route('/:id/readings').get(getReadings).post(recordReading);
router.route('/:id/historical-readings').post(recordHistoricalReadings);
router.route('/:id/status').put(updateStatus);

// 模拟数据生成和模拟器控制
router.route('/generate-mock-data').post(generateMockData);
router.route('/simulator-status').get(getSimulatorStatus);
router.route('/control-simulator').post(controlSimulator);

module.exports = router; 