import axios from 'axios';
import { API_URL } from '../config';

// 创建axios实例
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000, // 超时设置，30秒
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// 请求拦截器 - 添加认证令牌
apiClient.interceptors.request.use(
  config => {
    // 从本地存储获取令牌
    const token = localStorage.getItem('token');
    
    // 如果令牌存在，添加到请求头
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理常见错误
apiClient.interceptors.response.use(
  response => {
    return response;
  },
  error => {
    // 如果是401错误，可能是令牌已过期，清除本地存储并重定向到登录页
    if (error.response && error.response.status === 401) {
      console.log('认证失败，请重新登录');
      // 如果在生产环境，可以考虑自动重定向到登录页
      // if (import.meta.env.PROD) {
      //   localStorage.removeItem('token');
      //   window.location.href = '/';
      // }
    }
    
    return Promise.reject(error);
  }
);

// 封装常用请求方法
export const api = {
  get: (url, params, config = {}) => apiClient.get(url, { params, ...config }),
  post: (data, url, config = {}) => apiClient.post(url, data, config),
  put: (url, data, config = {}) => apiClient.put(url, data, config),
  delete: (url, config = {}) => apiClient.delete(url, config),
  
  // 文件上传专用方法
  upload: async (url, formData, config = {}) => {
    console.log(`准备上传到 ${url}，数据类型:`, formData instanceof FormData ? 'FormData' : typeof formData);
    
    // 检查FormData内容
    if (formData instanceof FormData) {
      for (let [key, value] of formData.entries()) {
        if (value instanceof File) {
          console.log(`字段 ${key}: 文件名 ${value.name}, 类型 ${value.type}, 大小 ${value.size}字节`);
        } else {
          console.log(`字段 ${key}: ${value}`);
        }
      }
    }
    
    const uploadConfig = {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      ...config
    };
    
    try {
      console.log("开始上传...");
      const response = await apiClient.post(url, formData, uploadConfig);
      console.log("上传成功，响应状态:", response.status);
      return response;
    } catch (error) {
      console.error('上传失败:', error.message);
      console.error('错误详情:', error.response?.data || '无详细信息');
      console.error('请求配置:', JSON.stringify({
        url: error.config?.url,
        method: error.config?.method,
        headers: error.config?.headers
      }));
      throw error;
    }
  }
};

export default apiClient; 