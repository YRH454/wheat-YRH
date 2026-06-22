<template>
  <div class="pest-detection-detail">
    <div class="container py-4">
      <div class="page-header">
        <router-link to="/pest-detection" class="back-link">
          <span>← 返回列表</span>
        </router-link>
        <h1 class="page-title">病虫害检测详情</h1>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading-container">
        <p class="loading-text">正在加载数据...</p>
      </div>

      <!-- 错误信息 -->
      <div v-else-if="error" class="error-message">
        <p>{{ error }}</p>
        <button class="btn-retry" @click="loadDetection">重试</button>
      </div>

      <!-- 详情内容 -->
      <div v-else-if="detection" class="detail-content">
        <div class="row">
          <!-- 图片区域 -->
          <div class="col-lg-6 mb-4">
            <div class="detail-card">
              <h2 class="card-title">检测图像</h2>
              
              <!-- 图片标签页 -->
              <div class="image-tabs">
                <div 
                  class="tab-item" 
                  :class="{ active: activeImageTab === 'original' }"
                  @click="activeImageTab = 'original'"
                >
                  <span class="tab-icon"><i class="mdi mdi-image-outline"></i></span> 原始图像
                </div>
                <div 
                  class="tab-item" 
                  :class="{ active: activeImageTab === 'annotated' }"
                  @click="activeImageTab = 'annotated'"
                >
                  <span class="tab-icon"><i class="mdi mdi-magnify"></i></span> 标注图像
                </div>
              </div>
              
              <!-- 图片内容 -->
              <div class="image-container">
                <div v-if="activeImageTab === 'original' && detection.image?.original" class="image-wrapper">
                  <img 
                    :src="detection.image.original" 
                    alt="原始图像" 
                    class="detail-image" 
                    @error="handleImageError('original')" 
                    @load="handleImageLoad('original')"
                  />
                </div>
                <div v-else-if="activeImageTab === 'annotated' && detection.image?.annotated" class="image-wrapper">
                  <img 
                    :src="detection.image.annotated" 
                    alt="标注图像" 
                    class="detail-image" 
                    @error="handleImageError('annotated')" 
                    @load="handleImageLoad('annotated')"
                  />
                </div>
                <div v-else class="no-image">
                  <span class="no-image-icon"><i class="mdi mdi-image-outline"></i></span>
                  <p>没有{{ activeImageTab === 'original' ? '原始' : '标注' }}图像</p>
                </div>
              </div>
            </div>
          </div>

          <!-- 检测信息 -->
          <div class="col-lg-6 mb-4">
            <div class="detail-card">
              <h2 class="card-title">基本信息</h2>
              
              <div class="info-group">
                <div class="info-item">
                  <span class="info-label">检测时间:</span>
                  <span class="info-value">{{ formatDate(detection.detectionDate) }}</span>
                </div>
                
                <div class="info-item">
                  <span class="info-label">地块:</span>
                  <router-link 
                    :to="`/fields/${detection.field?._id}`" 
                    class="field-link"
                  >
                    {{ detection.field?.name || '未知地块' }}
                  </router-link>
                </div>
                
                <div class="info-item">
                  <span class="info-label">严重程度:</span>
                  <span class="badge" :class="getSeverityBadgeClass(detection.severity)">
                    {{ detection.severity }}
                  </span>
                </div>
                
                <div class="info-item">
                  <span class="info-label">状态:</span>
                  <select 
                    v-model="detectionStatus" 
                    class="status-select"
                    @change="updateStatus"
                  >
                    <option value="待处理">待处理</option>
                    <option value="已处理">已处理</option>
                    <option value="监控中">监控中</option>
                  </select>
                </div>
              </div>
            </div>
            
            <!-- 检测结果 -->
            <div class="detail-card mt-4">
              <h2 class="card-title">检测结果</h2>
              
              <div v-if="detection.detectionResults?.success" class="detection-results">
                <div class="info-item">
                  <span class="info-label">处理时间:</span>
                  <span class="info-value">{{ detection.detectionResults.processTime.toFixed(2) }}秒</span>
                </div>
                
                <div class="info-item">
                  <span class="info-label">检测数量:</span>
                  <span class="info-value">{{ detection.detectionResults.detectionCount }}个</span>
                </div>
                
                <!-- 检测结果表格 -->
                <div v-if="detection.detectionResults.detectionCount > 0" class="detection-table-container">
                  <table class="detection-table">
                    <thead>
                      <tr>
                        <th>种类</th>
                        <th>数量</th>
                        <th>占比</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(stat, index) in detection.detectionResults.classStatistics" :key="index">
                        <td>{{ translatePestType(stat.name) }}</td>
                        <td>{{ stat.count }}</td>
                        <td>{{ calculatePercentage(stat.count, detection.detectionResults.detectionCount) }}%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                
                <div v-else class="no-detection-message">
                  未检测到任何病虫害
                </div>
              </div>
              
              <div v-else class="detection-error">
                <p>检测失败</p>
                <small v-if="detection.detectionResults?.error">
                  {{ detection.detectionResults.error }}
                </small>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 处理建议 -->
        <div class="detail-card mt-4">
          <h2 class="card-title">处理建议</h2>
          
          <div class="treatment-form">
            <div v-if="loadingAISuggestion" class="ai-loading-container">
              <div class="ai-loading-animation">
                <span></span><span></span><span></span>
              </div>
              <p class="ai-loading-text">AI正在生成防治建议...</p>
            </div>
            
            <div v-else-if="aiSuggestionError" class="ai-error-message">
              <p>{{ aiSuggestionError }}</p>
              <button @click="getAISuggestion" class="btn-retry-ai">重新生成</button>
            </div>
            
            <div v-else>
              <div class="aigc-container" v-if="treatmentRecommendation">
                <div class="aigc-header">
                  <div class="aigc-header-left">
                    <span class="aigc-icon"><i class="mdi mdi-robot"></i></span>
                    <span class="aigc-title">AI生成的防治建议</span>
                  </div>
                  <div class="aigc-header-right">
                    <button @click="regenerateAISuggestion" class="btn-regenerate" title="重新生成">
                      <i class="fa fa-refresh"></i> 重新生成
                    </button>
                  </div>
                </div>
                <div class="aigc-content" ref="aigcContent">
                  {{ displayedRecommendation }}<span class="typing-cursor" v-if="isTyping">|</span>
                </div>
                <div class="aigc-footer" v-if="!isTyping && displayedRecommendation">
                  <div class="aigc-timestamp">生成于 {{ formatDate(new Date()) }}</div>
                  <div class="aigc-badge">AI生成内容</div>
                </div>
              </div>
              
              <div class="ai-empty-state" v-else>
                <p><i class="fa fa-spinner fa-spin"></i> 正在准备生成防治建议...</p>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 备注 -->
        <div class="detail-card mt-4">
          <h2 class="card-title">备注</h2>
          
          <div class="notes-form">
            <textarea 
              v-model="notes" 
              class="notes-textarea"
              placeholder="输入备注..."
              rows="4"
            ></textarea>
            
            <div class="text-right">
              <button @click="updateNotes" class="btn-save">保存备注</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/utils/api';
