import axios from 'axios';

const QA_API_URL = 'http://localhost:8000/api';

// 创建axios实例
const qaApi = axios.create({
  baseURL: QA_API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 问答服务API
export const qaService = {
  // 发送问题获取回答
  askQuestion: (question, useLLM = false, fieldContext = null, sensorContexts = null) => {
    return qaApi.post('/qa', {
      question,
      use_llm: useLLM,
      field_context: fieldContext,
      sensor_contexts: sensorContexts
    });
  },
  
  // 获取系统健康状态
  getHealthStatus: () => {
    return qaApi.get('/health');
  }
};