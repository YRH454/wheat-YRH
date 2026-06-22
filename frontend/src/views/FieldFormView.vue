<template>
  <div class="field-form-container">
    <main class="form-main">
      <div class="container">
        <div class="page-title-section">
          <h2 class="page-title">{{ isEdit ? '编辑地块' : '添加新地块' }}</h2>
          <router-link to="/fields" class="btn btn-text">
            返回地块列表
          </router-link>
        </div>
        
        <div v-if="loading" class="loading-container">
          <div class="loading-spinner"></div>
          <p>加载中...</p>
        </div>
        
        <div v-else-if="error" class="error-container">
          <p class="error-message">{{ error }}</p>
          <button @click="isEdit ? fetchField() : null" class="btn btn-secondary">重试</button>
          <router-link to="/fields" class="btn btn-text">返回地块列表</router-link>
        </div>
        
        <div v-else class="form-card">
          <form @submit.prevent="submitForm" class="field-form">
            <div class="form-row">
              <div class="form-group">
                <label for="name">地块名称 <span class="required">*</span></label>
                <input 
                  id="name" 
                  v-model="form.name" 
                  type="text" 
                  placeholder="请输入地块名称"
                  required
                />
                <p v-if="errors.name" class="error-message">{{ errors.name }}</p>
              </div>
              
              <div class="form-group">
                <label for="area">地块面积 (亩) <span class="required">*</span></label>
                <input 
                  id="area" 
                  v-model.number="form.area" 
                  type="number" 
                  step="0.1" 
                  min="0.1"
                  placeholder="请输入地块面积"
                  required
                />
                <p v-if="errors.area" class="error-message">{{ errors.area }}</p>
              </div>
            </div>
            
            <div class="form-group">
              <label for="location">地块位置 <span class="required">*</span></label>
              <div class="location-input-group">
                <input 
                  id="location" 
                  v-model="form.location" 
                  type="text" 
                  placeholder="请输入地块位置或在地图上选择"
                  required
                />
                <button type="button" class="btn btn-secondary map-toggle-btn" @click="toggleMapSelector">
                  {{ showMap ? '隐藏地图' : '在地图上选择' }}
                </button>
              </div>
              <p v-if="errors.location" class="error-message">{{ errors.location }}</p>
            </div>
            
            <!-- 高德地图组件 -->
            <AMapField 
              v-if="showMap" 
              :editable="true"
              :initial-center="mapCenter"
              :initial-polygon="form.polygon || []"
              @update:field="updateFieldFromMap"
            />
            
            <div class="form-row">
              <div class="form-group">
                <label for="wheatVariety">小麦品种 <span class="required">*</span></label>
                <input 
                  id="wheatVariety" 
                  v-model="form.wheatVariety" 
                  type="text" 
                  placeholder="请输入小麦品种"
                  required
                />
                <p v-if="errors.wheatVariety" class="error-message">{{ errors.wheatVariety }}</p>
              </div>
              
              <div class="form-group">
                <label for="status">地块状态</label>
                <select id="status" v-model="form.status">
                  <option value="准备中">准备中</option>
                  <option value="种植中">种植中</option>
                  <option value="生长中">生长中</option>
                  <option value="收获中">收获中</option>
                  <option value="已收获">已收获</option>
                  <option value="休耕中">休耕中</option>
                </select>
                <p v-if="errors.status" class="error-message">{{ errors.status }}</p>
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="soilType">土壤类型</label>
                <select id="soilType" v-model="form.soilType">
                  <option value="砂质土">砂质土</option>
                  <option value="粘土">粘土</option>
                  <option value="壤土">壤土</option>
                  <option value="石灰土">石灰土</option>
                  <option value="其他">其他</option>
                </select>
                <p v-if="errors.soilType" class="error-message">{{ errors.soilType }}</p>
              </div>
              
              <div class="form-group">
                <label for="irrigationMethod">灌溉方式</label>
                <select id="irrigationMethod" v-model="form.irrigationMethod">
                  <option value="滴灌">滴灌</option>
                  <option value="喷灌">喷灌</option>
                  <option value="漫灌">漫灌</option>
                  <option value="沟灌">沟灌</option>
                  <option value="其他">其他</option>
                </select>
                <p v-if="errors.irrigationMethod" class="error-message">{{ errors.irrigationMethod }}</p>
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="plantingDate">种植日期 <span class="required">*</span></label>
                <input 
                  id="plantingDate" 
                  v-model="form.plantingDate" 
                  type="date" 
                  required
                />
                <p v-if="errors.plantingDate" class="error-message">{{ errors.plantingDate }}</p>
              </div>
              
              <div class="form-group">
                <label for="expectedHarvestDate">预计收获日期 <span class="required">*</span></label>
                <input 
                  id="expectedHarvestDate" 
                  v-model="form.expectedHarvestDate" 
                  type="date" 
                  required
                />
                <p v-if="errors.expectedHarvestDate" class="error-message">{{ errors.expectedHarvestDate }}</p>
              </div>
            </div>
            
            <div class="form-group">
              <label for="notes">备注</label>
              <textarea 
                id="notes" 
                v-model="form.notes" 
                rows="4" 
                placeholder="请输入备注信息（可选）"
              ></textarea>
              <p v-if="errors.notes" class="error-message">{{ errors.notes }}</p>
            </div>
            
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
                <span v-if="isSubmitting" class="loading-spinner small"></span>
                <span v-else>{{ isEdit ? '保存修改' : '添加地块' }}</span>
              </button>
              <router-link to="/fields" class="btn btn-text">取消</router-link>
            </div>
          </form>
        </div>
      </div>
    </main>
    
    <footer class="page-footer">
      <div class="container">
        <p>© 2023 小麦种植管理系统</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { fieldAPI, geoUtils } from '@/services/api';
