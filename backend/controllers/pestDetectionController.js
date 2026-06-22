const PestDetection = require('../models/PestDetection');
const Field = require('../models/Field');
const asyncHandler = require('../middleware/async');
const ErrorResponse = require('../utils/errorResponse');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const FormData = require('form-data');
const { upload, getPublicUrl } = require('../utils/fileUpload');
const config = require('../config');
const { translatePestType } = require('../utils/pestTypeUtils');
const { cleanAnswer } = require('../utils/textFormatter');

// 配置文件存储
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/pest-detection');
    
    // 确保目录存在
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    // 生成唯一文件名
    const uniqueSuffix = `${Date.now()}-${uuidv4()}`;
    const extension = path.extname(file.originalname);
    cb(null, `pest-image-${uniqueSuffix}${extension}`);
  }
});

// 过滤文件类型
const fileFilter = (req, file, cb) => {
  // 只接受图片类型
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new ErrorResponse('请上传图片文件', 400), false);
  }
};

// 初始化上传中间件
const uploadMulter = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 限制10MB
  },
  fileFilter: fileFilter
});

// AI服务配置
const AI_API_URL = process.env.AI_API_URL || 'http://localhost:8000/api/pest/detect';

// @desc    获取所有病虫害检测记录
// @route   GET /api/pest-detection
// @access  Private
exports.getAllPestDetections = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const totalResults = await PestDetection.countDocuments();
    const pestDetections = await PestDetection.find()
      .sort({ detectionDate: -1 })
      .skip(skip)
      .limit(limit)
      .populate('field', 'name location')
      .populate('createdBy', 'firstName lastName');
    
    res.status(200).json({
      success: true,
      count: pestDetections.length,
      total: totalResults,
      page,
      pages: Math.ceil(totalResults / limit),
      data: pestDetections
    });
  } catch (error) {
    console.error('获取病虫害检测记录出错:', error);
    res.status(500).json({
      success: false,
      message: '获取病虫害检测记录失败',
      error: error.message
    });
  }
};

