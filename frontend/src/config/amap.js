/**
 * 高德地图配置
 */
export const mapConfig = {
  // 高德地图Web API密钥
  key: 'c29892ad305017050a01ab96633835be',
  // 高德地图安全密钥
  securityKey: '7b41f6e3cd308ebccf91f1388de1d6ed',
  // 高德地图API版本
  version: '2.0',
  // 高德地图插件
  plugins: 'AMap.PolygonEditor,AMap.DistrictSearch,AMap.Geocoder,AMap.Scale,AMap.ToolBar,AMap.PlaceSearch,AMap.GeometryUtil'
};

/**
 * 获取高德地图API URL
 * @returns {string} 高德地图API URL
 */
export const getAMapApiUrl = () => {
  return `https://webapi.amap.com/maps?v=${mapConfig.version}&key=${mapConfig.key}&plugin=${mapConfig.plugins}`;
};

/**
 * 创建安全配置
 * 在使用高德地图API前应该调用此函数
 */
export const setupMapSecurity = () => {
  if (window._AMapSecurityConfig === undefined) {
    window._AMapSecurityConfig = {
      securityJsCode: mapConfig.securityKey
    };
  }
};

export default mapConfig; 