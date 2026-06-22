<template>
  <div class="sensor-form-container">
    <main class="form-main">
      <div class="container">
        <div class="page-title-section">
          <h2 class="page-title">{{ isEdit ? '编辑传感器' : '添加新传感器' }}</h2>
          <router-link to="/sensors" class="btn btn-text">
            返回传感器列表
          </router-link>
        </div>
        
        <div v-if="loading" class="loading-container">
          <div class="loading-spinner"></div>
          <p>加载中...</p>
        </div>
        
        <div v-else-if="error" class="error-container">
          <p class="error-message">{{ error }}</p>
          <button @click="isEdit ? fetchSensor() : null" class="btn btn-secondary">重试</button>
          <router-link to="/sensors" class="btn btn-text">返回传感器列表</router-link>
        </div>
        
        <div v-else class="form-card">
          <!-- 局域网搜索设备按钮 -->
          <div v-if="!isEdit" class="lan-device-search">
            <button @click="searchLanDevices" class="btn btn-secondary" :disabled="isSearchingDevices">
              <span v-if="isSearchingDevices" class="loading-spinner small"></span>
              <span v-else>
                <i class="icon-search"></i> 在局域网中搜索设备
              </span>
            </button>
          </div>
          
          <!-- 局域网设备搜索结果 -->
          <div v-if="devices.length > 0" class="device-list-container">
            <h3>发现的设备</h3>
            <div class="device-list">
              <div 
                v-for="device in devices" 
                :key="device.id" 
                class="device-item"
                @click="selectDevice(device)"
                :class="{ 'selected': selectedDeviceId === device.id }"
              >
                <div class="device-icon">{{ getSensorIcon(device.type) }}</div>
                <div class="device-info">
                  <div class="device-name">{{ device.name || '未命名设备' }}</div>
                  <div class="device-details">
                    <span class="device-type">{{ device.type || '未知类型' }}</span>
                    <span class="device-ip">{{ device.ip }}</span>
                  </div>
                </div>
                <div class="device-actions">
                  <button class="btn btn-text" @click.stop="selectDevice(device)">选择</button>
                </div>
              </div>
            </div>
            <div class="device-list-actions">
              <button class="btn btn-secondary" @click="devices = []">清空列表</button>
              <button class="btn btn-primary" @click="applySelectedDevice" :disabled="!selectedDeviceId">应用选中设备</button>
            </div>
          </div>
          
          <form @submit.prevent="submitForm" class="sensor-form">
            <div class="form-row">
              <div class="form-group">
                <label for="name">传感器名称 <span class="required">*</span></label>
                <input 
                  id="name" 
                  type="text" 
                  v-model="sensorData.name" 
                  placeholder="请输入传感器名称"
                  required
                />
                <p v-if="errors.name" class="error-message">{{ errors.name }}</p>
              </div>
              
              <div class="form-group">
                <label for="type">类型 <span class="required">*</span></label>
                <select id="type" v-model="sensorData.type">
                  <option value="温度">温度</option>
                  <option value="湿度">湿度</option>
                  <option value="光照">光照</option>
                  <option value="土壤湿度">土壤湿度</option>
                  <option value="气压">气压</option>
                  <option value="风速">风速</option>
                  <option value="雨量">雨量</option>
                  <option value="其他">其他</option>
                </select>
                <p v-if="errors.type" class="error-message">{{ errors.type }}</p>
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="model">型号</label>
                <input 
                  id="model" 
                  type="text" 
                  v-model="sensorData.model" 
                  placeholder="输入传感器型号（选填）" 
                />
                <p v-if="errors.model" class="error-message">{{ errors.model }}</p>
              </div>
              
              <div class="form-group">
                <label for="status">状态 <span class="required">*</span></label>
                <select id="status" v-model="sensorData.status">
                  <option value="在线">在线</option>
                  <option value="离线">离线</option>
                  <option value="维护中">维护中</option>
                  <option value="故障">故障</option>
                </select>
                <p v-if="errors.status" class="error-message">{{ errors.status }}</p>
              </div>
            </div>
            
            <div class="form-group">
              <label for="batteryLevel">电量百分比</label>
              <div class="range-input-container">
                <input 
                  id="batteryLevel" 
                  type="range" 
                  v-model.number="sensorData.batteryLevel" 
                  min="0" 
                  max="100" 
                  step="1"
                />
                <span class="range-value">{{ sensorData.batteryLevel }}%</span>
              </div>
              <p v-if="errors.batteryLevel" class="error-message">{{ errors.batteryLevel }}</p>
            </div>
            
            <div class="form-group">
              <label>位置坐标 <span class="required">*</span></label>
              <div class="location-input-group">
                <div class="coordinates-container">
                  <input 
                    type="number" 
                    v-model.number="sensorData.coordinates.lat" 
                    placeholder="纬度" 
                    step="0.00000001"
                  />
                  <input 
                    type="number" 
                    v-model.number="sensorData.coordinates.lng" 
                    placeholder="经度" 
                    step="0.00000001"
                  />
                </div>
                <button 
                  type="button" 
                  @click="showMapSelector = true" 
                  class="btn btn-secondary map-toggle-btn"
                >
                  在地图上选择
                </button>
              </div>
              <p class="coordinate-hint">选择地块后会自动设置为地块中心点坐标 (精确到小数点后8位)</p>
              <p v-if="errors.coordinates" class="error-message">{{ errors.coordinates }}</p>
            </div>
            
            <div class="form-group field-selection">
              <label for="fieldId">关联地块</label>
              
              <div class="field-search">
                <div class="search-input">
                  <input 
                    type="text" 
                    v-model="fieldSearchQuery"
                    @input="searchFields"
                    placeholder="搜索地块..."
                  />
                </div>
                
                <select 
                  id="fieldId" 
                  v-model="sensorData.fieldId"
                  class="field-dropdown"
                >
                  <option :value="null">-- 不关联任何地块 --</option>
                  <option 
                    v-for="field in filteredFields" 
                    :key="field._id" 
                    :value="field._id"
                  >
                    {{ field.name }} | {{ field.area }}亩 | {{ field.wheatVariety || '未指定品种' }}
                  </option>
                </select>
              </div>
              <p v-if="errors.fieldId" class="error-message">{{ errors.fieldId }}</p>
              
              <div v-if="selectedField" class="selected-field-info">
                <div class="info-card">
                  <h4>{{ selectedField.name }}</h4>
                  <p v-if="selectedField.location">
                    <span class="info-label">位置:</span> {{ selectedField.location }}
                  </p>
                  <p>
                    <span class="info-label">面积:</span> {{ selectedField.area }} 亩
                  </p>
                  <p v-if="selectedField.status">
                    <span class="info-label">状态:</span> {{ selectedField.status }}
                  </p>
                  <button 
                    type="button" 
                    @click="viewSelectedField"
                    class="btn btn-text"
                  >
                    查看地块详情
                  </button>
                </div>
              </div>
              
              <div v-else-if="fields.length === 0" class="no-fields-message">
                <p>暂无可关联的地块</p>
                <button type="button" @click="createNewField" class="btn btn-primary">
                  创建新地块
                </button>
              </div>
            </div>
            
            <div class="form-actions">
              <button 
                type="submit" 
                class="btn btn-primary" 
                :disabled="isSubmitting"
              >
                <span v-if="isSubmitting" class="loading-spinner small"></span>
                <span v-else>{{ isEdit ? '保存修改' : '添加传感器' }}</span>
              </button>
              <router-link to="/sensors" class="btn btn-text">取消</router-link>
            </div>
          </form>
        </div>
      </div>
    </main>
    
    <!-- 设备搜索中对话框 -->
    <div v-if="isSearchingDevices && !error" class="modal-overlay">
      <div class="modal-container">
        <h3 class="modal-title">正在搜索局域网设备</h3>
        <div class="searching-animation">
          <div class="pulse-circle"></div>
          <div class="loading-spinner"></div>
        </div>
        <p class="modal-content">正在扫描局域网中的传感器设备，请稍候...</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="cancelDeviceSearch">取消</button>
        </div>
      </div>
    </div>
    
    <footer class="page-footer">
      <div class="container">
        <p>© 2025 小麦种植管理系统 | 专注于提供高效的小麦种植解决方案</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { sensorAPI, fieldAPI, geoUtils } from '@/services/api';