// @desc    获取特定地块的病虫害检测记录
// @route   GET /api/pest-detection/field/:fieldId
// @access  Private
exports.getFieldPestDetections = async (req, res) => {
  try {
    const fieldId = req.params.fieldId;
    
    // 验证地块是否存在
    const field = await Field.findById(fieldId);
    if (!field) {
      return res.status(404).json({
        success: false,
        message: '未找到该地块'
      });
    }
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const totalResults = await PestDetection.countDocuments({ field: fieldId });
    const pestDetections = await PestDetection.find({ field: fieldId })
      .sort({ detectionDate: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'firstName lastName');
    
    res.status(200).json({
      success: true,
      count: pestDetections.length,
      total: totalResults,
      page,
      pages: Math.ceil(totalResults / limit),
      data: pestDetections
    });
  } catch (error) {
    console.error('获取地块病虫害检测记录出错:', error);
    res.status(500).json({
      success: false,
      message: '获取地块病虫害检测记录失败',
      error: error.message
    });
  }
};

// @desc    上传图片并进行病虫害检测
// @route   POST /api/pest-detection/upload
// @access  Private
exports.uploadAndDetect = async (req, res) => {
  console.log("进入uploadAndDetect处理函数");
  
  try {
    // 检查文件是否存在
    if (!req.file) {
      console.log("未检测到上传文件");
      return res.status(400).json({
        success: false,
        message: '请上传图片'
      });
    }
    
    console.log("接收到文件:", req.file.originalname, "路径:", req.file.path);
    
    const fieldId = req.body.fieldId;
    if (!fieldId) {
      console.log("缺少地块ID");
      return res.status(400).json({
        success: false,
        message: '请提供地块ID'
      });
    }
    
    // 验证地块是否存在
    console.log("查询地块信息, ID:", fieldId);
    const field = await Field.findById(fieldId);
    if (!field) {
      console.log("未找到地块:", fieldId);
      return res.status(404).json({
        success: false,
        message: '未找到该地块'
      });
    }
    
    // 获取上传文件的URL
    const uploadedImagePath = req.file.path;
    const uploadedImageUrl = getPublicUrl(req.file.filename);
    console.log("文件路径:", uploadedImagePath);
    console.log("文件URL:", uploadedImageUrl);
    
    // 检查文件是否存在
    if (!fs.existsSync(uploadedImagePath)) {
      console.error("文件不存在:", uploadedImagePath);
      return res.status(500).json({
        success: false,
        message: '文件上传失败: 找不到上传的文件'
      });
    }
    
    // 调用AI服务进行病虫害检测
    const formData = new FormData();
    formData.append('image', fs.createReadStream(uploadedImagePath));
    
    // 设置可视化参数
    formData.append('visualize', 'true');
    formData.append('conf_threshold', '0.1'); // 降低置信度阈值以提高检测敏感度
    
    let aiResponse = null;
    
    try {
      const aiServiceUrl = `${config.AI_SERVICE_URL}/api/pest/detect`;
      console.log(`调用AI服务检测: ${aiServiceUrl}`);
      
      // 先尝试检查AI服务是否可用
      try {
        await axios.get(`${config.AI_SERVICE_URL}/health`, { timeout: 5000 });
        console.log("AI服务健康检查通过");
      } catch (healthError) {
        console.error("AI服务健康检查失败:", healthError.message);
        console.log("尝试继续进行检测...");
      }
      
      // 添加更多调试信息
      console.log("请求头:", formData.getHeaders());
      
      aiResponse = await axios.post(
        aiServiceUrl,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
          },
          timeout: 60000, // 60秒超时
          maxContentLength: Infinity,
          maxBodyLength: Infinity
        }
      );
      
      console.log('AI服务响应状态:', aiResponse.status);
      console.log('AI服务响应内容类型:', typeof aiResponse.data);
      
      if (!aiResponse.data || !aiResponse.data.success) {
        console.error('AI检测失败:', JSON.stringify(aiResponse.data));
        return res.status(500).json({
          success: false,
          message: '病虫害检测服务返回错误',
          error: aiResponse.data?.error || '未知错误'
        });
      }
      
      console.log("检测结果:", 
        "检测数量:", aiResponse.data.detection_count,
        "处理时间:", aiResponse.data.process_time);
      
      // 确保响应包含必要的字段
      if (!aiResponse.data.detections) {
        console.log("响应中缺少detections字段，使用空数组代替");
        aiResponse.data.detections = [];
      } else {
        // 为每个检测结果添加中文名称
        aiResponse.data.detections = aiResponse.data.detections.map(detection => ({
          ...detection,
          class_name_zh: translatePestType(detection.class_name) // 添加中文类名
        }));
      }
      
      if (!aiResponse.data.class_statistics) {
        console.log("响应中缺少class_statistics字段，使用空数组代替");
        aiResponse.data.class_statistics = [];
      } else {
        // 添加中文名称字段
        aiResponse.data.class_statistics = aiResponse.data.class_statistics.map(stat => ({
          ...stat,
          name_zh: translatePestType(stat.name) // 添加中文名称
        }));
      }
      
      // 保存标注后的图片
      let annotatedImageUrl = null;
      if (aiResponse.data.visualized_image) {
        // 解码base64图片并保存
        try {
          console.log("处理标注图像...");
          const base64Data = aiResponse.data.visualized_image.replace(/^data:image\/\w+;base64,/, '');
          const annotatedBuffer = Buffer.from(base64Data, 'base64');
          const annotatedFilename = `annotated_${path.basename(req.file.filename)}`;
          const annotatedPath = path.join(path.dirname(uploadedImagePath), annotatedFilename);
          
          fs.writeFileSync(annotatedPath, annotatedBuffer);
          annotatedImageUrl = getPublicUrl(annotatedFilename);
          console.log('标注图像已保存:', annotatedPath);
        } catch (imageError) {
          console.error('保存标注图像失败:', imageError);
          // 继续处理，即使标注图像保存失败
        }
      } else {
        console.log("响应中没有visualized_image字段");
      }
      
      // 创建检测记录
      console.log("创建数据库记录...");
      const newPestDetection = new PestDetection({
        field: fieldId,
        image: {
          original: uploadedImageUrl,
          annotated: annotatedImageUrl
        },
        location: field.location?.coordinates || null,
        detectionResults: {
          success: true,
          processTime: aiResponse.data.process_time || 0,
          detectionCount: aiResponse.data.detection_count || 0,
          detections: aiResponse.data.detections || [],
          classStatistics: aiResponse.data.class_statistics || []
        },
        // 根据检测结果自动设置严重程度（在PestDetection模型中通过pre-save钩子完成）
        createdBy: req.user._id
      });
      
      await newPestDetection.save();
      console.log("检测记录已保存, ID:", newPestDetection._id);
      
      res.status(201).json({
        success: true,
        message: '病虫害检测成功',
        data: newPestDetection
      });
      
    } catch (aiError) {
      console.error('调用AI服务失败:', aiError.message);
      console.error('错误详情:', aiError.response?.data || '无详细信息');
      return res.status(500).json({
        success: false,
        message: 'AI服务连接失败',
        error: aiError.message
      });
    }
  } catch (error) {
    console.error('病虫害检测上传出错:', error.message);
    console.error('错误堆栈:', error.stack);
    res.status(500).json({
      success: false,
      message: '病虫害检测上传失败',
      error: error.message
    });
  }
};

