const express = require('express');
const {
  uploadAndDetect,
  getPestDetections,
  getPestDetection,
  getFieldPestDetections,
  updatePestDetection,
  deletePestDetection,
  getPestDetectionStats
} = require('../controllers/pestDetectionController');

const PestDetection = require('../models/PestDetection');
const advancedResults = require('../middleware/advancedResults');
const { protect } = require('../middleware/auth');

const router = express.Router();

// 应用保护中间件到所有路由
router.use(protect);

// 获取统计数据
router.route('/stats').get(getPestDetectionStats);

// 上传和检测路由
router.route('/upload').post(uploadAndDetect);

// 获取特定地块的检测记录
router.route('/field/:fieldId').get(getFieldPestDetections);

// 基本CRUD路由
router
  .route('/')
  .get(
    advancedResults(PestDetection, {
      path: 'field',
      select: 'name location'
    }),
    getPestDetections
  );

router
  .route('/:id')
  .get(getPestDetection)
  .put(updatePestDetection)
  .delete(deletePestDetection);

module.exports = router; 