import gsap from 'gsap';

const router = useRouter();
const route = useRoute();
const isEdit = computed(() => route.params.id && route.name === 'edit-sensor');

// 表单数据
const sensorData = reactive({
  name: '',
  type: '温度',
  model: '',
  status: '在线',
  batteryLevel: 100,
  coordinates: {
    lat: null,
    lng: null
  },
  fieldId: null
});

// 错误信息
const errors = reactive({
  name: '',
  type: '',
  model: '',
  status: '',
  batteryLevel: '',
  coordinates: '',
  fieldId: ''
});

const loading = ref(false);
const error = ref('');
const isSubmitting = ref(false);
const showMapSelector = ref(false);

// 局域网设备搜索相关
const devices = ref([]);
const isSearchingDevices = ref(false);
const selectedDeviceId = ref(null);

// 地块相关
const fields = ref([]);
const filteredFields = ref([]);
const fieldSearchQuery = ref('');

// 计算当前选中的地块
const selectedField = computed(() => {
  if (!sensorData.fieldId) return null;
  return fields.value.find(field => field._id === sensorData.fieldId);
});

// 监听地块选择变化
watch(() => sensorData.fieldId, (newFieldId) => {
  if (!newFieldId) return;
  
  const field = fields.value.find(f => f._id === newFieldId);
  if (field && field.location && field.location.coordinates) {
    // 更新坐标为地块中心点
    sensorData.coordinates.lng = formatCoordinate(field.location.coordinates[0]);
    sensorData.coordinates.lat = formatCoordinate(field.location.coordinates[1]);
  }
});

