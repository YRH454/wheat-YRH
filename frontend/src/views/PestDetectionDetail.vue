<script>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/utils/api';
import { API_URL } from '@/config';

export default {
  name: 'PestDetectionDetail',
  
  setup() {
    const route = useRoute();
    const router = useRouter();
    
    const detection = ref(null);
    const field = ref(null);
    const isLoading = ref(true);
    const errorMessage = ref('');
    const showFullImage = ref(false);
    const activeImage = ref('original'); // 'original' or 'annotated'
    const treatmentText = ref('');
    
    // 加载检测结果详情
    const loadDetection = async () => {
      isLoading.value = true;
      
      try {
        const response = await api.get(`/api/pest-detection/${route.params.id}`);
        detection.value = response.data.data;
        
        // 设置处理建议文本
        if (detection.value.treatmentRecommendation) {
          treatmentText.value = detection.value.treatmentRecommendation;
        }
        
        // 加载相关地块信息
        if (detection.value.field) {
          const fieldResponse = await api.get(`/api/fields/${detection.value.field}`);
          field.value = fieldResponse.data.data;
        }
      } catch (error) {
        console.error('加载检测详情失败:', error);
        errorMessage.value = '无法加载检测详情，请稍后重试';
      } finally {
        isLoading.value = false;
      }
    };
    
    // 修改检测状态
    const updateStatus = async (newStatus) => {
      try {
        await api.put(`/api/pest-detection/${detection.value._id}`, {
          status: newStatus
        });
        detection.value.status = newStatus;
      } catch (error) {
        console.error('更新状态失败:', error);
        errorMessage.value = '更新状态失败，请重试';
      }
    };
    
    // 添加处理措施
    const addTreatment = async (treatment) => {
      try {
        await api.put(`/api/pest-detection/${detection.value._id}`, {
          treatmentRecommendation: treatment
        });
        detection.value.treatmentRecommendation = treatment;
        treatmentText.value = treatment; // 更新文本框
      } catch (error) {
        console.error('更新处理措施失败:', error);
        errorMessage.value = '更新处理措施失败，请重试';
      }
    };
    
    // 切换全屏图片
    const toggleFullImage = (type) => {
      activeImage.value = type;
      showFullImage.value = !showFullImage.value;
    };
    
    // 返回上一页
    const goBack = () => {
      router.push({ name: 'PestDetection' });
    };
    
    onMounted(() => {
      loadDetection();
    });
    
    return {
      detection,
      field,
      isLoading,
      errorMessage,
      showFullImage,
      activeImage,
      treatmentText,
      updateStatus,
      addTreatment,
      toggleFullImage,
      goBack
    };
  }
};
</script>