import { IMAGE_BASE_URL } from '@/config';
import { translatePestType, getSeverityBadgeClass } from '@/utils/pestTypeUtils';

export default {
  name: 'PestDetectionDetailView',
  
  setup() {
    const route = useRoute();
    const router = useRouter();
    const detection = ref(null);
    const loading = ref(true);
    const error = ref(null);
    const activeImageTab = ref('annotated');
    const detectionStatus = ref('');
    const treatmentRecommendation = ref('');
    const notes = ref('');
    const successMessage = ref('');
    const loadingAISuggestion = ref(false);
    const aiSuggestionError = ref(null);
    const aiSuggestionSuccess = ref(false);
    
    // 打字机效果相关变量
    const displayedRecommendation = ref('');
    const typingSpeed = 30; // 打字速度毫秒/字符
    let typingInterval = null;
    const isTyping = ref(false);
    
    // 用于取消请求的控制器
    let abortController = new AbortController();
    
    // 图片URL处理函数
    const getFullImageUrl = (imageUrl) => {
      if (!imageUrl) return '';
      
      // 如果已经是完整URL，则直接返回
      if (imageUrl.startsWith('http')) {
        return imageUrl;
      }
      
      // 如果是相对路径，添加IMAGE_BASE_URL前缀
      if (imageUrl.startsWith('/')) {
        return `${IMAGE_BASE_URL}${imageUrl}`;
      }
      
      // 其他情况，直接拼接
      return `${IMAGE_BASE_URL}/${imageUrl}`;
    };
    
    // 加载检测记录
    const loadDetection = async () => {
      // 取消之前的请求
      abortController.abort();
      abortController = new AbortController();
      
      loading.value = true;
      error.value = null;
      
      try {
        const response = await api.get(`/api/pest-detection/${route.params.id}`, null, {
          signal: abortController.signal
        });
        
        if (response && response.data && response.data.data) {
          detection.value = response.data.data;
          
          // 处理图像URL
          if (detection.value.image) {
            if (detection.value.image.original) {
              detection.value.image.original = getFullImageUrl(detection.value.image.original);
            }
            if (detection.value.image.annotated) {
              detection.value.image.annotated = getFullImageUrl(detection.value.image.annotated);
            }
          }
          
          console.log('检测记录图片:', detection.value.image);
          
          // 初始化表单值
          detectionStatus.value = detection.value.status;
          treatmentRecommendation.value = detection.value.treatmentRecommendation || '';
          notes.value = detection.value.notes || '';
          
          // 默认显示标注图像（如果有）
          if (detection.value.image && !detection.value.image.annotated && detection.value.image.original) {
            activeImageTab.value = 'original';
          }
        } else {
          throw new Error('返回数据格式不正确');
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('加载检测记录失败:', err);
          error.value = '无法加载检测记录，请重试';
        }
      } finally {
        if (!abortController.signal.aborted) {
          loading.value = false;
        }
      }
    };
    
    // 更新状态
    const updateStatus = async () => {
      if (!detection.value || !detection.value._id) return;
      
      try {
        await api.put(`/api/pest-detection/${detection.value._id}`, {
          status: detectionStatus.value
        });
        
        successMessage.value = '状态更新成功';
        setTimeout(() => {
          if (successMessage.value === '状态更新成功') {
            successMessage.value = '';
          }
        }, 3000);
      } catch (err) {
        console.error('更新状态失败:', err);
        error.value = '更新状态失败，请重试';
      }
    };
    
    // 更新备注
    const updateNotes = async () => {
      if (!detection.value || !detection.value._id) return;
      
      try {
        await api.put(`/api/pest-detection/${detection.value._id}`, {
          notes: notes.value
        });
        
        successMessage.value = '备注已保存';
        setTimeout(() => {
          if (successMessage.value === '备注已保存') {
            successMessage.value = '';
          }
        }, 3000);
      } catch (err) {
        console.error('更新备注失败:', err);
        error.value = '更新备注失败，请重试';
      }
    };
    
    // 格式化日期
    const formatDate = (dateString) => {
      if (!dateString) return '';
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('zh-CN', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).format(date);
    };
    
    // 计算百分比
    const calculatePercentage = (count, total) => {
      if (!total) return 0;
      return ((count / total) * 100).toFixed(1);
    };
    
    // 图片加载处理函数
    const imageLoadStatus = ref({
      original: 'pending', // pending, loading, success, error
      annotated: 'pending'
    });
    
    // 处理图片加载错误
    const handleImageError = (type) => {
      console.error(`加载${type === 'original' ? '原始' : '标注'}图像失败`);
      imageLoadStatus.value[type] = 'error';
      
      // 如果标注图像加载失败，自动切换到原始图像
      if (type === 'annotated' && imageLoadStatus.value.original !== 'error') {
        activeImageTab.value = 'original';
      }
      
      // 如果原始图像加载失败，显示错误信息
      if (type === 'original' && activeImageTab.value === 'original') {
        error.value = '图像加载失败，请刷新页面重试';
      }
    };
    
    // 处理图片加载成功
    const handleImageLoad = (type) => {
      console.log(`${type === 'original' ? '原始' : '标注'}图像加载成功`);
      imageLoadStatus.value[type] = 'success';
    };
    
    // 获取AI建议
    const getAISuggestion = async () => {
      if (!detection.value || !detection.value._id) return;
      
      loadingAISuggestion.value = true;
      aiSuggestionError.value = null;
      aiSuggestionSuccess.value = false;
      
      try {
        const response = await api.post({}, `/api/pest-detection/${detection.value._id}/ai-suggestion`);
        
        if (response && response.data && response.data.data) {
          // 获取当前时间
          const now = new Date();
          const timeString = formatDate(now);
          
          // 更新表单的处理建议文本，添加生成时间
          treatmentRecommendation.value = response.data.data.suggestion;
          
          // AI建议已经由后端自动保存，不需要再次调用保存API
          aiSuggestionSuccess.value = true;
          
          // 更新本地数据
          detection.value.treatmentRecommendation = response.data.data.suggestion;
          
          // 启动打字机效果
          startTypingEffect();
          
          // 自动隐藏成功消息
          setTimeout(() => {
            aiSuggestionSuccess.value = false;
          }, 3000);
        } else {
          throw new Error('返回数据格式不正确');
        }
      } catch (err) {
        console.error('获取AI建议失败:', err);
        aiSuggestionError.value = err.response?.data?.message || '获取AI建议失败，请重试';
      } finally {
        loadingAISuggestion.value = false;
      }
    };
    
    // 打字机效果
    const startTypingEffect = () => {
      // 清除之前的效果
      if (typingInterval) {
        clearInterval(typingInterval);
      }
      
      // 重置显示文本
      displayedRecommendation.value = '';
      isTyping.value = true;
      
      // 获取完整文本
      const fullText = treatmentRecommendation.value || '';
      let charIndex = 0;
      
      // 开始打字效果
      typingInterval = setInterval(() => {
        if (charIndex < fullText.length) {
          displayedRecommendation.value += fullText.charAt(charIndex);
          charIndex++;
        } else {
          clearInterval(typingInterval);
          isTyping.value = false;
        }
      }, typingSpeed);
    };
    
    // 重新生成AI建议
    const regenerateAISuggestion = () => {
      getAISuggestion();
    };
    
    // 在组件挂载时加载数据
    onMounted(() => {
      loadDetection().then(() => {
        // 数据加载成功后，如果没有现有的建议，则自动生成
        if (detection.value && !detection.value.treatmentRecommendation) {
          getAISuggestion();
        } else if (detection.value && detection.value.treatmentRecommendation) {
          // 如果已有建议，则启动打字机效果
          treatmentRecommendation.value = detection.value.treatmentRecommendation;
          startTypingEffect();
        }
      });
    });
    
    // 在组件卸载前清理
    onUnmounted(() => {
      abortController.abort();
      
      // 清除打字机效果
      if (typingInterval) {
        clearInterval(typingInterval);
      }
    });
    
    return {
      detection,
      loading,
      error,
      activeImageTab,
      detectionStatus,
      treatmentRecommendation,
      notes,
      successMessage,
      loadingAISuggestion,
      aiSuggestionError,
      aiSuggestionSuccess,
      loadDetection,
      updateStatus,
      updateNotes,
      formatDate,
      calculatePercentage,
      getSeverityBadgeClass,
      getFullImageUrl,
      handleImageError,
      handleImageLoad,
      imageLoadStatus,
      translatePestType,
      getAISuggestion,
      displayedRecommendation,
      typingSpeed,
      typingInterval,
      regenerateAISuggestion,
      isTyping
    };
  }
};
</script>