// 获取地块列表
const fetchFields = async () => {
  try {
    loading.value = true;
    error.value = '';
    
    const response = await fieldAPI.getFields();
    if (response.data && response.data.data) {
      fields.value = response.data.data;
    } else if (Array.isArray(response.data)) {
      fields.value = response.data;
    } else {
      fields.value = [];
      throw new Error('获取地块数据失败，返回格式错误');
    }
    
    filteredFields.value = [...fields.value];
    
    // 如果设置了fieldId，尝试查找相应的地块信息
    if (sensorData.fieldId) {
      const selectedField = fields.value.find(field => field._id === sensorData.fieldId);
      if (selectedField && selectedField.location && selectedField.location.coordinates) {
        // 将地块中心坐标设置为传感器初始坐标
        sensorData.coordinates.lng = formatCoordinate(selectedField.location.coordinates[0]);
        sensorData.coordinates.lat = formatCoordinate(selectedField.location.coordinates[1]);
      }
    }
  } catch (err) {
    console.error('获取地块列表失败:', err);
    error.value = err.message || '获取地块列表失败，请稍后再试';
  } finally {
    loading.value = false;
  }
};

// 搜索地块
const searchFields = () => {
  if (!fieldSearchQuery.value) {
    filteredFields.value = [...fields.value];
    return;
  }
  
  const query = fieldSearchQuery.value.toLowerCase();
  filteredFields.value = fields.value.filter(field => {
    return field.name.toLowerCase().includes(query) || 
           (field.wheatVariety && field.wheatVariety.toLowerCase().includes(query));
  });
};

// 查看选中的地块
const viewSelectedField = () => {
  if (selectedField.value) {
    router.push(`/fields/${selectedField.value._id}`);
  }
};

// 创建新地块
const createNewField = () => {
  router.push('/fields/new');
};

// 局域网搜索设备
const searchLanDevices = async () => {
  try {
    isSearchingDevices.value = true;
    selectedDeviceId.value = null;
    devices.value = []; // 清空之前的设备列表
    
    const response = await sensorAPI.searchLanDevices();
    
    if (response && response.data && response.data.data) {
      devices.value = response.data.data;
    } else {
      devices.value = [];
      throw new Error('未找到设备或返回数据格式错误');
    }
  } catch (err) {
    console.error('搜索局域网设备失败:', err);
    error.value = err.message || '搜索局域网设备失败，请检查网络连接';
  } finally {
    isSearchingDevices.value = false;
  }
};