import gsap from 'gsap';
import AMapField from '@/components/AMapField.vue';

const router = useRouter();
const route = useRoute();
const isEdit = computed(() => route.meta.isEdit);
const fieldId = computed(() => route.params.id);

const loading = ref(false);
const error = ref('');
const isSubmitting = ref(false);
const showMap = ref(false);
const mapCenter = reactive({ lat: 35.8617, lng: 114.3055 });

// 表单数据
const form = reactive({
  name: '',
  area: null,
  location: '',
  coordinates: {
    lat: 35.8617,
    lng: 114.3055
  },
  polygon: [],
  wheatVariety: '',
  status: '准备中',
  soilType: '壤土',
  irrigationMethod: '沟灌',
  plantingDate: new Date().toISOString().split('T')[0],
  expectedHarvestDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  notes: ''
});

// 表单错误
const errors = reactive({
  name: '',
  area: '',
  location: '',
  wheatVariety: '',
  status: '',
  soilType: '',
  irrigationMethod: '',
  plantingDate: '',
  expectedHarvestDate: '',
  notes: ''
});

// 切换地图选择器
const toggleMapSelector = () => {
  showMap.value = !showMap.value;
};

// 从地图更新表单数据
const updateFieldFromMap = (fieldData) => {
  if (fieldData) {
    // 更新地块面积
    if (fieldData.area) {
      form.area = fieldData.area;
    }
    
    // 更新地块位置
    if (fieldData.location) {
      form.location = fieldData.location;
    }
    
    // 更新坐标
    if (fieldData.center) {
      form.coordinates = fieldData.center;
      mapCenter.lat = fieldData.center.lat;
      mapCenter.lng = fieldData.center.lng;
    }
    
    // 更新多边形数据
    if (fieldData.polygon) {
      form.polygon = fieldData.polygon;
    }
  }
};

// 获取地块信息（编辑模式）
const fetchField = async () => {
  if (!isEdit.value) return;
  
  loading.value = true;
  error.value = '';
  
  try {
    const response = await fieldAPI.getField(fieldId.value);
    const fieldData = response.data.data;
    
    // 填充表单数据
    form.name = fieldData.name;
    form.area = fieldData.area;
    form.location = fieldData.location;
    form.wheatVariety = fieldData.wheatVariety;
    form.status = fieldData.status;
    form.soilType = fieldData.soilType;
    form.irrigationMethod = fieldData.irrigationMethod;
    form.plantingDate = new Date(fieldData.plantingDate).toISOString().split('T')[0];
    form.expectedHarvestDate = new Date(fieldData.expectedHarvestDate).toISOString().split('T')[0];
    form.notes = fieldData.notes || '';
    
    // 设置坐标
    if (fieldData.coordinates) {
      form.coordinates = fieldData.coordinates;
      mapCenter.lat = fieldData.coordinates.lat;
      mapCenter.lng = fieldData.coordinates.lng;
    }
    
    // 设置多边形数据 - 优先使用polygon字段
    if (fieldData.polygon && fieldData.polygon.length > 0) {
      form.polygon = fieldData.polygon;
    } 
    // 如果没有polygon字段，但有geometry字段，则从geometry转换
    else if (fieldData.geometry) {
      form.polygon = geoUtils.geoJSONToPolygon(fieldData.geometry);
    }
  } catch (err) {
    console.error('获取地块信息失败:', err);
    error.value = err.response?.data?.message || '获取地块信息失败，请稍后再试';
  } finally {
    loading.value = false;
  }
};