<template>
  <div class="pest-detection-detail">
    <div class="container py-4">
      <div class="page-header d-flex justify-content-between align-items-center mb-4">
        <h1 class="page-title mb-0">病虫害检测详情</h1>
        <button @click="goBack" class="btn btn-outline-secondary btn-back">
          <i class="bi bi-arrow-left me-1"></i> 返回列表
        </button>
      </div>
      
      <div v-if="isLoading" class="loading-container text-center py-5">
        <div class="spinner-border" role="status">
          <span class="visually-hidden">加载中...</span>
        </div>
        <p class="mt-3 text-muted">加载检测结果中，请稍候...</p>
      </div>
      
      <div v-else-if="errorMessage" class="alert alert-danger">
        {{ errorMessage }}
      </div>
      
      <div v-else-if="detection" class="row">
        <!-- 左侧：图片区域 -->
        <div class="col-lg-6 mb-4">
          <div class="card shadow-sm h-100">
            <div class="card-header bg-light">
              <ul class="nav nav-tabs card-header-tabs">
                <li class="nav-item">
                  <a class="nav-link" :class="{ active: activeImage === 'original' }" 
                     @click.prevent="activeImage = 'original'" href="#">
                    <i class="bi bi-image me-1"></i> 原始图片
                  </a>
                </li>
                <li class="nav-item">
                  <a class="nav-link" :class="{ active: activeImage === 'annotated' }" 
                     @click.prevent="activeImage = 'annotated'" href="#">
                    <i class="bi bi-tag me-1"></i> 标注图片
                  </a>
                </li>
              </ul>
            </div>
            <div class="card-body d-flex align-items-center justify-content-center">
              <div v-if="activeImage === 'original'" class="text-center image-container">
                <img 
                  v-if="detection.image?.original" 
                  :src="detection.image.original"
                  class="img-fluid detection-image"
                  alt="原始图片"
                  @click="toggleFullImage('original')"
                />
                <div v-else class="no-image">
                  <i class="bi bi-image-fill"></i>
                  <p>无原始图片</p>
                </div>
              </div>
              <div v-else class="text-center image-container">
                <img 
                  v-if="detection.image?.annotated" 
                  :src="detection.image.annotated"
                  class="img-fluid detection-image"
                  alt="标注图片"
                  @click="toggleFullImage('annotated')"
                />
                <div v-else class="no-image">
                  <i class="bi bi-image-fill"></i>
                  <p>无标注图片</p>
                </div>
              </div>
            </div>
            <div class="card-footer text-center">
              <small class="text-muted"><i class="bi bi-zoom-in me-1"></i> 点击图片查看大图</small>
            </div>
          </div>
        </div>
        
        <!-- 右侧：检测信息 -->
        <div class="col-lg-6 mb-4">
          <div class="card shadow-sm mb-4">
            <div class="card-header bg-light">
              <h5 class="card-title mb-0"><i class="bi bi-info-circle me-1"></i> 基本信息</h5>
            </div>
            <div class="card-body">
              <div class="row mb-2">
                <div class="col-sm-4 text-muted">检测时间:</div>
                <div class="col-sm-8">{{ new Date(detection.detectionDate).toLocaleString() }}</div>
              </div>
              <div class="row mb-2">
                <div class="col-sm-4 text-muted">地块:</div>
                <div class="col-sm-8">
                  <a v-if="field" :href="`/fields/${field._id}`" class="field-link">{{ field.name }}</a>
                  <span v-else class="text-muted">未知地块</span>
                </div>
              </div>
              <div class="row mb-2">
                <div class="col-sm-4 text-muted">严重程度:</div>
                <div class="col-sm-8">
                  <span class="badge" :class="{
                    'bg-success': detection.severity === '无',
                    'bg-info': detection.severity === '轻微',
                    'bg-warning': detection.severity === '中度',
                    'bg-danger': detection.severity === '严重',
                    'bg-dark': detection.severity === '极严重'
                  }">
                    {{ detection.severity }}
                  </span>
                </div>
              </div>
              <div class="row mb-2">
                <div class="col-sm-4 text-muted">状态:</div>
                <div class="col-sm-8">
                  <div class="dropdown">
                    <button class="btn btn-sm dropdown-toggle status-btn" :class="{
                      'btn-secondary': detection.status === '待处理',
                      'btn-primary': detection.status === '处理中',
                      'btn-success': detection.status === '已处理',
                      'btn-info': detection.status === '监控中'
                    }" type="button" id="statusDropdown" data-bs-toggle="dropdown" aria-expanded="false">
                      {{ detection.status }}
                    </button>
                    <ul class="dropdown-menu" aria-labelledby="statusDropdown">
                      <li><a class="dropdown-item" href="#" @click.prevent="updateStatus('待处理')">待处理</a></li>
                      <li><a class="dropdown-item" href="#" @click.prevent="updateStatus('处理中')">处理中</a></li>
                      <li><a class="dropdown-item" href="#" @click.prevent="updateStatus('已处理')">已处理</a></li>
                      <li><a class="dropdown-item" href="#" @click.prevent="updateStatus('监控中')">监控中</a></li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 检测结果 -->
          <div class="card shadow-sm mb-4">
            <div class="card-header bg-light">
              <h5 class="card-title mb-0"><i class="bi bi-list-check me-1"></i> 检测结果</h5>
            </div>
            <div class="card-body">
              <div v-if="!detection.detectionResults?.success" class="alert alert-warning">
                <i class="bi bi-exclamation-triangle me-1"></i> 检测失败，未获得有效结果
              </div>
              <div v-else>
                <div class="row mb-3">
                  <div class="col-sm-5 text-muted">处理时间:</div>
                  <div class="col-sm-7">{{ detection.detectionResults.processingTime.toFixed(2) }} 秒</div>
                </div>
                <div class="row mb-3">
                  <div class="col-sm-5 text-muted">检测到的总数:</div>
                  <div class="col-sm-7">{{ detection.detectionResults.detectionCount }} 个</div>
                </div>
                
                <!-- 检测到的虫害统计 -->
                <div class="mb-3">
                  <h6 class="stats-title"><i class="bi bi-pie-chart me-1"></i> 虫害统计:</h6>
                  <div v-if="detection.detectionResults.classStats" class="stats-container">
                    <div v-for="(count, pestType) in detection.detectionResults.classStats" :key="pestType" class="d-flex justify-content-between mb-1 stat-item">
                      <span>{{ pestType }}:</span>
                      <span class="badge bg-primary">{{ count }}个</span>
                    </div>
                  </div>
                  <div v-else class="text-muted text-center py-2">无虫害统计数据</div>
                </div>
                
                <!-- 详细检测列表 -->
                <div v-if="detection.detectionResults.detections && detection.detectionResults.detections.length > 0">
                  <h6 class="details-title"><i class="bi bi-list-ul me-1"></i> 检测详情:</h6>
                  <div class="table-responsive">
                    <table class="table table-sm table-bordered">
                      <thead class="table-light">
                        <tr>
                          <th>类型</th>
                          <th>置信度</th>
                          <th>位置</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="(detect, index) in detection.detectionResults.detections" :key="index">
                          <td>{{ detect.class }}</td>
                          <td>{{ (detect.confidence * 100).toFixed(1) }}%</td>
                          <td>
                            <small class="text-muted">[{{ detect.bbox.join(', ') }}]</small>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 处理建议 -->
          <div class="card shadow-sm mb-4">
            <div class="card-header bg-light">
              <h5 class="card-title mb-0"><i class="bi bi-lightbulb me-1"></i> 处理建议</h5>
            </div>
            <div class="card-body">
              <div v-if="detection.treatmentRecommendation" class="mb-3">
                <p class="treatment-text">{{ detection.treatmentRecommendation }}</p>
                <button class="btn btn-sm btn-outline-primary" data-bs-toggle="modal" data-bs-target="#treatmentModal">
                  <i class="bi bi-pencil me-1"></i> 编辑建议
                </button>
              </div>
              <div v-else class="text-center py-3">
                <p class="text-muted mb-3">暂无处理建议</p>
                <button class="btn btn-sm btn-primary" data-bs-toggle="modal" data-bs-target="#treatmentModal">
                  <i class="bi bi-plus-lg me-1"></i> 添加处理建议
                </button>
              </div>
            </div>
          </div>
          
          <!-- 备注 -->
          <div class="card shadow-sm">
            <div class="card-header bg-light">
              <h5 class="card-title mb-0"><i class="bi bi-chat-left-text me-1"></i> 备注</h5>
            </div>
            <div class="card-body">
              <p v-if="detection.notes" class="notes-text">{{ detection.notes }}</p>
              <p v-else class="text-muted text-center py-2">暂无备注</p>
            </div>
          </div>
        </div>
      </div>
      
      <div v-else class="alert alert-warning">
        <i class="bi bi-exclamation-triangle me-1"></i> 未找到检测记录
      </div>
    </div>
    
    <!-- 全屏图片模态框 -->
    <div v-if="showFullImage" class="fullscreen-image" @click="showFullImage = false">
      <div class="fullscreen-overlay">
        <button class="btn-close btn-close-white" @click="showFullImage = false"></button>
        <img 
          :src="activeImage === 'original' ? detection.image.original : detection.image.annotated"
          alt="全屏图片"
        />
      </div>
    </div>
    
    <!-- 处理建议编辑模态框 -->
    <div class="modal fade" id="treatmentModal" tabindex="-1" aria-labelledby="treatmentModalLabel" aria-hidden="true">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="treatmentModalLabel">
              <i class="bi bi-lightbulb me-1"></i> {{ detection.treatmentRecommendation ? '编辑处理建议' : '添加处理建议' }}
            </h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="addTreatment(treatmentText)">
              <div class="mb-3">
                <label for="treatmentText" class="form-label">处理建议</label>
                <textarea 
                  id="treatmentText" 
                  class="form-control" 
                  rows="5"
                  v-model="treatmentText"
                  placeholder="请输入处理建议..."
                ></textarea>
              </div>
              <div class="d-flex justify-content-end">
                <button type="button" class="btn btn-outline-secondary me-2" data-bs-dismiss="modal">
                  <i class="bi bi-x me-1"></i> 取消
                </button>
                <button type="submit" class="btn btn-primary" data-bs-dismiss="modal">
                  <i class="bi bi-check-lg me-1"></i> 保存
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.pest-detection-detail {
  // 页面标题样式
  .page-title {
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--color-primary-dark, #2c3e50);
  }
  
  .btn-back {
    border-color: var(--color-border, #dee2e6);
    color: var(--color-text, #212529);
    
    &:hover {
      background-color: var(--color-bg-light, #f8f9fa);
      color: var(--color-primary, #0d6efd);
    }
  }
  
  // 加载样式
  .loading-container {
    .spinner-border {
      color: var(--color-primary, #0d6efd);
      width: 3rem;
      height: 3rem;
    }
  }
  
  // 卡片样式
  .card {
    border-radius: var(--radius-md, 0.5rem);
    border: 1px solid var(--color-border, #eaeaea);
    overflow: hidden;
    
    .card-header {
      border-bottom: 1px solid var(--color-border, #eaeaea);
      
      .card-title {
        font-weight: 600;
        color: var(--color-primary-dark, #2c3e50);
      }
      
      .nav-tabs {
        border-bottom: none;
        margin-bottom: -0.5rem;
        
        .nav-link {
          border: none;
          color: var(--color-text, #495057);
          padding: 0.5rem 1rem;
          
          &:hover {
            color: var(--color-primary, #0d6efd);
          }
          
          &.active {
            font-weight: 500;
            color: var(--color-primary, #0d6efd);
            background-color: transparent;
            border-bottom: 2px solid var(--color-primary, #0d6efd);
          }
        }
      }
    }
  }
  
  // 图片容器
  .image-container {
    width: 100%;
    min-height: 300px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  // 无图片样式
  .no-image {
    width: 100%;
    height: 300px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: var(--color-bg-light, #f8f9fa);
    color: var(--color-text-light, #adb5bd);
    border-radius: var(--radius-sm, 0.375rem);
    
    i {
      font-size: 3rem;
      margin-bottom: 1rem;
    }
    
    p {
      font-size: 1rem;
      margin-bottom: 0;
    }
  }
  
  // 检测图片样式
  .detection-image {
    max-height: 400px;
    cursor: pointer;
    border-radius: var(--radius-sm, 0.375rem);
    
    &:hover {
      opacity: 0.9;
    }
  }
  
  // 全屏图片模态框
  .fullscreen-image {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.9);
    z-index: 1050;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .fullscreen-overlay {
    position: relative;
    max-width: 90%;
    max-height: 90%;
    
    img {
      max-width: 100%;
      max-height: 90vh;
      border-radius: var(--radius-md, 0.5rem);
    }
    
    .btn-close {
      position: absolute;
      top: -40px;
      right: 0;
    }
  }
  
  // 地块链接样式
  .field-link {
    color: var(--color-primary, #0d6efd);
    text-decoration: none;
    
    &:hover {
      text-decoration: underline;
    }
  }
  
  // 状态按钮
  .status-btn {
    padding: 0.25rem 0.5rem;
    font-size: 0.875rem;
  }
  
  // 统计标题
  .stats-title, .details-title {
    font-size: 1rem;
    font-weight: 600;
    color: var(--color-primary-dark, #2c3e50);
    margin-bottom: 0.75rem;
  }
  
  // 统计容器
  .stats-container {
    background-color: var(--color-bg-light, #f8f9fa);
    border-radius: var(--radius-sm, 0.375rem);
    padding: 0.75rem;
  }
  
  // 统计项目
  .stat-item {
    padding: 0.25rem 0;
    border-bottom: 1px dashed var(--color-border, #eaeaea);
    
    &:last-child {
      border-bottom: none;
    }
  }
  
  // 表格样式
  .table {
    margin-bottom: 0;
    font-size: 0.875rem;
    
    th {
      font-weight: 600;
      background-color: var(--color-bg-light, #f8f9fa);
    }
  }
  
  // 处理建议文本
  .treatment-text {
    background-color: var(--color-bg-light, #f8f9fa);
    border-radius: var(--radius-sm, 0.375rem);
    padding: 0.75rem;
    margin-bottom: 1rem;
    white-space: pre-line;
  }
  
  // 备注文本
  .notes-text {
    white-space: pre-line;
  }
  
  // 徽章样式
  .badge {
    padding: 0.35em 0.65em;
    font-size: 0.75em;
    font-weight: 500;
    border-radius: var(--radius-pill, 10rem);
    
    &.bg-success {
      background-color: var(--color-success, #198754) !important;
    }
    
    &.bg-info {
      background-color: var(--color-info, #0dcaf0) !important;
    }
    
    &.bg-warning {
      background-color: var(--color-warning, #ffc107) !important;
      color: #212529;
    }
    
    &.bg-danger {
      background-color: var(--color-danger, #dc3545) !important;
    }
    
    &.bg-dark {
      background-color: var(--color-dark, #212529) !important;
    }
    
    &.bg-primary {
      background-color: var(--color-primary, #0d6efd) !important;
    }
  }
  
  // 按钮样式
  .btn-primary {
    background-color: var(--color-primary, #0d6efd);
    border-color: var(--color-primary, #0d6efd);
    
    &:hover, &:focus {
      background-color: var(--color-primary-dark, #0b5ed7);
      border-color: var(--color-primary-dark, #0b5ed7);
    }
  }
  
  .btn-outline-primary {
    color: var(--color-primary, #0d6efd);
    border-color: var(--color-primary, #0d6efd);
    
    &:hover {
      background-color: var(--color-primary, #0d6efd);
      color: white;
    }
  }
}
</style> 