<style scoped>
.pest-detection-detail {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

.page-header {
  display: flex;
  align-items: center;
  margin-bottom: 24px;
}

.back-link {
  display: inline-flex;
  align-items: center;
  color: #666;
  text-decoration: none;
  margin-right: 16px;
  transition: color 0.3s;
}

.back-link:hover {
  color: #b8860b;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #b8860b;
  margin: 0;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;
}

.loading-text {
  color: #666;
}

.error-message {
  background-color: #fff1f0;
  border: 1px solid #ffccc7;
  border-radius: 4px;
  padding: 16px;
  color: #f5222d;
  margin-bottom: 16px;
}

.btn-retry {
  background-color: #b8860b;
  color: white;
  border: none;
  padding: 6px 16px;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 10px;
}

.btn-retry:hover {
  background-color: #a67908;
}

.detail-card {
  background-color: white;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-top: 0;
  margin-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 10px;
}

.image-tabs {
  display: flex;
  border-bottom: 1px solid #d9d9d9;
  margin-bottom: 16px;
}

.tab-item {
  padding: 10px 16px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.3s;
  font-size: 14px;
  color: #666;
}

.tab-item:hover {
  color: #b8860b;
}

.tab-item.active {
  color: #b8860b;
  border-bottom-color: #b8860b;
}

.tab-icon {
  margin-right: 4px;
}

.image-container {
  height: 300px;
}

.image-wrapper {
  width: 100%;
  height: 100%;
}

.detail-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.no-image {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  color: #8c8c8c;
}

.no-image-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.info-group {
  margin-bottom: 16px;
}

.info-item {
  margin-bottom: 8px;
  display: flex;
  align-items: center;
}

.info-label {
  font-weight: 500;
  width: 80px;
  color: #666;
}

.info-value {
  flex: 1;
}

.field-link {
  color: #1890ff;
  text-decoration: none;
}

.field-link:hover {
  text-decoration: underline;
}

.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
}