// @desc    获取单个病虫害检测记录
// @route   GET /api/pest-detection/:id
// @access  Private
exports.getPestDetectionById = async (req, res) => {
  try {
    const pestDetection = await PestDetection.findById(req.params.id)
      .populate('field', 'name location geometry plantingDate wheatVariety')
      .populate('createdBy', 'firstName lastName');
    
    if (!pestDetection) {
      return res.status(404).json({
        success: false,
        message: '未找到该检测记录'
      });
    }
    
    res.status(200).json({
      success: true,
      data: pestDetection
    });
  } catch (error) {
    console.error('获取病虫害检测详情出错:', error);
    res.status(500).json({
      success: false,
      message: '获取病虫害检测详情失败',
      error: error.message
    });
  }
};

// @desc    更新病虫害检测记录
// @route   PUT /api/pest-detection/:id
// @access  Private
exports.updatePestDetection = async (req, res) => {
  try {
    const { status, treatmentRecommendation, notes } = req.body;
    const updateData = {};
    
    if (status) updateData.status = status;
    if (treatmentRecommendation) updateData.treatmentRecommendation = treatmentRecommendation;
    if (notes) updateData.notes = notes;
    
    const updatedPestDetection = await PestDetection.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );
    
    if (!updatedPestDetection) {
      return res.status(404).json({
        success: false,
        message: '未找到该检测记录'
      });
    }
    
    res.status(200).json({
      success: true,
      message: '检测记录更新成功',
      data: updatedPestDetection
    });
  } catch (error) {
    console.error('更新病虫害检测记录出错:', error);
    res.status(500).json({
      success: false,
      message: '更新病虫害检测记录失败',
      error: error.message
    });
  }
};

// @desc    删除病虫害检测记录
// @route   DELETE /api/pest-detection/:id
// @access  Private
exports.deletePestDetection = async (req, res) => {
  try {
    const pestDetection = await PestDetection.findById(req.params.id);
    
    if (!pestDetection) {
      return res.status(404).json({
        success: false,
        message: '未找到该检测记录'
      });
    }
    
    // 如果用户不是创建者且不是管理员，则无权删除
    if (pestDetection.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: '您无权删除此检测记录'
      });
    }
    
    // 删除相关图片文件
    if (pestDetection.image?.original) {
      const originalFilename = path.basename(pestDetection.image.original);
      const originalPath = path.join(config.UPLOAD_DIR, originalFilename);
      if (fs.existsSync(originalPath)) {
        fs.unlinkSync(originalPath);
      }
    }
    
    if (pestDetection.image?.annotated) {
      const annotatedFilename = path.basename(pestDetection.image.annotated);
      const annotatedPath = path.join(config.UPLOAD_DIR, annotatedFilename);
      if (fs.existsSync(annotatedPath)) {
        fs.unlinkSync(annotatedPath);
      }
    }
    
    await pestDetection.remove();
    
    res.status(200).json({
      success: true,
      message: '检测记录删除成功'
    });
  } catch (error) {
    console.error('删除病虫害检测记录出错:', error);
    res.status(500).json({
      success: false,
      message: '删除病虫害检测记录失败',
      error: error.message
    });
  }
};