// 取消设备搜索
const cancelDeviceSearch = () => {
  isSearchingDevices.value = false;
  devices.value = [];
};

// 选择设备
const selectDevice = (device) => {
  selectedDeviceId.value = device.id;
};

// 格式化坐标到小数点后8位
const formatCoordinate = (value) => {
  if (value === null || value === undefined || isNaN(value)) return null;
  return parseFloat(value.toFixed(8));
};

// 应用选中的设备信息到表单
const applySelectedDevice = () => {
  const device = devices.value.find(d => d.id === selectedDeviceId.value);
  if (!device) return;
  
  // 填充表单
  sensorData.name = device.name || '';
  sensorData.type = device.type || '温度';
  sensorData.model = device.model || '';
  sensorData.status = '在线'; // 默认在线
  sensorData.batteryLevel = device.battery || 100;
  
  if (device.coordinates) {
    sensorData.coordinates.lat = formatCoordinate(device.coordinates.lat);
    sensorData.coordinates.lng = formatCoordinate(device.coordinates.lng);
  }
  
  // 应用后的反馈动画
  gsap.to('.form-card', {
    borderColor: '#42b983',
    boxShadow: '0 0 0 2px rgba(66, 185, 131, 0.3)',
    duration: 0.3,
    onComplete: () => {
      gsap.to('.form-card', {
        borderColor: '#ddd',
        boxShadow: '0 2px 12px rgba(0, 0, 0, 0.1)',
        duration: 0.5,
        delay: 0.5
      });
    }
  });
};

// 获取传感器信息（编辑模式）
const fetchSensor = async () => {
  if (!isEdit.value) return;
  
  loading.value = true;
  error.value = '';
  
  try {
    const response = await sensorAPI.getSensor(route.params.id);
    const sensor = response.data.data;
    
    // 填充表单数据
    sensorData.name = sensor.name;
    sensorData.type = sensor.type;
    sensorData.model = sensor.model || '';
    sensorData.status = sensor.status;
    sensorData.batteryLevel = sensor.battery || 100;
    
    if (sensor.location && sensor.location.coordinates) {
      sensorData.coordinates.lng = formatCoordinate(sensor.location.coordinates[0]);
      sensorData.coordinates.lat = formatCoordinate(sensor.location.coordinates[1]);
    }
    
    sensorData.fieldId = sensor.fieldId ? sensor.fieldId._id : null;
    
  } catch (err) {
    console.error('获取传感器信息失败:', err);
    error.value = err.response?.data?.message || '获取传感器信息失败，请稍后再试';
  } finally {
    loading.value = false;
  }
};

// 表单验证
const validateForm = () => {
  let isValid = true;
  
  // 重置错误信息
  for (const key in errors) {
    errors[key] = '';
  }
  
  // 验证名称
  if (!sensorData.name.trim()) {
    errors.name = '请输入传感器名称';
    isValid = false;
  }
  
  // 验证类型
  if (!sensorData.type) {
    errors.type = '请选择传感器类型';
    isValid = false;
  }
  
  // 验证状态
  if (!sensorData.status) {
    errors.status = '请选择传感器状态';
    isValid = false;
  }
  
  // 验证坐标
  if (!sensorData.coordinates.lat || !sensorData.coordinates.lng) {
    errors.coordinates = '请输入完整的坐标信息';
    isValid = false;
  }
  
  return isValid;
};