.badge.success {
  background-color: #f6ffed;
  border: 1px solid #b7eb8f;
  color: #52c41a;
}

.badge.info {
  background-color: #e6f7ff;
  border: 1px solid #91d5ff;
  color: #1890ff;
}

.badge.warning {
  background-color: #fffbe6;
  border: 1px solid #ffe58f;
  color: #faad14;
}

.badge.danger {
  background-color: #fff1f0;
  border: 1px solid #ffccc7;
  color: #f5222d;
}

.badge.dark {
  background-color: #f5f5f5;
  border: 1px solid #d9d9d9;
  color: #333;
}

.badge.secondary {
  background-color: #f5f5f5;
  border: 1px solid #d9d9d9;
  color: #666;
}

.status-select {
  padding: 4px 8px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background-color: white;
}

.detection-results {
  margin-top: 10px;
}

.detection-table-container {
  margin: 15px 0;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.detection-table {
  width: 100%;
  border-collapse: collapse;
}

.detection-table th,
.detection-table td {
  padding: 8px 12px;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
}

.detection-table th {
  background-color: #fafafa;
  font-weight: 600;
  color: #333;
}

.detection-table tr:last-child td {
  border-bottom: none;
}

.no-detection-message {
  padding: 15px;
  background-color: #f6ffed;
  border: 1px solid #b7eb8f;
  color: #52c41a;
  border-radius: 4px;
  text-align: center;
}

.detection-error {
  padding: 15px;
  background-color: #fff1f0;
  border: 1px solid #ffccc7;
  color: #f5222d;
  border-radius: 4px;
}

.treatment-form,
.notes-form {
  margin-top: 10px;
}

.treatment-textarea,
.notes-textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  resize: vertical;
}

