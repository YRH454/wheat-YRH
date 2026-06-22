<template>
  <div class="sensors-container">
    <main class="sensors-main">
      <div class="container">
        <div class="page-title-section">
          <h2 class="page-title">我的传感器设备</h2>
          <div class="view-actions">
            <router-link to="/sensors/add" class="btn btn-primary">
              <span class="btn-icon">+</span> 添加新传感器
            </router-link>
          </div>
        </div>
        
        <div class="sensors-filters">
          <div class="search-box">
            <input
              type="text"
              v-model="searchQuery"
              placeholder="搜索传感器..."
              @input="filterSensors"
            />
          </div>
          <div class="filter-options">
            <select v-model="typeFilter" @change="filterSensors">
              <option value="">所有类型</option>
              <option value="温度">温度</option>
              <option value="湿度">湿度</option>
              <option value="光照">光照</option>
              <option value="土壤湿度">土壤湿度</option>
              <option value="气压">气压</option>
              <option value="风速">风速</option>
              <option value="雨量">雨量</option>
              <option value="其他">其他</option>
            </select>
            <select v-model="statusFilter" @change="filterSensors">
              <option value="">所有状态</option>
              <option value="在线">在线</option>
              <option value="离线">离线</option>
              <option value="维护中">维护中</option>
              <option value="故障">故障</option>
            </select>
            <select v-model="fieldFilter" @change="filterSensors">
              <option value="">所有地块</option>
              <option value="unassigned">未关联</option>
              <option v-for="field in fields" :key="field._id" :value="field._id">
                {{ field.name }}
              </option>
            </select>
          </div>
        </div>
        
        <div v-if="loading" class="loading-container">
          <div class="loading-spinner"></div>
          <p>加载中...</p>
        </div>
        
        <div v-else-if="error" class="error-container">
          <p class="error-message">{{ error }}</p>
          <button @click="fetchSensors" class="btn btn-secondary">重试</button>
        </div>
        
        <div v-else-if="filteredSensors.length === 0" class="empty-container">
          <div class="empty-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
              <path d="M8 12h8"></path>
              <path d="M12 8v8"></path>
            </svg>
          </div>
          <h3>暂无传感器设备</h3>
          <p>您还没有添加任何传感器设备，点击"添加新传感器"开始监测您的小麦种植环境。</p>
          <router-link to="/sensors/add" class="btn btn-primary mt-3">添加新传感器</router-link>
        </div>
        
        <div v-else class="sensors-grid">
          <div 
            v-for="sensor in filteredSensors" 
            :key="sensor._id" 
            class="sensor-card"
            :class="getStatusClass(sensor.status)"
            @click="viewSensorDetail(sensor._id)"
          >
            <div class="sensor-status" :class="getStatusClass(sensor.status)">
              {{ sensor.status }}
            </div>
            <div class="sensor-header">
              <div class="sensor-type-icon" :data-type="sensor.type">
                {{ getSensorIcon(sensor.type) }}
              </div>
              <div class="sensor-battery" :class="getBatteryClass(sensor.battery)">
                {{ sensor.battery }}%
              </div>
            </div>
            
            <h3 class="sensor-name">{{ sensor.name }}</h3>
            <div class="sensor-info">
              <div class="info-item">
                <span class="info-label">类型:</span>
                <span class="info-value">{{ sensor.type }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">型号:</span>
                <span class="info-value">{{ sensor.model || '未知' }}</span>
              </div>
              
              <div class="info-item" v-if="sensor.lastReading && sensor.lastReading.value">
                <span class="info-label">最新读数:</span>
                <span class="info-value">{{ sensor.lastReading.value }} {{ sensor.lastReading.unit }}</span>
              </div>
              <div class="info-item" v-else>
                <span class="info-label">最新读数:</span>
                <span class="info-value">暂无读数</span>
              </div>
              
              <div class="info-item">
                <span class="info-label">所属地块:</span>
                <span class="info-value">{{ sensor.fieldId ? sensor.fieldId.name : '未关联' }}</span>
              </div>
              
              <div class="info-item" v-if="sensor.lastReading && sensor.lastReading.timestamp">
                <span class="info-label">更新时间:</span>
                <span class="info-value">{{ formatTime(sensor.lastReading.timestamp) }}</span>
              </div>
            </div>
            <div class="sensor-actions">
              <button class="btn btn-text" @click.stop="editSensor(sensor._id)">编辑</button>
              <button class="btn btn-text btn-danger" @click.stop="confirmDelete(sensor)">删除</button>
            </div>
          </div>
        </div>
      </div>
    </main>
    
    <!-- 删除确认对话框 -->
    <div v-if="showDeleteModal" class="modal-overlay" @click="showDeleteModal = false">
      <div class="modal-container" @click.stop>
        <h3 class="modal-title">确认删除</h3>
        <p class="modal-content">
          您确定要删除传感器 "{{ sensorToDelete?.name }}" 吗？此操作无法撤销。
        </p>
        <div class="modal-actions">
          <button class="btn btn-text" @click="showDeleteModal = false">取消</button>
          <button class="btn btn-danger" @click="deleteSensor" :disabled="isDeleting">
            <span v-if="isDeleting" class="loading-spinner small"></span>
            <span v-else>确认删除</span>
          </button>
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
import { ref, onMounted, computed, nextTick } from 'vue';
import { sensorAPI, fieldAPI } from '@/services/api';
import { useRouter } from 'vue-router';
import gsap from 'gsap';

const router = useRouter();
const sensors = ref([]);
const fields = ref([]);
const filteredSensors = ref([]);
const loading = ref(true);
const error = ref('');
const searchQuery = ref('');
const typeFilter = ref('');
const statusFilter = ref('');
const fieldFilter = ref('');
const showDeleteModal = ref(false);
const sensorToDelete = ref(null);
const isDeleting = ref(false);

const fetchSensors = async () => {
  loading.value = true;
  error.value = '';
  try {
    const response = await sensorAPI.getAllSensors();
    sensors.value = response.data.data;
    filteredSensors.value = [...sensors.value];
  } catch (err) {
    console.error('获取传感器失败:', err);
    error.value = err.response?.data?.message || '获取传感器失败，请稍后再试';
  } finally {
    loading.value = false;
  }
};

const fetchFields = async () => {
  try {
    const response = await fieldAPI.getFields();
    fields.value = response.data.data;
  } catch (err) {
    console.error('获取地块失败:', err);
  }
};

const getNearbySensors = async () => {
  if (!navigator.geolocation) {
    alert('您的浏览器不支持地理定位');
    return;
  }
  
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        loading.value = true;
        const { latitude, longitude } = position.coords;
        const response = await sensorAPI.getNearbySensors({
          latitude,
          longitude,
          distance: 10000 // 10公里范围内
        });
        sensors.value = response.data.data;
        filteredSensors.value = [...sensors.value];
        loading.value = false;
      } catch (err) {
        console.error('获取附近传感器失败:', err);
        error.value = err.response?.data?.message || '获取附近传感器失败，请稍后再试';
        loading.value = false;
      }
    },
    (err) => {
      console.error('地理定位失败:', err);
      alert('无法获取您的位置');
    }
  );
};