// 提交表单
const submitForm = async () => {
  if (!validateForm()) return;
  
  isSubmitting.value = true;
  error.value = '';
  
  try {
    // 确保坐标精确到小数点后8位
    const lat = formatCoordinate(sensorData.coordinates.lat);
    const lng = formatCoordinate(sensorData.coordinates.lng);
    
    const sensorPayload = {
      name: sensorData.name,
      type: sensorData.type,
      model: sensorData.model,
      status: sensorData.status,
      battery: sensorData.batteryLevel,
      location: {
        type: 'Point',
        coordinates: [lng, lat]
      },
      fieldId: sensorData.fieldId
    };
    
    if (isEdit.value) {
      await sensorAPI.updateSensor(route.params.id, sensorPayload);
    } else {
      await sensorAPI.addSensor(sensorPayload);
    }
    
    // 跳转到传感器列表
    router.push('/sensors');
    
  } catch (err) {
    console.error('保存传感器失败:', err);
    error.value = err.response?.data?.message || '保存传感器失败，请稍后再试';
  } finally {
    isSubmitting.value = false;
  }
};

// 获取传感器图标
const getSensorIcon = (type) => {
  switch (type) {
    case '温度': return '<i class="mdi mdi-thermometer"></i>';
    case '湿度': return '<i class="mdi mdi-water"></i>';
    case '光照': return '<i class="mdi mdi-white-balance-sunny"></i>';
    case '土壤湿度': return '<i class="mdi mdi-sprout"></i>';
    case '气压': return '🔄';
    case '风速': return '💨';
    case '雨量': return '<i class="mdi mdi-weather-rainy"></i>';
    default: return '<i class="mdi mdi-chart-bar"></i>';
  }
};

onMounted(() => {
  // 获取所有地块
  fetchFields();
  
  // 如果是编辑模式，获取传感器信息
  if (isEdit.value) {
    fetchSensor();
  } else {
    // 检查URL中是否有fieldId参数
    const fieldIdFromUrl = route.query.fieldId;
    if (fieldIdFromUrl) {
      sensorData.fieldId = fieldIdFromUrl;
    }
  }
  
  // 添加页面加载动画
  gsap.from('.page-title-section', {
    y: -30,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
  });
  
  // 确保表单卡片一开始就是可见的，同时有平滑过渡效果
  const formCard = document.querySelector('.form-card');
  if (formCard) {
    // 先确保表单是可见的
    formCard.style.opacity = '1';
    
    // 应用动画，但确保结束时表单是完全可见的
    gsap.from(formCard, {
      y: 40,
      opacity: 0,
      duration: 0.6,
      delay: 0.3,
      ease: 'back.out(1.4)',
      onComplete: () => {
        // 动画完成后确保表单完全显示
        formCard.style.opacity = '1';
      }
    });
  }
});
</script>

<style scoped>
.sensor-form-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.form-main {
  flex: 1;
  padding: 2rem 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.page-title-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.page-title {
  font-size: 1.8rem;
  font-weight: 700;
  color: #2c3e50;
  margin: 0;
}

.loading-container, .error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem 0;
  text-align: center;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(66, 185, 131, 0.2);
  border-left-color: #42b983;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

.loading-spinner.small {
  width: 20px;
  height: 20px;
  border-width: 2px;
  display: inline-block;
  margin: 0 8px 0 0;
  vertical-align: middle;
}

.error-message {
  color: #e53935;
  margin-bottom: 1.5rem;
  font-size: 0.85rem;
  margin-top: 0.25rem;
}

.form-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 2rem;
  border: 1px solid #ddd;
  transition: all 0.3s ease;
  opacity: 1 !important; /* 确保表单始终完全不透明 */
}

/* 局域网设备搜索相关样式 */
.lan-device-search {
  margin-bottom: 1.5rem;
  text-align: center;
}

.icon-search {
  display: inline-block;
  width: 1em;
  height: 1em;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='8'%3E%3C/circle%3E%3Cline x1='21' y1='21' x2='16.65' y2='16.65'%3E%3C/line%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: center;
  margin-right: 6px;
}

.device-list-container {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  border: 1px solid #e9ecef;
}

.device-list-container h3 {
  margin-top: 0;
  margin-bottom: 1rem;
  color: #2c3e50;
  font-size: 1.1rem;
  font-weight: 600;
}

.device-list {
  max-height: 300px;
  overflow-y: auto;
  margin-bottom: 1rem;
  border: 1px solid #dee2e6;
  border-radius: 6px;
  background-color: white;
}

.device-item {
  display: flex;
  align-items: center;
  padding: 0.8rem 1rem;
  border-bottom: 1px solid #e9ecef;
  cursor: pointer;
  transition: background-color 0.2s;
}