.treatment-textarea:focus,
.notes-textarea:focus {
  outline: none;
  border-color: #b8860b;
}

.text-right {
  text-align: right;
  margin-top: 10px;
}

.btn-save {
  background-color: #b8860b;
  color: white;
  border: none;
  padding: 6px 16px;
  border-radius: 4px;
  cursor: pointer;
}

.btn-save:hover {
  background-color: #a67908;
}

.ai-suggestion-controls {
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.btn-ai-suggestion {
  background-color: #1890ff;
  color: white;
  border: none;
  padding: 6px 16px;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  transition: all 0.3s;
}

.btn-ai-suggestion:hover {
  background-color: #40a9ff;
}

.btn-ai-suggestion:disabled {
  background-color: #d9d9d9;
  cursor: not-allowed;
}

.success-message {
  color: #52c41a;
  margin-left: 10px;
  display: inline-flex;
  align-items: center;
}

.success-message::before {
  content: "✓";
  margin-right: 4px;
}

.error-message {
  color: #f5222d;
  margin-left: 10px;
  display: inline-flex;
  align-items: center;
}

.error-message::before {
  content: "✗";
  margin-right: 4px;
}

.treatment-textarea {
  transition: border-color 0.3s;
}

.treatment-textarea:focus {
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.ai-suggestion-note {
  margin-bottom: 10px;
  padding: 10px;
  background-color: #f5f5f5;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  color: #666;
}

.ai-loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 10px;
}

.ai-loading-animation {
  width: 40px;
  height: 40px;
  margin-bottom: 10px;
  position: relative;
}

.ai-loading-animation span {
  position: absolute;
  width: 100%;
  height: 100%;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #1890ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.ai-loading-text {
  color: #666;
}

.ai-error-message {
  background-color: #fff1f0;
  border: 1px solid #ffccc7;
  border-radius: 4px;
  padding: 16px;
  color: #f5222d;
  margin-bottom: 16px;
}

.btn-retry-ai {
  background-color: #b8860b;
  color: white;
  border: none;
  padding: 6px 16px;
  border-radius: 4px;
  cursor: pointer;
}

.btn-retry-ai:hover {
  background-color: #a67908;
}

.aigc-container {
  background-color: white;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  margin-bottom: 10px;
}

.aigc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 15px;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 10px;
}

