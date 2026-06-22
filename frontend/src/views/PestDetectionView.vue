<template>
  <div class="pest-detection">
    <div class="container py-4">
      <h1 class="page-title mb-4">病虫害检测 <span class="page-subtitle">Pest Detection</span></h1>
      
      <div class="upload-section mb-4">
        <h2 class="section-title">上传图片检测</h2>
        
        <!-- 选择地块 -->
        <div class="mb-3">
          <label class="field-label">选择地块</label>
          <select 
            class="form-select" 
            v-model="selectedFieldId"
            @change="handleFieldChange"
            :disabled="isLoading"
          >
            <option value="" disabled>请选择地块</option>
            <option v-for="field in fields" :key="field._id" :value="field._id">
              {{ field.name }}
            </option>
          </select>
        </div>
        
        <!-- 图片上传区域 -->
        <div class="mb-3">
          <label class="field-label">上传图片</label>
          <div 
            class="upload-area"
            :class="{ 'is-dragging': isDragging, 'has-image': imagePreviewUrl }"
            @dragover="handleDragOver"
            @dragleave="handleDragLeave"
            @drop="handleDrop"
            @click="openFileDialog"
          >
            <input 
              type="file" 
              ref="fileInput" 
              @change="handleFileChange" 
              accept="image/*" 
              class="file-input" 
              :disabled="isLoading"
            />
            
            <div v-if="!imagePreviewUrl" class="upload-placeholder">
              <p>点击或拖放图片到此处</p>
              <small>支持jpg、png、jpeg等格式，大小不超过5MB</small>
            </div>
            
            <div v-else class="image-preview-container">
              <img :src="imagePreviewUrl" alt="图片预览" class="image-preview" />
              <button 
                @click.stop="clearFileSelection" 
                class="btn-remove"
                :disabled="isLoading"
              >
                <span>×</span>
              </button>
            </div>
          </div>
        </div>
        
        <!-- 错误信息 -->
        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>
        
        <!-- 提交按钮 -->
        <div class="text-center">
          <button 
            @click="submitDetection" 
            class="btn-detect"
            :disabled="isLoading || !selectedFieldId || !imageFile"
          >
            {{ isLoading ? '正在检测...' : '开始检测' }}
          </button>
        </div>
      </div>
      
      <!-- 历史记录 -->
      <div class="history-section">
        <h2 class="section-title">检测历史</h2>
        
        <!-- 过滤器 -->
        <div class="filter-container mb-3">
          <select class="form-select" v-model="historyFilterField">
            <option value="">全部地块</option>
            <option v-for="field in fields" :key="field._id" :value="field._id">
              {{ field.name }}
            </option>
          </select>
        </div>
        
        <!-- 加载中提示 -->
        <div v-if="isHistoryLoading" class="text-center py-4">
          <p>加载历史记录中...</p>
        </div>
        
        <!-- 没有记录提示 -->
        <div v-else-if="pestDetections.length === 0" class="text-center py-4">
          <p>暂无检测记录</p>
        </div>
        
        <!-- 记录列表 -->
        <div v-else class="detection-list">
          <div 
            v-for="detection in filteredDetections" 
            :key="detection._id" 
            class="detection-item"
            @click="viewDetectionDetail(detection._id)"
          >
            <div class="detection-content">
              <div class="detection-main">
                <div class="detection-badges">
                  <span class="badge" :class="getSeverityBadgeClass(detection.severity)">
                    {{ detection.severity }}
                  </span>
                  <span class="badge" :class="getStatusBadgeClass(detection.status)">
                    {{ detection.status }}
                  </span>
                </div>
                
                <div class="detection-info">
                  <span class="detection-date">{{ formatDate(detection.detectionDate) }}</span>
                  <span class="detection-field">{{ detection.field?.name || '未知地块' }}</span>
                </div>
                
                <div v-if="detection.detectionResults?.success" class="detection-results">
                  <small v-if="detection.detectionResults.detectionCount > 0">
                    检测到 {{ detection.detectionResults.detectionCount }} 个病虫害
                    <span v-if="detection.detectionResults.classStatistics && detection.detectionResults.classStatistics.length > 0" class="pest-type">
                      主要种类: {{ translatePestType(detection.detectionResults.classStatistics[0].name) }}
                    </span>
                  </small>
                  <small v-else class="no-pests">
                    未检测到病虫害
                  </small>
                </div>
              </div>
              
              <div class="detection-thumbnail">
                <img 
                  v-if="detection.image?.annotated" 
                  :src="detection.image.annotated" 
                  alt="检测结果" 
                  class="thumbnail-img"
                />
                <img 
                  v-else-if="detection.image?.original" 
                  :src="detection.image.original" 
                  alt="原始图片" 
                  class="thumbnail-img"
                />
                <div v-else class="no-image">
                  无图片
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pest-detection {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #b8860b;
  margin-bottom: 20px;
}