.device-item:last-child {
  border-bottom: none;
}

.device-item:hover {
  background-color: #f1f3f5;
}

.device-item.selected {
  background-color: #e3f2fd;
  border-left: 3px solid #42b983;
}

.device-icon {
  width: 40px;
  height: 40px;
  background-color: #eaf7f2;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  margin-right: 0.8rem;
}

.device-info {
  flex: 1;
}

.device-name {
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 0.2rem;
}

.device-details {
  font-size: 0.85rem;
  color: #6c757d;
}

.device-type {
  margin-right: 0.5rem;
  background-color: #f1f3f5;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
}

.device-ip {
  color: #868e96;
}

.device-list-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 1rem;
}

/* 搜索中对话框 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-container {
  background-color: white;
  border-radius: 8px;
  width: 90%;
  max-width: 450px;
  padding: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  text-align: center;
}

.modal-title {
  margin-top: 0;
  margin-bottom: 1.5rem;
  color: #2c3e50;
  font-size: 1.2rem;
}

.searching-animation {
  position: relative;
  width: 120px;
  height: 120px;
  margin: 0 auto 1.5rem;
}

.pulse-circle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: rgba(66, 185, 131, 0.1);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    transform: translate(-50%, -50%) scale(0.8);
    opacity: 1;
  }
  70% {
    transform: translate(-50%, -50%) scale(1.5);
    opacity: 0;
  }
  100% {
    transform: translate(-50%, -50%) scale(0.8);
    opacity: 0;
  }
}

.modal-content {
  margin-bottom: 1.5rem;
  color: #666;
}

.modal-actions {
  display: flex;
  justify-content: center;
}

.sensor-form .form-row {
  display: flex;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
  flex: 1;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-group .required {
  color: #e53935;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 1rem;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  border-color: #42b983;
  outline: none;
}

.range-input-container {
  display: flex;
  align-items: center;
}

.range-value {
  margin-left: 1rem;
  font-weight: 500;
}

.location-input-group {
  display: flex;
  gap: 0.5rem;
}

.coordinates-container {
  display: flex;
  gap: 0.5rem;
  flex: 1;
}

.map-toggle-btn {
  white-space: nowrap;
}

.field-selection {
  margin-bottom: 1.5rem;
}

.field-search {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.selected-field-info {
  margin-top: 1rem;
}

.info-card {
  background-color: #f8f9fa;
  border-radius: 6px;
  padding: 1rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.info-card h4 {
  margin-top: 0;
  margin-bottom: 0.5rem;
  color: #2c3e50;
  font-size: 1rem;
}

.info-card p {
  margin: 0.3rem 0;
  font-size: 0.9rem;
  color: #6c757d;
}

.info-label {
  font-weight: 500;
  color: #495057;
}

.no-fields-message {
  text-align: center;
  padding: 1rem;
  background-color: #f8f9fa;
  border-radius: 6px;
  margin-top: 1rem;
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 2rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-primary {
  background-color: #42b983;
  color: white;
}

.btn-text {
  background: none;
  color: #42b983;
  padding: 6px 12px;
  text-decoration: none;
}

.btn-secondary {
  background-color: #f3f4f6;
  color: #2c3e50;
  border: 1px solid #ddd;
}

.btn-primary:hover {
  background-color: #3aa876;
}

.btn-text:hover {
  background-color: rgba(66, 185, 131, 0.1);
}

.page-footer {
  background-color: #f5f5f5;
  padding: 20px 0;
  text-align: center;
  color: #666;
  font-size: 14px;
  margin-top: 2rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@media (max-width: 768px) {
  .sensor-form .form-row {
    flex-direction: column;
    gap: 1rem;
  }
  
  .location-input-group {
    flex-direction: column;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .form-actions .btn {
    width: 100%;
  }
  
  .device-list-actions {
    flex-direction: column;
    gap: 0.8rem;
  }
}

.coordinate-hint {
  color: #888;
  font-size: 13px;
  margin-top: 5px;
  font-style: italic;
}
</style> 