// 验证表单
const validateForm = () => {
  let isValid = true;
  
  // 重置错误
  Object.keys(errors).forEach(key => {
    errors[key] = '';
  });
  
  // 验证必填字段
  if (!form.name.trim()) {
    errors.name = '请输入地块名称';
    isValid = false;
  }
  
  if (!form.area || form.area < 0.1) {
    errors.area = '地块面积不能小于0.1亩';
    isValid = false;
  }
  
  if (!form.location.trim()) {
    errors.location = '请输入地块位置';
    isValid = false;
  }
  
  if (!form.wheatVariety.trim()) {
    errors.wheatVariety = '请输入小麦品种';
    isValid = false;
  }
  
  if (!form.plantingDate) {
    errors.plantingDate = '请选择种植日期';
    isValid = false;
  }
  
  if (!form.expectedHarvestDate) {
    errors.expectedHarvestDate = '请选择预计收获日期';
    isValid = false;
  }
  
  // 验证收获日期是否在种植日期之后
  const plantingDate = new Date(form.plantingDate);
  const harvestDate = new Date(form.expectedHarvestDate);
  
  if (harvestDate <= plantingDate) {
    errors.expectedHarvestDate = '预计收获日期必须在种植日期之后';
    isValid = false;
  }
  
  return isValid;
};

// 提交表单
const submitForm = async () => {
  if (!validateForm()) {
    // 滚动到第一个错误
    const firstError = document.querySelector('.error-message');
    if (firstError) {
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return;
  }
  
  isSubmitting.value = true;
  
  try {
    // 使用工具函数将polygon转换为GeoJSON格式
    const geometry = form.polygon && form.polygon.length > 0 
      ? geoUtils.polygonToGeoJSON(form.polygon) 
      : null;
    
    const fieldData = {
      name: form.name,
      area: form.area,
      location: form.location,
      coordinates: form.coordinates,
      polygon: form.polygon,
      geometry: geometry,
      wheatVariety: form.wheatVariety,
      status: form.status,
      soilType: form.soilType,
      irrigationMethod: form.irrigationMethod,
      plantingDate: form.plantingDate,
      expectedHarvestDate: form.expectedHarvestDate,
      notes: form.notes
    };
    
    if (isEdit.value) {
      await fieldAPI.updateField(fieldId.value, fieldData);
    } else {
      await fieldAPI.createField(fieldData);
    }
    
    // 跳转到地块列表
    router.push('/fields');
  } catch (err) {
    console.error('保存地块失败:', err);
    error.value = err.response?.data?.message || '保存地块失败，请稍后再试';
    
    // 滚动到错误消息
    setTimeout(() => {
      const errorElement = document.querySelector('.error-container');
      if (errorElement) {
        errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(() => {
  // 如果是编辑模式，获取地块信息
  if (isEdit.value) {
    fetchField();
  }
  
  // 添加页面加载动画
  gsap.from('.page-title-section', {
    y: -30,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
  });
  
  gsap.from('.form-card', {
    y: 40,
    opacity: 0,
    duration: 0.6,
    delay: 0.3,
    ease: 'back.out(1.4)'
  });
});
</script>

<style lang="scss" scoped>
.field-form-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.form-main {
  flex: 1;
  padding: 2rem 0;
  
  .page-title-section {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
    
    .page-title {
      font-size: 1.8rem;
      font-weight: 700;
      color: var(--color-primary-dark);
      margin: 0;
    }
  }
  
  .loading-container, .error-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 3rem 0;
    text-align: center;
    
    .loading-spinner {
      width: 40px;
      height: 40px;
      border: 3px solid rgba(0, 0, 0, 0.1);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 1rem;
    }
    
    .error-message {
      color: var(--color-error);
      margin-bottom: 1.5rem;
      font-weight: 500;
    }
  }
  
  .form-card {
    background-color: var(--color-white);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
    padding: 2rem;
    
    .field-form {
      .form-row {
        display: flex;
        gap: 1.5rem;
        margin-bottom: 1.5rem;
        
        @media (max-width: 768px) {
          flex-direction: column;
          gap: 1rem;
        }
        
        .form-group {
          flex: 1;
        }
      }
      
      .form-group {
        margin-bottom: 1.5rem;
        
        label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 500;
          
          .required {
            color: var(--color-error);
          }
        }
        
        .error-message {
          color: var(--color-error);
          font-size: 0.85rem;
          margin-top: 0.25rem;
        }
        
        .location-input-group {
          display: flex;
          gap: 0.5rem;
          
          input {
            flex: 1;
          }
          
          .map-toggle-btn {
            white-space: nowrap;
          }
        }
      }
      
      .form-actions {
        display: flex;
        gap: 1rem;
        margin-top: 2rem;
        
        .loading-spinner.small {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(0, 0, 0, 0.1);
          border-top-color: var(--color-text);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
      }
    }
  }
}

.page-footer {
  background-color: var(--color-white);
  padding: 1.5rem 0;
  border-top: 1px solid #eee;
  margin-top: 2rem;
  
  p {
    color: var(--color-text-light);
    text-align: center;
    margin: 0;
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>