.aigc-header-left {
  display: flex;
  align-items: center;
}

.aigc-header-right {
  display: flex;
  align-items: center;
}

.aigc-icon {
  font-size: 24px;
  margin-right: 8px;
}

.aigc-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.btn-regenerate {
  background-color: #f5f5f5;
  color: #666;
  border: 1px solid #d9d9d9;
  padding: 4px 10px;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  font-size: 14px;
  transition: all 0.3s;
}

.btn-regenerate:hover {
  background-color: #e6f7ff;
  border-color: #1890ff;
  color: #1890ff;
}

.btn-regenerate i {
  margin-right: 5px;
}

.aigc-content {
  font-size: 14px;
  line-height: 1.6;
  color: #333;
  padding: 10px;
  background-color: #fafafa;
  border-radius: 4px;
  white-space: pre-line;
}

.ai-empty-state {
  padding: 15px;
  background-color: #f5f5f5;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
}

.typing-cursor {
  animation: blink 0.7s step-end infinite;
}

@keyframes blink {
  from, to {
    color: transparent;
  }
  50% {
    color: black;
  }
}

.aigc-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 15px;
  padding-top: 10px;
  border-top: 1px solid #f0f0f0;
  font-size: 12px;
  color: #aaa;
}

.aigc-timestamp {
  font-style: italic;
}

.aigc-badge {
  background-color: #e6f7ff;
  color: #1890ff;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
}
</style>