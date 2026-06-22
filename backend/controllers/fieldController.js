const Field = require('../models/Field');

// @desc    创建新地块
// @route   POST /api/fields
// @access  Private
exports.createField = async (req, res) => {
  try {
    // 添加当前用户ID作为地块所有者
    req.body.owner = req.user.id;
    
    const field = await Field.create(req.body);
    
    res.status(201).json({
      success: true,
      data: field
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '创建地块失败'
    });
  }
};

// @desc    获取所有地块
// @route   GET /api/fields
// @access  Private
exports.getFields = async (req, res) => {
  try {
    // 只获取当前用户的地块
    const fields = await Field.find({ owner: req.user.id });
    
    res.status(200).json({
      success: true,
      count: fields.length,
      data: fields
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '获取地块失败'
    });
  }
};

// @desc    获取单个地块
// @route   GET /api/fields/:id
// @access  Private
exports.getField = async (req, res) => {
  try {
    const field = await Field.findById(req.params.id);
    
    if (!field) {
      return res.status(404).json({
        success: false,
        message: '未找到该地块'
      });
    }
    
    // 确保用户只能访问自己的地块
    if (field.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '无权访问此地块'
      });
    }
    
    res.status(200).json({
      success: true,
      data: field
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '获取地块失败'
    });
  }
};

// @desc    更新地块
// @route   PUT /api/fields/:id
// @access  Private
exports.updateField = async (req, res) => {
  try {
    let field = await Field.findById(req.params.id);
    
    if (!field) {
      return res.status(404).json({
        success: false,
        message: '未找到该地块'
      });
    }
    
    // 确保用户只能更新自己的地块
    if (field.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '无权更新此地块'
      });
    }
    
    field = await Field.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    
    res.status(200).json({
      success: true,
      data: field
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || '更新地块失败'
    });
  }
};

// @desc    删除地块
// @route   DELETE /api/fields/:id
// @access  Private
exports.deleteField = async (req, res) => {
  try {
    const field = await Field.findById(req.params.id);
    
    if (!field) {
      return res.status(404).json({
        success: false,
        message: '未找到该地块'
      });
    }
    
    // 确保用户只能删除自己的地块
    if (field.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '无权删除此地块'
      });
    }
    
    await field.deleteOne();
    
    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || '删除地块失败'
    });
  }
};