const filterSensors = () => {
  filteredSensors.value = sensors.value.filter(sensor => {
    // 搜索条件
    const matchesSearch = searchQuery.value === '' || 
      sensor.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      sensor.type.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      (sensor.model && sensor.model.toLowerCase().includes(searchQuery.value.toLowerCase()));
    
    // 类型过滤
    const matchesType = typeFilter.value === '' || sensor.type === typeFilter.value;
    
    // 状态过滤
    const matchesStatus = statusFilter.value === '' || sensor.status === statusFilter.value;
    
    // 地块过滤
    const matchesField = fieldFilter.value === '' || 
      (fieldFilter.value === 'unassigned' && !sensor.fieldId) ||
      (sensor.fieldId && sensor.fieldId._id === fieldFilter.value);
    
    return matchesSearch && matchesType && matchesStatus && matchesField;
  });
};

const addSensor = () => {
  router.push('/sensors/add');
};

const viewSensorDetail = (id) => {
  router.push(`/sensors/${id}`);
};

const editSensor = (id) => {
  router.push(`/sensors/${id}/edit`);
};

// 确认删除传感器
const confirmDelete = (sensor) => {
  sensorToDelete.value = sensor;
  showDeleteModal.value = true;
};

// 删除传感器
const deleteSensor = async () => {
  if (!sensorToDelete.value) return;
  
  isDeleting.value = true;
  
  try {
    await sensorAPI.deleteSensor(sensorToDelete.value._id);
    // 从列表中移除已删除的传感器
    sensors.value = sensors.value.filter(sensor => sensor._id !== sensorToDelete.value._id);
    filteredSensors.value = filteredSensors.value.filter(
      sensor => sensor._id !== sensorToDelete.value._id
    );
    showDeleteModal.value = false;
    sensorToDelete.value = null;
  } catch (err) {
    console.error('删除传感器失败:', err);
    error.value = err.response?.data?.message || '删除传感器失败，请稍后再试';
  } finally {
    isDeleting.value = false;
  }
};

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

const getStatusClass = (status) => {
  const statusMap = {
    '在线': 'status-online',
    '离线': 'status-offline',
    '维护中': 'status-maintenance',
    '故障': 'status-error'
  };
  
  return statusMap[status] || 'status-default';
};

const getBatteryClass = (batteryLevel) => {
  if (batteryLevel <= 20) return 'battery-low';
  if (batteryLevel <= 50) return 'battery-medium';
  return 'battery-good';
};

const formatTime = (timestamp) => {
  if (!timestamp) return '未知';
  const date = new Date(timestamp);
  return date.toLocaleString('zh-CN');
};

