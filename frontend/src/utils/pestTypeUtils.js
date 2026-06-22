/**
 * 病虫害类型相关工具函数
 */

// 英文到中文的病虫害种类映射
const pestTypeMap = {
  'Aug_Pericallia ricini Fabricius (form 1)': '黄斑星天牛',
  'field_cricket': '蟋蟀',
  'Aug_Spodoptera exigua (hubner) (form 1)': '甜菜夜蛾',
  'Pericallia ricini Fabricius (form 1)': '黄斑星天牛',
  'Aug_Tetranychus bioculats (Wood-Mason)': '二斑叶螨',
  'Spodoptera exigua (hubner) (form 1)': '甜菜夜蛾',
  'Aug_Nupserha bicolor (Dutta)': '双色天牛',
  'Jute_stem_weevil': '黄麻茎象甲',
  'Aug_Scopula emissaria Walker': '尺蛾',
  'Aug_Luperomorpha vittata Duvivier': '条纹跳甲',
  'Aug_Ferisia pseudococcus (Signoret)': '扶桑绵粉蚧',
  'cutworm': '地老虎',
  'Aug_Earias cupreoviridis Walker': '短刺棉铃虫',
  'Aug_SL8 Microtermes obesi Holmgren': '白蚁'
};

/**
 * 将英文病虫害名称转换为中文
 * @param {string} englishName 英文名称
 * @returns {string} 中文名称
 */
export const translatePestType = (englishName) => {
  if (!englishName) return '';
  return pestTypeMap[englishName] || englishName;
};

/**
 * 获取病虫害种类严重程度对应的样式类
 * @param {string} severity 严重程度
 * @returns {string} 样式类名
 */
export const getSeverityBadgeClass = (severity) => {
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
export const getStatusBadgeClass = (status) => {
  const classes = {
    '待处理': 'secondary',
    '处理中': 'primary',
    '已处理': 'success',
    '监控中': 'info'
  };
  return classes[status] || 'secondary';
};

export default {
  translatePestType,
  getSeverityBadgeClass,
  getStatusBadgeClass
}; 