.page-subtitle {
  font-size: 16px;
  font-weight: 400;
  color: #8c8c8c;
  margin-left: 8px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 16px;
}

.field-label {
  display: block;
  font-size: 14px;
  margin-bottom: 8px;
  color: #333;
}

.form-select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background-color: white;
  font-size: 14px;
}

.upload-area {
  border: 2px dashed #d9d9d9;
  border-radius: 4px;
  padding: 30px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  background-color: #fafafa;
}

.upload-area:hover {
  border-color: #b8860b;
  background-color: #fffbe6;
}

.upload-area.is-dragging {
  border-color: #b8860b;
  background-color: #fffbe6;
}

.upload-area.has-image {
  padding: 0;
  border-style: solid;
}

.upload-placeholder p {
  margin-bottom: 8px;
  color: #666;
}

.upload-placeholder small {
  color: #999;
  font-size: 12px;
}

.file-input {
  display: none;
}

.image-preview-container {
  position: relative;
  width: 100%;
  height: 200px;
}

.image-preview {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.btn-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  color: white;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.btn-remove:hover {
  background: rgba(0, 0, 0, 0.7);
}

.error-message {
  color: #f5222d;
  padding: 8px 12px;
  background-color: #fff1f0;
  border: 1px solid #ffccc7;
  border-radius: 4px;
  margin-bottom: 16px;
}

.btn-detect {
  background-color: #b8860b;
  color: white;
  border: none;
  padding: 8px 20px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-detect:hover {
  background-color: #a67908;
}

.btn-detect:disabled {
  background-color: #d9d9d9;
  cursor: not-allowed;
}

.history-section {
  margin-top: 30px;
}

.filter-container {
  max-width: 200px;
}

.detection-list {
  border: 1px solid #d9d9d9;
  border-radius: 4px;
}

.detection-item {
  padding: 16px;
  border-bottom: 1px solid #d9d9d9;
  transition: background-color 0.3s;
  cursor: pointer;
}

.detection-item:last-child {
  border-bottom: none;
}

.detection-item:hover {
  background-color: #fffbe6;
}

.detection-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.detection-main {
  flex: 1;
}

.detection-badges {
  margin-bottom: 8px;
}

.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  margin-right: 8px;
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

.badge.primary {
  background-color: #fff7e6;
  border: 1px solid #ffd591;
  color: #b8860b;
}

.detection-info {
  display: flex;
  margin-bottom: 8px;
  font-size: 12px;
  color: #8c8c8c;
}

.detection-date {
  margin-right: 16px;
}

.detection-results {
  font-size: 12px;
  color: #666;
}

.pest-type {
  margin-left: 8px;
  color: #b8860b;
  font-weight: 500;
}

.no-pests {
  color: #52c41a;
}

.detection-thumbnail {
  width: 60px;
  height: 60px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  overflow: hidden;
  flex-shrink: 0;
  margin-left: 16px;
}

.thumbnail-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-image {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  color: #8c8c8c;
  font-size: 12px;
}
</style>

<script>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/utils/api';
import { translatePestType, getSeverityBadgeClass, getStatusBadgeClass } from '@/utils/pestTypeUtils';

export default {
  name: 'PestDetectionView',
  
  setup() {
    const router = useRouter();
    
    // 状态变量
    const fields = ref([]);
    const selectedFieldId = ref('');
    const imageFile = ref(null);
    const imagePreviewUrl = ref('');
    const isLoading = ref(false);
    const errorMessage = ref('');
    const isDragging = ref(false);
    const fileInput = ref(null);
    const pestDetections = ref([]);
    const isHistoryLoading = ref(false);
    const historyFilterField = ref('');
    
    // 计算属性
    const selectedField = computed(() => {
      if (!selectedFieldId.value) return null;
      return fields.value.find(f => f._id === selectedFieldId.value);
    });
    
    const filteredDetections = computed(() => {
      if (!historyFilterField.value) return pestDetections.value;
      return pestDetections.value.filter(d => d.field === historyFilterField.value);
    });
    
    // 方法
    const loadFields = async () => {
      try {
        const response = await api.get('/api/fields');
        fields.value = response.data.data;
        
        // 如果有地块参数，自动选择
        const urlParams = new URLSearchParams(window.location.search);
        const fieldParam = urlParams.get('field');
        if (fieldParam && fields.value.some(f => f._id === fieldParam)) {
          selectedFieldId.value = fieldParam;
        }
      } catch (error) {
        console.error('加载地块失败:', error);
        errorMessage.value = '无法加载地块信息，请刷新页面重试';
      }
    };
    
    const loadPestDetections = async () => {
      isHistoryLoading.value = true;
      try {
        // 如果有选定的地块过滤
        let url = '/api/pest-detection';
        if (historyFilterField.value) {
          url = `/api/pest-detection/field/${historyFilterField.value}`;
        }
        
        const response = await api.get(url);
        pestDetections.value = response.data.data || [];
      } catch (error) {
        console.error('加载检测记录失败:', error);
      } finally {
        isHistoryLoading.value = false;
      }
    };
    
    const handleFieldChange = () => {
      if (selectedFieldId.value) {
        historyFilterField.value = selectedFieldId.value;
      }
    };
    
    const handleFileChange = (event) => {
      const file = event.target.files[0];
      handleFile(file);
    };
    
    const handleFile = (file) => {
      if (!file) return;
      
      // 验证文件类型
      if (!file.type.startsWith('image/')) {
        errorMessage.value = '请上传图片文件';
        return;
      }
      
      // 验证文件大小（限制为5MB）
      if (file.size > 5 * 1024 * 1024) {
        errorMessage.value = '图片大小不能超过5MB';
        return;
      }
      
      imageFile.value = file;
      errorMessage.value = '';
      
      // 创建图片预览
      const reader = new FileReader();
      reader.onload = (e) => {
        imagePreviewUrl.value = e.target.result;
      };
      reader.readAsDataURL(file);
    };
    
    const clearFileSelection = () => {
      imageFile.value = null;
      imagePreviewUrl.value = '';
      if (fileInput.value) {
        fileInput.value.value = '';
      }
    };
    
    const handleDragOver = (e) => {
      e.preventDefault();
      isDragging.value = true;
    };
    
    const handleDragLeave = () => {
      isDragging.value = false;
    };
    
    const handleDrop = (e) => {
      e.preventDefault();
      isDragging.value = false;
      
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    };
    
    const openFileDialog = () => {
      fileInput.value.click();
    };
    
    const submitDetection = async () => {
      if (!selectedField.value || !imageFile.value) {
        errorMessage.value = '请选择地块并上传图片';
        return;
      }
      
      isLoading.value = true;
      errorMessage.value = '';
      
      try {
        const formData = new FormData();
        formData.append('image', imageFile.value);
        formData.append('fieldId', selectedFieldId.value);
        
        const response = await api.upload('/api/pest-detection/upload', formData);
        
        // 检测成功，跳转到详情页面
        if (response.data.success) {
          await loadPestDetections(); // 刷新历史记录
          router.push({ name: 'PestDetectionDetail', params: { id: response.data.data._id } });
        }
      } catch (error) {
        console.error('病虫害检测失败:', error);
        errorMessage.value = error.response?.data?.message || '检测失败，请重试';
      } finally {
        isLoading.value = false;
      }
    };
    
    const formatDate = (dateString) => {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('zh-CN', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    };
    
    const viewDetectionDetail = (id) => {
      router.push({ name: 'PestDetectionDetail', params: { id } });
    };
    
    // 生命周期钩子
    onMounted(() => {
      loadFields();
      loadPestDetections().then(() => {
        // 调试：检查数据结构
        if (pestDetections.value.length > 0) {
          console.log('检测记录示例:', pestDetections.value[0]);
        }
      });
    });
    
    // 监听字段变化
    watch(historyFilterField, () => {
      loadPestDetections();
    });
    
    return {
      fields,
      selectedFieldId,
      selectedField,
      imageFile,
      imagePreviewUrl,
      isLoading,
      errorMessage,
      isDragging,
      fileInput,
      pestDetections,
      filteredDetections,
      isHistoryLoading,
      historyFilterField,
      handleFieldChange,
      handleFileChange,
      clearFileSelection,
      handleDragOver,
      handleDragLeave,
      handleDrop,
      openFileDialog,
      submitDetection,
      loadPestDetections,
      formatDate,
      getSeverityBadgeClass,
      getStatusBadgeClass,
      viewDetectionDetail,
      translatePestType
    };
  }
};
</script> 