onMounted(() => {
  // 添加页面加载动画
  gsap.from('.page-title-section', {
    y: -30,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
  });
  
  // 获取数据，完成后应用动画
  fetchSensors().then(() => {
    nextTick(() => {
      const sensorCards = document.querySelectorAll('.sensor-card');
      if (sensorCards.length > 0) {
        gsap.from(sensorCards, {
          y: 40,
          opacity: 0,
          duration: 0.6,
          stagger: 0.1,
          delay: 0.3,
          ease: 'back.out(1.4)'
        });
      }
    });
  });
  
  // 获取地块数据
  fetchFields();
});
</script>

<style scoped>
.sensors-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.sensors-main {
  flex: 1;
  padding: 40px 0;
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
  margin-bottom: 30px;
}

.page-title {
  font-size: 28px;
  color: #2c3e50;
  margin: 0;
}

.view-actions {
  display: flex;
  gap: 10px;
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
}

.btn-danger {
  color: #e53935;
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

.btn-danger:hover {
  background-color: rgba(229, 57, 53, 0.1);
}

.btn-icon {
  margin-right: 6px;
  font-size: 18px;
}

.sensors-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-bottom: 25px;
  background-color: #f9f9f9;
  padding: 15px;
  border-radius: 8px;
}

.search-box {
  flex: 1;
  min-width: 250px;
}

.search-box input {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
}

.search-box input:focus {
  border-color: #42b983;
}

.filter-options {
  display: flex;
  gap: 10px;
}

.filter-options select {
  padding: 10px 15px;
  border: 1px solid #ddd;
  border-radius: 6px;
  background-color: white;
  font-size: 14px;
  min-width: 120px;
  outline: none;
}

.loading-container, .error-container, .empty-container {
  text-align: center;
  padding: 40px 0;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(66, 185, 131, 0.2);
  border-left-color: #42b983;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-spinner.small {
  width: 16px;
  height: 16px;
  border-width: 2px;
  display: inline-block;
  margin: 0 8px 0 0;
  vertical-align: middle;
}

.error-message {
  color: #e53935;
  margin-bottom: 20px;
}

.empty-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 20px;
  color: #999;
}

.empty-container h3 {
  margin-bottom: 10px;
  color: #2c3e50;
}

.empty-container p {
  max-width: 450px;
  margin: 0 auto 20px;
  color: #666;
}

.mt-3 {
  margin-top: 15px;
}

.sensors-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.sensor-card {
  border-radius: 8px;
  background-color: white;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
  position: relative;
  cursor: pointer;
}

.sensor-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.sensor-status {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 6px 12px;
  border-radius: 30px;
  font-size: 12px;
  font-weight: 600;
  z-index: 1;
}

.status-online {
  background-color: #e8f5e9;
  color: #43a047;
}

.status-offline {
  background-color: #f5f5f5;
  color: #9e9e9e;
}

.status-maintenance {
  background-color: #fff8e1;
  color: #ffa000;
}

.status-error {
  background-color: #ffebee;
  color: #e53935;
}

.sensor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 15px 0;
  margin-top: 30px;
}

.sensor-type-icon {
  font-size: 24px;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  border-radius: 8px;
}

.sensor-battery {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  margin-right: 40px;
  z-index: 0;
}

.battery-good {
  background-color: #e8f5e9;
  color: #43a047;
}

.battery-medium {
  background-color: #fff8e1;
  color: #ffa000;
}

.battery-low {
  background-color: #ffebee;
  color: #e53935;
}

.sensor-name {
  margin: 15px 15px 10px;
  font-size: 18px;
  color: #2c3e50;
}

.sensor-info {
  padding: 0 15px 15px;
}

.info-item {
  display: flex;
  margin-bottom: 8px;
  font-size: 14px;
}

.info-label {
  width: 80px;
  color: #666;
}

.info-value {
  color: #2c3e50;
  font-weight: 500;
}

.sensor-actions {
  display: flex;
  border-top: 1px solid #eee;
}

.sensor-actions button {
  flex: 1;
  padding: 12px 0;
}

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
  max-width: 500px;
  padding: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.modal-title {
  margin-top: 0;
  margin-bottom: 15px;
  color: #2c3e50;
}

.modal-content {
  margin-bottom: 20px;
  color: #666;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.page-footer {
  background-color: #f5f5f5;
  padding: 20px 0;
  text-align: center;
  color: #666;
  font-size: 14px;
}

@media (max-width: 768px) {
  .page-title-section {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .view-actions {
    margin-top: 15px;
  }
  
  .sensors-filters {
    flex-direction: column;
  }
  
  .filter-options {
    flex-wrap: wrap;
  }
  
  .filter-options select {
    flex: 1;
    min-width: 100px;
  }
  
  .sensors-grid {
    grid-template-columns: 1fr;
  }
}
</style> 