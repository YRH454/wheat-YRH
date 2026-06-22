/**
 * 高级结果处理中间件
 * 支持过滤、排序、分页和字段选择等功能
 * @param {Model} model Mongoose模型
 * @param {Object} populate 关联填充配置
 * @returns {Function} 中间件函数
 */
const advancedResults = (model, populate) => async (req, res, next) => {
  let query;

  // 复制req.query
  const reqQuery = { ...req.query };

  // 排除特定字段
  const removeFields = ['select', 'sort', 'page', 'limit'];
  removeFields.forEach(param => delete reqQuery[param]);

  // 创建查询字符串
  let queryStr = JSON.stringify(reqQuery);

  // 创建操作符 ($gt, $gte, $lt, $lte, $in)
  queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

  // 构建查询
  query = model.find(JSON.parse(queryStr));

  // 字段选择
  if (req.query.select) {
    const fields = req.query.select.split(',').join(' ');
    query = query.select(fields);
  }

  // 排序
  if (req.query.sort) {
    const sortBy = req.query.sort.split(',').join(' ');
    query = query.sort(sortBy);
  } else {
    query = query.sort('-createdAt');
  }

  // 分页
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await model.countDocuments(JSON.parse(queryStr));

  query = query.skip(startIndex).limit(limit);

  // 填充关联数据
  if (populate) {
    query = query.populate(populate);
  }

  // 执行查询
  const results = await query;

  // 分页结果
  const pagination = {};

  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit
    };
  }

  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit
    };
  }

  res.advancedResults = {
    success: true,
    count: results.length,
    pagination,
    data: results
  };

  next();
};

module.exports = advancedResults; 