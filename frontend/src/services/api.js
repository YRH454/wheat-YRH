import axios from 'axios';

const API_URL = '/api';

// 创建axios实例
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// 请求拦截器添加token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

// 响应拦截器处理常见错误
api.interceptors.response.use(
  response => {
    return response;
  },
  error => {
    if (error.response && error.response.status === 401) {
      // 未授权，清除token并重定向到登录页
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// 认证相关API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me')
};

// 地块相关API
export const fieldAPI = {
  getFields: () => api.get('/fields'),
  getField: (id) => api.get(`/fields/${id}`),
  createField: (fieldData) => api.post('/fields', fieldData),
  updateField: (id, fieldData) => api.put(`/fields/${id}`, fieldData),
  deleteField: (id) => api.delete(`/fields/${id}`),
};

// 传感器相关API
export const sensorAPI = {
  getAllSensors: () => {
    return api.get('/sensors');
  },
  
  getFieldSensors: (fieldId) => {
    return api.get(`/fields/${fieldId}/sensors`);
  },
  
  getSensor: (sensorId) => {
    return api.get(`/sensors/${sensorId}`);
  },
  
  getSensorHistory: (sensorId, startDate, endDate) => {
    // 首先尝试使用readings端点，这可能是后端实际实现的方式
    console.log(`尝试获取传感器 ${sensorId} 的历史数据，起始日期: ${startDate}，结束日期: ${endDate}`);
    return api.get(`/sensors/${sensorId}/readings`, {
      params: { startDate, endDate }
    }).then(response => {
      console.log('获取传感器历史数据成功:', response.data);
      return response;
    }).catch(error => {
      console.error('获取传感器历史数据失败:', error);
      throw error;
    });
  },
  
  // 备用的传感器历史数据获取方法
  getSensorHistoryAlternative: (sensorId, startDate, endDate) => {
    // 尝试几种可能的API端点格式
    console.log('使用备用方法获取传感器历史数据');
    return api.get(`/sensors/${sensorId}/history`, {
      params: { startDate, endDate }
    }).catch(error => {
      console.log(`尝试备用端点1失败: ${error.message}`);
      // 如果第一种端点失败，尝试第二种
      return api.get(`/sensors/${sensorId}/data`, {
        params: { from: startDate, to: endDate }
      }).catch(error2 => {
        console.log(`尝试备用端点2失败: ${error2.message}`);
        // 如果第二种端点失败，尝试第三种
        return api.get(`/sensor-readings/${sensorId}`, {
          params: { start: startDate, end: endDate }
        });
      });
    });
  },
  
  addSensor: (sensorData) => {
    return api.post('/sensors', sensorData);
  },
  
  updateSensor: (sensorId, sensorData) => {
    return api.put(`/sensors/${sensorId}`, sensorData);
  },
  
  deleteSensor: (sensorId) => {
    return api.delete(`/sensors/${sensorId}`);
  },
  
  recordReading: (id, readingData) => api.post(`/sensors/${id}/readings`, readingData),
  importHistoricalReadings: (id, readingsData) => api.post(`/sensors/${id}/historical-readings`, readingsData),
  getReadings: (id, params) => api.get(`/sensors/${id}/readings`, { params }),
  getNearbySensors: (params) => api.get('/sensors/nearby', { params }),
  updateStatus: (id, statusData) => api.put(`/sensors/${id}/status`, statusData),
  bindSensorsToField: (sensorIds, fieldId) => api.post('/sensors/bind', { sensorIds, fieldId }),
  unbindSensorsFromField: (sensorIds, fieldId = null) => api.post('/sensors/unbind', { sensorIds, fieldId }),
  searchLanDevices: () => api.get('/sensors/discover'),
  getDeviceInfo: (ip, port = 80) => api.get('/sensors/device-info', { params: { ip, port } }),
  getSimulatorStatus: () => api.get('/sensors/simulator-status'),
  controlSimulator: (action, intervalMinutes) => api.post('/sensors/control-simulator', { action, intervalMinutes }),
  generateMockData: () => api.post('/sensors/generate-mock-data'),
};

// 地理工具函数
export const geoUtils = {
  // 将GeoJSON转换为多边形点
  geoJSONToPolygon(geoJson) {
    try {
      if (!geoJson || !geoJson.coordinates) {
        console.error('无效的GeoJSON数据');
        return [];
      }
      
      // 处理GeoJSON类型
      if (geoJson.type === 'Polygon') {
        // Polygon的coordinates是三维数组，取第一个子数组作为外环
        const coordinates = geoJson.coordinates[0];
        
        // 将坐标转换为{lng, lat}格式
        return coordinates.map(coord => ({
          lng: coord[0],
          lat: coord[1]
        }));
      }
      
      console.error('不支持的GeoJSON类型:', geoJson.type);
      return [];
    } catch (error) {
      console.error('转换GeoJSON时出错:', error);
      return [];
    }
  },
  
  // 将多边形点转换为GeoJSON
  polygonToGeoJSON(polygon) {
    try {
      if (!polygon || !Array.isArray(polygon) || polygon.length < 3) {
        console.error('无效的多边形数据，至少需要3个点');
        return null;
      }
      
      // 检查polygon数组的第一个元素是否包含lng和lat属性
      if (!polygon[0].hasOwnProperty('lng') || !polygon[0].hasOwnProperty('lat')) {
        console.error('多边形点格式错误，需要包含lng和lat属性');
        return null;
      }
      
      // 将多边形点转换为GeoJSON格式
      // GeoJSON中的坐标是[lng, lat]格式，与我们的{lng, lat}相反
      const coordinates = polygon.map(point => [
        parseFloat(point.lng),
        parseFloat(point.lat)
      ]);
      
      // 确保多边形闭合（首尾点相同）
      if (coordinates.length >= 3) {
        const firstPoint = coordinates[0];
        const lastPoint = coordinates[coordinates.length - 1];
        
        // 如果首尾点不同，添加一个与首点相同的点作为尾点，形成闭合多边形
        if (firstPoint[0] !== lastPoint[0] || firstPoint[1] !== lastPoint[1]) {
          coordinates.push([...firstPoint]);
        }
      }
      
      // 返回GeoJSON格式的多边形
      return {
        type: 'Polygon',
        coordinates: [coordinates] // 注意这里要用二维数组包裹，因为GeoJSON的Polygon格式要求
      };
    } catch (error) {
      console.error('转换多边形到GeoJSON时出错:', error);
      return null;
    }
  }
};

export default api; 