import axios from 'axios';

const API_URL = '/api/conversations';

// 获取所有对话历史
export const getConversations = async () => {
  try {
    const response = await axios.get(API_URL);
    return response;
  } catch (error) {
    console.error('获取对话历史失败:', error);
    throw error;
  }
};

// 获取收藏的对话
export const getFavoriteConversations = async () => {
  try {
    const response = await axios.get(`${API_URL}/favorites`);
    return response;
  } catch (error) {
    console.error('获取收藏对话失败:', error);
    throw error;
  }
};

// 获取单个对话详情
export const getConversationById = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/${id}`);
    return response;
  } catch (error) {
    console.error(`获取对话 ${id} 详情失败:`, error);
    throw error;
  }
};

// 创建新对话
export const createConversation = async (data) => {
  try {
    const response = await axios.post(API_URL, data);
    return response;
  } catch (error) {
    console.error('创建对话失败:', error);
    throw error;
  }
};

// 向对话添加消息
export const addMessageToConversation = async (id, message) => {
  try {
    const response = await axios.post(`${API_URL}/${id}/messages`, message);
    return response;
  } catch (error) {
    console.error(`向对话 ${id} 添加消息失败:`, error);
    throw error;
  }
};

// 更新对话标题
export const updateConversationTitle = async (id, title) => {
  try {
    const response = await axios.put(`${API_URL}/${id}/title`, { title });
    return response;
  } catch (error) {
    console.error(`更新对话 ${id} 标题失败:`, error);
    throw error;
  }
};

// 切换收藏状态
export const toggleFavorite = async (id) => {
  try {
    const response = await axios.put(`${API_URL}/${id}/favorite`);
    return response;
  } catch (error) {
    console.error(`切换对话 ${id} 收藏状态失败:`, error);
    throw error;
  }
};

// 删除对话
export const deleteConversation = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response;
  } catch (error) {
    console.error(`删除对话 ${id} 失败:`, error);
    throw error;
  }
};

// 导出服务
export const conversationService = {
  getConversations,
  getFavoriteConversations,
  getConversationById,
  createConversation,
  addMessageToConversation,
  updateConversationTitle,
  toggleFavorite,
  deleteConversation
}; 