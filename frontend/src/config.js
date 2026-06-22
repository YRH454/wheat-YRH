/**
 * 全局配置文件
 */

// API基础URL
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// 其他全局配置
export const APP_NAME = '小麦种植管理系统';
export const DEFAULT_PAGINATION_LIMIT = 10;
export const IMAGE_BASE_URL = `${API_URL}/uploads`;

// 上传文件大小限制 (10MB)
export const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; 