/**
 * 病虫害类型相关工具函数 - 后端版本
 */

// 英文到中文的病虫害种类映射
const pestTypeMap = {
  'Earias cupreoviridis Walker': '短刺棉铃虫',
  'Ferisia pseudococcus (Signoret)': '扶桑绵粉蚧',
  'Luperomorpha vittata Duvivier': '条纹跳甲',
  'Pericallia ricini Fabricius (form 1)': '黄斑星天牛',
  'SL8 Microtermes': '白蚁',
  'Spodoptera exigua (hubner) (form 1)': '甜菜夜蛾',
  'Tetranychus bioculats (Wood-Mason)': '二斑叶螨',
  'cutworm': '地老虎',
  'field': '田地',
  'background': '背景'
};

/**
 * 将英文病虫害名称转换为中文
 * @param {string} englishName 英文名称
 * @returns {string} 中文名称
 */
const translatePestType = (englishName) => {
  if (!englishName) return '';
  return pestTypeMap[englishName] || englishName;
};

/**
 * 获取病虫害种类严重程度对应的样式类
 * @param {string} severity The severity level
 * @returns {string} 样式类名
 */
const getSeverityBadgeClass = (severity) => {
  const classes = {
    '无': 'success',
    '轻微': 'info',
    '中等': 'warning',
    '严重': 'danger',
    '极严重': 'dark'
  };
  return classes[severity] || 'secondary';
};

/**
 * 获取处理状态对应的样式类
 * @param {string} status 处理状态
 * @returns {string} 样式类名
 */
const getStatusBadgeClass = (status) => {
  const classes = {
    '待处理': 'secondary',
    '处理中': 'primary',
    '已处理': 'success',
    '监控中': 'info'
  };
  return classes[status] || 'secondary';
};

module.exports = {
  translatePestType,
  getSeverityBadgeClass,
  getStatusBadgeClass
}; 