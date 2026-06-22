const express = require('express');
const { 
  createField, 
  getFields, 
  getField, 
  updateField, 
  deleteField
} = require('../controllers/fieldController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// 所有路由都需要认证
router.use(protect);

// 地块路由
router.route('/')
  .get(getFields)
  .post(createField);

router.route('/:id')
  .get(getField)
  .put(updateField)
  .delete(deleteField);

module.exports = router; 