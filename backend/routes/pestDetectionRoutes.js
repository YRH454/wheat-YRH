const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { protect } = require('../middleware/auth');
const { 
  getAllPestDetections, 
  getPestDetectionById, 
  getFieldPestDetections, 
  uploadAndDetect, 
  updatePestDetection, 
  deletePestDetection,
  getAITreatmentSuggestion
} = require('../controllers/pestDetectionController');
const { initUploadDirs } = require('../utils/fileUpload');

// 初始化上传目录
initUploadDirs();

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../uploads/pest-detection');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 配置文件上传
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    // 再次确保目录存在
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  // 只接受图片格式
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('只能上传图片文件！'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 限制5MB
  },
  fileFilter: fileFilter
});

// 应用保护中间件到所有路由
router.use(protect);

// 基本路由
router.route('/')
  .get(getAllPestDetections);

// 按地块ID获取检测记录
router.route('/field/:fieldId')
  .get(getFieldPestDetections);

// 上传图片并检测
router.route('/upload')
  .post(function(req, res, next) {
    console.log("开始处理文件上传请求...");
    upload.single('image')(req, res, function(err) {
      if (err) {
        console.error("文件上传中间件错误:", err);
        return res.status(400).json({
          success: false,
          message: err.message || '文件上传失败'
        });
      }
      console.log("文件上传成功，继续处理...");
      next();
    });
  }, uploadAndDetect);

// 获取AI生成的处理建议
router.route('/:id/ai-suggestion').post(getAITreatmentSuggestion);

// 单个检测记录操作
router.route('/:id')
  .get(getPestDetectionById)
  .put(updatePestDetection)
  .delete(deletePestDetection);

module.exports = router; 