// @desc    获取检测统计数据
// @route   GET /api/pest-detection/stats
// @access  Private
exports.getPestDetectionStats = asyncHandler(async (req, res, next) => {
  // 获取时间范围
  const { startDate, endDate } = req.query;
  const dateFilter = {};
  
  if (startDate) {
    dateFilter.detectionDate = { $gte: new Date(startDate) };
  }
  
  if (endDate) {
    if (!dateFilter.detectionDate) dateFilter.detectionDate = {};
    dateFilter.detectionDate.$lte = new Date(endDate);
  }
  
  // 聚合查询 - 按严重程度统计
  const severityStats = await PestDetection.aggregate([
    { $match: { ...dateFilter } },
    { $group: { _id: '$severity', count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);
  
  // 按害虫类型统计
  const pestTypeStats = await PestDetection.aggregate([
    { $match: { ...dateFilter } },
    { $unwind: '$detectionResults.classStatistics' },
    { 
      $group: { 
        _id: '$detectionResults.classStatistics.name', 
        count: { $sum: '$detectionResults.classStatistics.count' } 
      } 
    },
    { $sort: { count: -1 } },
    { $limit: 10 }
  ]);
  
  // 获取最近检测的趋势
  const dateRangeFilter = { ...dateFilter };
  if (!dateRangeFilter.detectionDate) {
    dateRangeFilter.detectionDate = { 
      $gte: new Date(new Date().setDate(new Date().getDate() - 30)) 
    };
  }
  
  const trendData = await PestDetection.aggregate([
    { $match: dateRangeFilter },
    { 
      $group: { 
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$detectionDate' } },
        count: { $sum: 1 },
        avgDetectionCount: { $avg: '$detectionResults.detectionCount' }
      } 
    },
    { $sort: { _id: 1 } }
  ]);
  
  res.status(200).json({
    success: true,
    data: {
      severityStats,
      pestTypeStats,
      trendData
    }
  });
});

// @desc    获取AI生成的处理建议
// @route   POST /api/pest-detection/:id/ai-suggestion
// @access  Private
exports.getAITreatmentSuggestion = asyncHandler(async (req, res, next) => {
  try {
    // 获取病虫害检测记录
    const pestDetection = await PestDetection.findById(req.params.id)
      .populate('field', 'name location geometry plantingDate wheatVariety description size')
      .populate('createdBy', 'firstName lastName');
    
    if (!pestDetection) {
      return res.status(404).json({
        success: false,
        message: '未找到该检测记录'
      });
    }
    
    // 获取地块ID
    const fieldId = pestDetection.field._id;
    
    // 获取最近7天的传感器数据平均值
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    
    // 查找与该地块关联的传感器
    const Sensor = require('../models/Sensor');
    const sensors = await Sensor.find({ fieldId: fieldId });
    
    // 获取每个传感器最近7天的读数平均值
    const Reading = require('../models/Reading');
    const sensorReadings = [];
    
    for (const sensor of sensors) {
      const readings = await Reading.find({
        sensor: sensor._id,
        timestamp: { $gte: startDate, $lte: endDate }
      });
      
      // 计算平均值
      let sum = 0;
      readings.forEach(reading => {
        sum += reading.value;
      });
      
      const avgValue = readings.length > 0 ? sum / readings.length : 0;
      
      sensorReadings.push({
        sensorId: sensor._id,
        sensorName: sensor.name,
        sensorType: sensor.type,
        avgValue: avgValue.toFixed(2),
        unit: readings.length > 0 ? readings[0].unit : sensor.unit || '',
        readingsCount: readings.length
      });
    }
    
    // 准备调用QA系统的参数
    // 构建问题
    let pestTypesList = '';
    if (pestDetection.detectionResults && pestDetection.detectionResults.classStatistics) {
      pestTypesList = pestDetection.detectionResults.classStatistics
        .map(stat => `${translatePestType(stat.name)}(${stat.count}个)`)
        .join('、');
    }
    
    const fieldInfo = pestDetection.field;
    const question = `请针对以下情况提供最简短、最直接的小麦病虫害防治建议，不超过100字：
    病虫害：${pestTypesList || '未检测到病虫害'}
    严重程度：${pestDetection.severity}
    地块：${fieldInfo.name}，${fieldInfo.size || '未知'}亩，品种${fieldInfo.wheatVariety || '未知'}
    环境：${sensorReadings.map(s => `${s.sensorType}${s.avgValue}${s.unit}`).join('，')}
    请直接给出操作建议，省略问候语和背景介绍。`;
    
    // 发送请求到AI服务
    try {
      const axios = require('axios');
      const aiResponse = await axios.post(`${config.AI_SERVICE_URL}/api/qa`, {
        question: question,
        use_llm: true,
        field_context: {
          id: fieldInfo._id.toString(),
          name: fieldInfo.name,
          wheatVariety: fieldInfo.wheatVariety,
          plantingDate: fieldInfo.plantingDate,
          size: fieldInfo.size,
          description: fieldInfo.description
        },
        sensor_contexts: sensorReadings
      });
      
      if (aiResponse.data && aiResponse.data.answer) {
        // 清洗格式化AI返回的文本
        const formattedAnswer = cleanAnswer(aiResponse.data.answer);
        
        // 更新病虫害记录的处理建议
        pestDetection.treatmentRecommendation = formattedAnswer;
        await pestDetection.save();
        
        return res.status(200).json({
          success: true,
          message: '成功获取AI处理建议',
          data: {
            suggestion: formattedAnswer,
            questionType: aiResponse.data.question_type,
            isEnhanced: aiResponse.data.is_enhanced,
            pestDetection: pestDetection
          }
        });
      } else {
        throw new Error('AI服务未返回有效建议');
      }
    } catch (aiError) {
      console.error('调用AI服务失败:', aiError.message);
      return res.status(500).json({
        success: false,
        message: 'AI建议服务连接失败',
        error: aiError.message || '未知错误'
      });
    }
  } catch (error) {
    console.error('获取AI处理建议失败:', error);
    return res.status(500).json({
      success: false,
      message: '获取AI处理建议失败',
      error: error.message
    });
  }
}); 