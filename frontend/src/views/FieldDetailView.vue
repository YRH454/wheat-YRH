<template>
    <div class="field-detail-container">
      <main class="detail-main">
        <div class="container">
          <div class="page-title-section">
            <div class="title-back">
              <router-link to="/fields" class="back-link">
                <span class="back-icon">←</span> 返回地块列表
              </router-link>
              <h2 class="page-title">地块详情</h2>
            </div>
            
            <div class="action-buttons" v-if="field">
              <router-link :to="`/fields/${fieldId}/edit`" class="btn btn-primary">
                编辑地块
              </router-link>
              <button @click="confirmDelete" class="btn btn-danger">删除地块</button>
            </div>
          </div>
          
          <div v-if="loading" class="loading-container">
            <div class="loading-spinner"></div>
            <p>加载中...</p>
          </div>
          
          <div v-else-if="error" class="error-container">
            <p class="error-message">{{ error }}</p>
            <button @click="fetchField" class="btn btn-secondary">重试</button>
            <router-link to="/fields" class="btn btn-text">返回地块列表</router-link>
          </div>
          
          <div v-else-if="field" class="detail-content">
            <div class="detail-header">
              <h3 class="field-name">{{ field.name }}</h3>
              <div class="field-status" :class="getStatusClass(field.status)">
                {{ field.status }}
              </div>
            </div>
            
            <div class="detail-card">
              <div class="detail-section">
                <h4 class="section-title">基本信息</h4>
                <div class="info-grid">
                  <div class="info-item">
                    <span class="info-label">地块面积</span>
                    <span class="info-value">{{ field.area }} 亩</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">地块位置</span>
                    <span class="info-value">{{ field.location }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">小麦品种</span>
                    <span class="info-value">{{ field.wheatVariety }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">土壤类型</span>
                    <span class="info-value">{{ field.soilType }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">灌溉方式</span>
                    <span class="info-value">{{ field.irrigationMethod }}</span>
                  </div>
                </div>
              </div>
              
              <!-- 地块位置地图 -->
              <div class="detail-section">
                <h4 class="section-title">地块位置</h4>
                <AMapField 
                  :editable="false" 
                  :initialCenter="field.coordinates || { lat: 35.8617, lng: 114.3055 }" 
                  :initialPolygon="field.polygon || []"
                  :sensors="linkedSensors"
                />
                <div class="map-note" v-if="linkedSensors.length > 0">
                  <span class="note-icon">📌</span> 
                  <span class="note-text">地图显示了地块边界和 {{ linkedSensors.length }} 个关联传感器的位置</span>
                </div>
              </div>
              
              <div class="detail-section">
                <h4 class="section-title">种植信息</h4>
                <div class="info-grid">
                  <div class="info-item">
                    <span class="info-label">种植日期</span>
                    <span class="info-value">{{ formatDate(field.plantingDate) }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">预计收获日期</span>
                    <span class="info-value">{{ formatDate(field.expectedHarvestDate) }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">已种植天数</span>
                    <span class="info-value">{{ getDaysSincePlanting() }} 天</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">距离收获</span>
                    <span class="info-value">{{ getDaysUntilHarvest() }} 天</span>
                  </div>
                </div>
              </div>
              
              <div class="detail-section" v-if="field.notes">
                <h4 class="section-title">备注</h4>
                <div class="notes-content">
                  {{ field.notes }}
                </div>
              </div>
              
              <!-- 关联传感器信息 -->
              <div class="detail-section">
                <div class="section-header">
                  <h4 class="section-title">关联传感器</h4>
                  <div class="sensor-action-buttons">
                    <button @click="bindSensor" class="btn btn-sm btn-outline">
                      <span class="btn-icon">+</span> 关联传感器
                    </button>
                  </div>
                </div>
                
                <div v-if="loading" class="loading-container">
                  <div class="loading-spinner"></div>
                  <p>加载中...</p>
                </div>
                
                <div v-else-if="bindingSensorError" class="error-message">
                  {{ bindingSensorError }}
                </div>
                
                <div v-else-if="linkedSensors.length === 0" class="empty-state">
                  <div class="empty-icon"><i class="mdi mdi-access-point"></i></div>
                  <p>该地块暂无关联传感器</p>
                  <button @click="bindSensor" class="btn btn-primary btn-sm">关联传感器</button>
                </div>
                
                <div v-else class="sensors-grid">
                  <div v-for="sensor in linkedSensors" :key="sensor._id" class="sensor-card">
                    <div class="sensor-header">
                      <div class="sensor-icon" :class="getSensorTypeIcon(sensor.type)"></div>
                      <div class="sensor-name">{{ sensor.name }}</div>
                      <div class="sensor-status" :class="getSensorStatusClass(sensor.status)">
                        {{ sensor.status }}
                      </div>
                    </div>
                    
                    <div class="sensor-info">
                      <div class="info-row">
                        <span class="info-label">类型:</span>
                        <span class="info-value">{{ sensor.type }}</span>
                      </div>
                      <div class="info-row" v-if="sensor.model">
                        <span class="info-label">型号:</span>
                        <span class="info-value">{{ sensor.model }}</span>
                      </div>
                      <div class="info-row" v-if="sensor.batteryLevel !== undefined">
                        <span class="info-label">电量:</span>
                        <span class="info-value">
                          <div class="battery-indicator">
                            <div class="battery-level" :style="{ width: `${sensor.batteryLevel}%` }"></div>
                          </div>
                          {{ sensor.batteryLevel }}%
                        </span>
                      </div>
                      <div class="info-row" v-if="sensor.lastReading">
                        <span class="info-label">最新读数:</span>
                        <span class="info-value">{{ sensor.lastReading.value }} {{ sensor.lastReading.unit }}</span>
                      </div>
                    </div>
                    
                    <div class="sensor-actions">
                      <router-link :to="`/sensors/${sensor._id}`" class="btn btn-sm btn-text">查看详情</router-link>
                      <button @click="unbindSensor(sensor._id)" class="btn btn-sm btn-text-danger">解除关联</button>
                    </div>
                  </div>
                </div>
                
                <div v-if="linkedSensors.length > 0" class="sensor-list-actions">
                  <button @click="batchUnbindSensors" class="btn btn-sm btn-text-danger">
                    <span class="btn-icon"><i class="mdi mdi-alert-outline"></i></span> 解除所有传感器关联
                  </button>
                </div>
              </div>
              
              <div class="detail-section">
                <h4 class="section-title">生长进度</h4>
                <div class="growth-progress">
                  <div class="progress-bar-container">
                    <div class="progress-bar" :style="{ width: getGrowthPercentage() + '%' }"></div>
                  </div>
                  <div class="progress-labels">
                    <span class="progress-start">种植日期</span>
                    <span class="progress-percentage">{{ getGrowthPercentage() }}%</span>
                    <span class="progress-end">预计收获</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <!-- 删除确认对话框 -->
      <div v-if="showDeleteModal" class="modal-overlay" @click="showDeleteModal = false">
        <div class="modal-container delete-confirm-modal" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">确认删除</h3>
            <button class="close-btn" @click="showDeleteModal = false">×</button>
          </div>
          
          <div class="modal-body">
            <div class="confirm-icon">
              <span class="warn-icon"><i class="mdi mdi-alert-outline"></i></span>
            </div>
            <div class="confirm-content">
              <p class="confirm-message">您确定要删除地块 <span class="field-name-highlight">"{{ field?.name }}"</span> 吗？</p>
              <p class="confirm-hint">此操作无法撤销，相关联的传感器也将解除关联。</p>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="btn btn-cancel" @click="showDeleteModal = false">取消</button>
            <button class="btn btn-danger" @click="deleteField" :disabled="isDeleting">
              <span v-if="isDeleting" class="loading-spinner small"></span>
              <span v-else>确认删除</span>
            </button>
          </div>
        </div>
      </div>
      
      <!-- 关联传感器对话框 -->
      <div v-if="showBatchBindModal" class="modal-overlay" @click="showBatchBindModal = false">
        <div class="modal-container sensor-bind-modal" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">关联传感器</h3>
            <button class="close-btn" @click="showBatchBindModal = false">×</button>
          </div>
          
          <div class="modal-body">
            <div class="modal-desc">
              <p>选择要关联到地块 <span class="field-name-highlight">"{{ field?.name }}"</span> 的传感器</p>
            </div>
            
            <div class="filter-bar">
              <div class="search-box">
                <i class="search-icon"><i class="mdi mdi-magnify"></i></i>
                <input 
                  type="text"
                  v-model="sensorSearchQuery"
                  placeholder="搜索传感器名称或型号..."
                  @input="filterAvailableSensors"
                />
              </div>
              <div class="filter-box">
                <select v-model="sensorTypeFilter" @change="filterAvailableSensors">
                  <option value="">全部类型</option>
                  <option value="温度">温度</option>
                  <option value="湿度">湿度</option>
                  <option value="光照">光照</option>
                  <option value="土壤湿度">土壤湿度</option>
                  <option value="气压">气压</option>
                  <option value="风速">风速</option>
                  <option value="雨量">雨量</option>
                  <option value="其他">其他</option>
                </select>
              </div>
            </div>
            
            <div v-if="loadingAvailableSensors" class="loading-state">
              <div class="loading-spinner small"></div>
              <p>加载可用传感器...</p>
            </div>
            
            <div v-else-if="batchBindError" class="error-state">
              {{ batchBindError }}
            </div>
            
            <div v-else-if="filteredAvailableSensors.length === 0" class="empty-state">
              <p>{{ availableSensors.length === 0 ? '没有可用的传感器可以关联' : '没有符合筛选条件的传感器' }}</p>
              <div class="empty-actions">
                <button @click="createNewSensor" class="btn btn-primary btn-sm">
                  <i class="btn-icon">+</i> 创建新传感器
                </button>
                <button v-if="availableSensors.length > 0" @click="resetSensorFilters" class="btn btn-outline btn-sm">
                  <i class="btn-icon">↻</i> 重置筛选条件
                </button>
              </div>
            </div>
            
            <div v-else class="sensor-list-container">
              <div class="list-header">
                <label class="select-all">
                  <input 
                    type="checkbox" 
                    :checked="selectedSensorIds.length === filteredAvailableSensors.length && filteredAvailableSensors.length > 0"
                    :indeterminate.prop="selectedSensorIds.length > 0 && selectedSensorIds.length < filteredAvailableSensors.length"
                    @click="toggleAllSensors"
                  />
                  <span>全选 {{ filteredAvailableSensors.length }} 个传感器</span>
                </label>
                <div class="selection-info" v-if="selectedSensorIds.length > 0">
                  已选择 <span class="highlight">{{ selectedSensorIds.length }}</span> 个传感器
                </div>
              </div>
              
              <div class="sensor-list">
                <div 
                  v-for="sensor in filteredAvailableSensors" 
                  :key="sensor._id" 
                  class="sensor-item" 
                  :class="{ 'selected': selectedSensorIds.includes(sensor._id) }" 
                  @click="toggleSensorSelection(sensor._id)"
                >
                  <div class="sensor-row">
                    <input 
                      type="checkbox" 
                      :checked="selectedSensorIds.includes(sensor._id)"
                      @click.stop
                    />
                    <div class="sensor-icon" :class="getSensorTypeIcon(sensor.type)"></div>
                    <div class="sensor-main">
                      <div class="sensor-title">
                        <span class="sensor-name">{{ sensor.name }}</span>
                        <span class="sensor-type">{{ sensor.type }}</span>
                        <span class="sensor-status" :class="getSensorStatusClass(sensor.status)">{{ sensor.status }}</span>
                      </div>
                      <div class="sensor-details">
                        <span v-if="sensor.model" class="detail-tag">
                          型号: {{ sensor.model }}
                        </span>
                        <span v-if="sensor.location && sensor.location.coordinates" class="detail-tag">
                          坐标: ({{ sensor.location.coordinates[1].toFixed(4) }}, {{ sensor.location.coordinates[0].toFixed(4) }})
                        </span>
                        <span v-if="sensor.batteryLevel !== undefined" class="detail-tag">
                          电量: 
                          <span class="battery">
                            <span class="battery-bar" :style="{ width: `${sensor.batteryLevel}%` }"></span>
                          </span>
                          {{ sensor.batteryLevel }}%
                        </span>
                        <span v-if="sensor.lastReading" class="detail-tag">
                          最新读数: {{ sensor.lastReading.value }} {{ sensor.lastReading.unit }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div v-if="selectedSensorIds.length > 0" class="selection-summary">
              <div class="summary-icon">✓</div>
              <div class="summary-text">
                <div class="summary-title">已选择 {{ selectedSensorIds.length }} 个传感器</div>
                <div class="summary-desc">将关联到地块 <span class="field-name-highlight">"{{ field?.name }}"</span></div>
              </div>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="btn btn-cancel" @click="showBatchBindModal = false">取消</button>
            <button 
              class="btn btn-confirm" 
              @click="batchBindSensors" 
              :disabled="isBinding || selectedSensorIds.length === 0"
            >
              <span v-if="isBinding" class="loading-spinner small"></span>
              <span v-else>关联选中的传感器</span>
            </button>
          </div>
        </div>
      </div>
      
      <!-- 解除传感器关联确认对话框 -->
      <div v-if="showUnbindModal" class="modal-overlay" @click="showUnbindModal = false">
        <div class="modal-container unbind-confirm-modal" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">解除传感器关联</h3>
            <button class="close-btn" @click="showUnbindModal = false">×</button>
          </div>
          
          <div class="modal-body">
            <div class="confirm-content">
              <p class="confirm-message">您确定要解除传感器 <span class="sensor-name-highlight">"{{ sensorToUnbind?.name }}"</span> 与地块的关联吗？</p>
              <p class="confirm-hint">解除关联后，该传感器将不再显示在地块地图上。</p>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="btn btn-cancel" @click="showUnbindModal = false">取消</button>
            <button 
              class="btn btn-primary" 
              @click="confirmUnbindSensor" 
              :disabled="isUnbinding"
            >
              <span v-if="isUnbinding" class="loading-spinner small"></span>
              <span v-else>确认解除</span>
            </button>
          </div>
        </div>
      </div>
      
      <!-- 批量解除传感器关联确认对话框 -->
      <div v-if="showBatchUnbindModal" class="modal-overlay" @click="showBatchUnbindModal = false">
        <div class="modal-container batch-unbind-modal" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">批量解除传感器关联</h3>
            <button class="close-btn" @click="showBatchUnbindModal = false">×</button>
          </div>
          
          <div class="modal-body">
            <div class="confirm-icon">
              <span class="warn-icon"><i class="mdi mdi-alert-outline"></i></span>
            </div>
            <div class="confirm-content">
              <p class="confirm-message">您确定要解除所有传感器与地块 <span class="field-name-highlight">"{{ field?.name }}"</span> 的关联吗？</p>
              <p class="confirm-hint">此操作将解除 {{ linkedSensors.length }} 个传感器的关联，这些传感器将不再显示在地块地图上。</p>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="btn btn-cancel" @click="showBatchUnbindModal = false">取消</button>
            <button 
              class="btn btn-primary" 
              @click="confirmBatchUnbindSensors" 
              :disabled="isBatchUnbinding"
            >
              <span v-if="isBatchUnbinding" class="loading-spinner small"></span>
              <span v-else>确认解除全部</span>
            </button>
          </div>
        </div>
      </div>
      
      <footer class="page-footer">
        <div class="container">
          <p>© 2023 小麦种植管理系统 | 专注于提供高效的小麦种植解决方案</p>
        </div>
      </footer>
    </div>
  </template>
  
  <script setup>
  import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue';
  import { useRouter, useRoute } from 'vue-router';
  import { fieldAPI, sensorAPI } from '@/services/api';
  import gsap from 'gsap';
  import AMapField from '@/components/AMapField.vue';
  
  const router = useRouter();
  const route = useRoute();
  const fieldId = computed(() => route.params.id);
  
  const field = ref(null);
  const loading = ref(true);
  const error = ref('');
  const showUserDropdown = ref(false);
  const showDeleteModal = ref(false);
  const isDeleting = ref(false);
  
  const linkedSensors = ref([]);
  const bindingSensorError = ref('');
  
  const showBatchBindModal = ref(false);
  const availableSensors = ref([]);
  const filteredAvailableSensors = ref([]);
  const selectedSensorIds = ref([]);
  const loadingAvailableSensors = ref(false);
  const batchBindError = ref('');
  const isBinding = ref(false);
  
  const sensorSearchQuery = ref('');
  const sensorTypeFilter = ref('');
  
  const showBatchUnbindModal = ref(false);
  const isBatchUnbinding = ref(false);
  
  const showUnbindModal = ref(false);
  const isUnbinding = ref(false);
  const sensorToUnbind = ref(null);
  
  // 用户信息
  const user = reactive({
    username: '用户',
    email: ''
  });
  
  // 计算用户名首字母作为头像
  const userInitials = computed(() => {
    if (!user.username) return '';
    return user.username.charAt(0).toUpperCase();
  });
  
  // 获取地块信息
  const fetchField = async () => {
    loading.value = true;
    error.value = '';
    
    try {
      const response = await fieldAPI.getField(fieldId.value);
      field.value = response.data.data;
    } catch (err) {
      console.error('获取地块信息失败:', err);
      error.value = err.response?.data?.message || '获取地块信息失败，请稍后再试';
    } finally {
      loading.value = false;
    }
  };
  
  // 格式化日期
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
  };
  
  // 获取状态对应的CSS类
  const getStatusClass = (status) => {
    const statusMap = {
      '准备中': 'status-preparing',
      '种植中': 'status-planting',
      '生长中': 'status-growing',
      '收获中': 'status-harvesting',
      '已完成': 'status-completed'
    };
    
    return statusMap[status] || 'status-default';
  };
  
  // 计算已种植天数
  const getDaysSincePlanting = () => {
    if (!field.value || !field.value.plantingDate) return 0;
    
    const plantingDate = new Date(field.value.plantingDate);
    const today = new Date();
    const diffTime = Math.abs(today - plantingDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };
  
  // 计算距离收获天数
  const getDaysUntilHarvest = () => {
    if (!field.value || !field.value.expectedHarvestDate) return 0;
    
    const harvestDate = new Date(field.value.expectedHarvestDate);
    const today = new Date();
    
    if (today > harvestDate) return 0;
    
    const diffTime = Math.abs(harvestDate - today);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };
  
  // 计算生长进度百分比
  const getGrowthPercentage = () => {
    if (!field.value || !field.value.plantingDate || !field.value.expectedHarvestDate) return 0;
    
    const plantingDate = new Date(field.value.plantingDate);
    const harvestDate = new Date(field.value.expectedHarvestDate);
    const today = new Date();
    
    if (today < plantingDate) return 0;
    if (today > harvestDate) return 100;
    
    const totalGrowthTime = harvestDate - plantingDate;
    const elapsedTime = today - plantingDate;
    
    const percentage = Math.round((elapsedTime / totalGrowthTime) * 100);
    return percentage;
  };
  
  // 获取传感器类型对应的图标
  const getSensorTypeIcon = (type) => {
    const iconMap = {
      '温度': 'type-temperature',
      '湿度': 'type-humidity',
      '光照': 'type-light',
      '土壤湿度': 'type-soil',
      '气压': 'type-pressure',
      '风速': 'type-wind',
      '雨量': 'type-rain',
      '其他': 'type-other'
    };
    
    return iconMap[type] || 'type-other';
  };
  
  // 获取传感器状态对应的CSS类
  const getSensorStatusClass = (status) => {
    const statusMap = {
      '在线': 'status-online',
      '离线': 'status-offline',
      '维护中': 'status-maintenance',
      '故障': 'status-fault'
    };
    
    return statusMap[status] || 'status-default';
  };
  
  // 获取关联的传感器列表
  const fetchLinkedSensors = async () => {
    if (!fieldId.value) return;
    
    try {
      const response = await sensorAPI.getAllSensors();
      // 筛选出与当前地块关联的传感器
      linkedSensors.value = response.data.data.filter(sensor => 
        sensor.fieldId && sensor.fieldId._id === fieldId.value
      );
    } catch (err) {
      console.error('获取关联传感器失败:', err);
      bindingSensorError.value = '获取关联传感器失败，请稍后再试';
    }
  };
  
  // 关联新传感器
  const bindSensor = async () => {
    // 直接使用批量关联弹窗，无需单独实现
    openBatchBindModal();
  };
  
  // 解除传感器关联
  const unbindSensor = async (sensorId) => {
    showUnbindModal.value = true;
    sensorToUnbind.value = linkedSensors.value.find(sensor => sensor._id === sensorId);
  };
  
  // 打开批量绑定传感器对话框
  const openBatchBindModal = async () => {
    showBatchBindModal.value = true;
    loadingAvailableSensors.value = true;
    batchBindError.value = '';
    selectedSensorIds.value = [];
    sensorSearchQuery.value = '';
    sensorTypeFilter.value = '';
    
    try {
      // 获取未关联的传感器
      const response = await sensorAPI.getAllSensors();
      availableSensors.value = response.data.data.filter(sensor => !sensor.fieldId);
      filteredAvailableSensors.value = [...availableSensors.value];
    } catch (err) {
      console.error('获取可用传感器失败:', err);
      batchBindError.value = '获取可用传感器失败，请稍后再试';
    } finally {
      loadingAvailableSensors.value = false;
    }
  };
  
  // 过滤可用传感器
  const filterAvailableSensors = () => {
    if (!availableSensors.value) return;
    
    const query = sensorSearchQuery.value.toLowerCase();
    const type = sensorTypeFilter.value;
    
    filteredAvailableSensors.value = availableSensors.value.filter(sensor => {
      const matchesQuery = sensor.name.toLowerCase().includes(query) || (sensor.model && sensor.model.toLowerCase().includes(query));
      const matchesType = type === '' || sensor.type === type;
      return matchesQuery && matchesType;
    });
  };
  
  // 重置传感器筛选条件
  const resetSensorFilters = () => {
    sensorSearchQuery.value = '';
    sensorTypeFilter.value = '';
    filterAvailableSensors();
  };
  
  // 全选或取消全选传感器
  const toggleAllSensors = () => {
    if (selectedSensorIds.value.length === filteredAvailableSensors.value.length) {
      selectedSensorIds.value = [];
    } else {
      selectedSensorIds.value = filteredAvailableSensors.value.map(sensor => sensor._id);
    }
  };
  
  // 切换单个传感器的选择状态
  const toggleSensorSelection = (sensorId) => {
    const index = selectedSensorIds.value.indexOf(sensorId);
    if (index === -1) {
      selectedSensorIds.value.push(sensorId);
    } else {
      selectedSensorIds.value.splice(index, 1);
    }
  };
  
  // 在多边形内生成随机点
  const generateRandomPointInPolygon = (polygon) => {
    // 如果没有多边形数据，返回null
    if (!polygon || !Array.isArray(polygon) || polygon.length < 3) {
      console.error('无效的多边形数据');
      return null;
    }
    
    // 获取多边形的边界框
    let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
    
    for (const point of polygon) {
      minLng = Math.min(minLng, point.lng);
      maxLng = Math.max(maxLng, point.lng);
      minLat = Math.min(minLat, point.lat);
      maxLat = Math.max(maxLat, point.lat);
    }
    
    // 使用射线法检查点是否在多边形内
    const isPointInPolygon = (point, polygon) => {
      let inside = false;
      for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const intersect = 
          ((polygon[i].lat > point.lat) !== (polygon[j].lat > point.lat)) &&
          (point.lng < (polygon[j].lng - polygon[i].lng) * (point.lat - polygon[i].lat) / 
            (polygon[j].lat - polygon[i].lat) + polygon[i].lng);
        if (intersect) inside = !inside;
      }
      return inside;
    };
    
    // 尝试生成随机点，直到找到在多边形内的点
    let attempts = 0;
    const maxAttempts = 100; // 最大尝试次数
    
    while (attempts < maxAttempts) {
      // 生成边界框内的随机点
      const randomPoint = {
        lng: minLng + Math.random() * (maxLng - minLng),
        lat: minLat + Math.random() * (maxLat - minLat)
      };
      
      // 检查点是否在多边形内
      if (isPointInPolygon(randomPoint, polygon)) {
        return randomPoint;
      }
      
      attempts++;
    }
    
    // 如果尝试多次后仍找不到点，则返回多边形的中心点作为备选
    console.warn('无法在多边形内生成随机点，使用中心点代替');
    return {
      lng: (minLng + maxLng) / 2,
      lat: (minLat + maxLat) / 2
    };
  };
  
  // 批量绑定传感器
  const batchBindSensors = async () => {
    if (selectedSensorIds.value.length === 0) return;
    
    isBinding.value = true;
    
    try {
      // 获取完整的传感器对象以便更新位置
      const sensorsToUpdate = selectedSensorIds.value.map(id => 
        availableSensors.value.find(sensor => sensor._id === id)
      ).filter(Boolean);
      
      // 为每个传感器生成一个地块内的随机位置
      if (field.value && field.value.polygon && field.value.polygon.length > 2) {
        const updatePromises = sensorsToUpdate.map(async (sensor) => {
          // 在地块多边形内生成随机点
          const randomPoint = generateRandomPointInPolygon(field.value.polygon);
          
          if (randomPoint) {
            // 创建GeoJSON格式的位置数据
            const locationData = {
              type: 'Point',
              coordinates: [randomPoint.lng, randomPoint.lat]
            };
            
            // 更新传感器位置并关联到地块
            await sensorAPI.updateSensor(sensor._id, {
              fieldId: fieldId.value,
              location: locationData
            });
          } else {
            // 如果无法生成随机点，则只关联地块而不更新位置
            await sensorAPI.updateSensor(sensor._id, {
              fieldId: fieldId.value
            });
          }
        });
        
        // 等待所有更新完成
        await Promise.all(updatePromises);
      } else {
        // 如果没有有效的地块多边形，则只进行关联
        await sensorAPI.bindSensorsToField(selectedSensorIds.value, fieldId.value);
      }
      
      // 关闭对话框
      showBatchBindModal.value = false;
      
      // 刷新传感器列表
      fetchLinkedSensors();
      
      // 显示成功消息
      alert(`成功关联 ${selectedSensorIds.value.length} 个传感器到地块 "${field.value.name}"`);
    } catch (err) {
      console.error('批量关联传感器失败:', err);
      batchBindError.value = err.response?.data?.message || '批量关联传感器失败，请稍后再试';
    } finally {
      isBinding.value = false;
    }
  };
  
  // 批量解除传感器关联
  const batchUnbindSensors = async () => {
    if (linkedSensors.value.length === 0) return;
    
    showBatchUnbindModal.value = true;
  };
  
  // 确认批量解除传感器关联
  const confirmBatchUnbindSensors = async () => {
    if (linkedSensors.value.length === 0) return;
    
    isBatchUnbinding.value = true;
    
    try {
      const sensorIds = linkedSensors.value.map(sensor => sensor._id);
      await sensorAPI.unbindSensorsFromField(sensorIds, fieldId.value);
      
      // 刷新传感器列表
      fetchLinkedSensors();
      
      // 关闭弹窗
      showBatchUnbindModal.value = false;
      
      // 显示成功消息
      alert(`已成功解除 ${sensorIds.length} 个传感器与地块 "${field.value.name}" 的关联`);
    } catch (err) {
      console.error('批量解除传感器关联失败:', err);
      bindingSensorError.value = err.response?.data?.message || '批量解除传感器关联失败，请稍后再试';
    } finally {
      isBatchUnbinding.value = false;
    }
  };
  
  // 创建新传感器
  const createNewSensor = () => {
    router.push({
      path: '/sensors/add',
      query: { fieldId: fieldId.value }  // 预设地块ID
    });
  };
  
  // 确认删除
  const confirmDelete = () => {
    showDeleteModal.value = true;
  };
  
  // 删除地块
  const deleteField = async () => {
    isDeleting.value = true;
    
    try {
      await fieldAPI.deleteField(fieldId.value);
      router.push('/fields');
    } catch (err) {
      console.error('删除地块失败:', err);
      error.value = err.response?.data?.message || '删除地块失败，请稍后再试';
      showDeleteModal.value = false;
    } finally {
      isDeleting.value = false;
    }
  };
  
  // 确认解除传感器关联
  const confirmUnbindSensor = async () => {
    if (!sensorToUnbind.value) return;
    
    isUnbinding.value = true;
    
    try {
      await sensorAPI.updateSensor(sensorToUnbind.value._id, { fieldId: null });
      
      // 刷新传感器列表
      fetchLinkedSensors();
      
      // 关闭弹窗
      showUnbindModal.value = false;
      
      // 显示成功消息
      alert(`已成功解除传感器 "${sensorToUnbind.value.name}" 与地块 "${field.value.name}" 的关联`);
      
      // 清空当前选中的传感器
      sensorToUnbind.value = null;
    } catch (err) {
      console.error('解除传感器关联失败:', err);
      bindingSensorError.value = err.response?.data?.message || '解除传感器关联失败，请稍后再试';
    } finally {
      isUnbinding.value = false;
    }
  };
  
  // 页面加载时获取地块信息
  onMounted(() => {
    fetchField();
    fetchLinkedSensors();
    
    // 添加页面进入动画
    gsap.from('.detail-card', {
      y: 20,
      opacity: 0,
      duration: 0.5,
      delay: 0.2
    });
  });
  
  // 页面卸载时清理资源
  onBeforeUnmount(() => {
    // 清理资源
  });
  </script>
  
  <style scoped>
  .field-detail-container {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background-color: #f8f9fa;
  }
  
  .detail-main {
    flex: 1;
    padding: 2rem 0;
  }
  
  .page-title-section {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
  }
  
  .title-back {
    display: flex;
    flex-direction: column;
  }
  
  .back-link {
    display: inline-flex;
    align-items: center;
    color: #6c757d;
    margin-bottom: 0.5rem;
    text-decoration: none;
    font-size: 0.9rem;
  }
  
  .back-icon {
    margin-right: 0.5rem;
    font-size: 1.2rem;
  }
  
  .page-title {
    margin: 0;
    color: #343a40;
    font-size: 1.8rem;
  }
  
  .action-buttons {
    display: flex;
    gap: 1rem;
  }
  
  .loading-container, .error-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 300px;
    text-align: center;
  }
  
  .loading-spinner {
    border: 3px solid rgba(0, 0, 0, 0.1);
    border-left-color: #4caf50;
    border-radius: 50%;
    width: 30px;
    height: 30px;
    animation: spin 1s linear infinite;
    margin-bottom: 1rem;
  }
  
  .loading-spinner.small {
    width: 16px;
    height: 16px;
    border-width: 2px;
    margin-bottom: 0.5rem;
  }
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  
  .error-message {
    color: #dc3545;
    padding: 1rem;
    text-align: center;
  }
  
  .detail-content {
    margin-bottom: 2rem;
  }
  
  .detail-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
  }
  
  .field-name {
    margin: 0;
    font-size: 1.5rem;
    color: #212529;
  }
  
  .field-status {
    padding: 0.35rem 0.75rem;
    border-radius: 50px;
    font-size: 0.85rem;
    font-weight: 500;
  }
  
  .status-preparing {
    background-color: #e9ecef;
    color: #495057;
  }
  
  .status-planting {
    background-color: #d1ecf1;
    color: #0c5460;
  }
  
  .status-growing {
    background-color: #d4edda;
    color: #155724;
  }
  
  .status-harvesting {
    background-color: #fff3cd;
    color: #856404;
  }
  
  .status-completed {
    background-color: #cce5ff;
    color: #004085;
  }
  
  .detail-card {
    background-color: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
    overflow: hidden;
  }
  
  .detail-section {
    padding: 1.5rem;
    border-bottom: 1px solid #e9ecef;
  }
  
  .detail-section:last-child {
    border-bottom: none;
  }
  
  .section-title {
    margin: 0 0 1rem 0;
    font-size: 1.1rem;
    color: #343a40;
  }
  
  .info-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 1.5rem;
  }
  
  .info-item {
    display: flex;
    flex-direction: column;
  }
  
  .info-label {
    font-size: 0.85rem;
    color: #6c757d;
    margin-bottom: 0.3rem;
  }
  
  .info-value {
    font-size: 1rem;
    color: #212529;
  }
  
  .notes-content {
    white-space: pre-line;
    color: #495057;
    line-height: 1.6;
  }
  
  .growth-progress {
    margin-top: 0.5rem;
  }
  
  .progress-bar-container {
    height: 8px;
    background-color: #e9ecef;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 0.5rem;
  }
  
  .progress-bar {
    height: 100%;
    background-color: #4caf50;
    border-radius: 4px;
    transition: width 0.3s ease;
  }
  
  .progress-labels {
    display: flex;
    justify-content: space-between;
    font-size: 0.8rem;
    color: #6c757d;
  }
  
  .progress-percentage {
    font-weight: 500;
    color: #4caf50;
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
    background-color: #fff;
    border-radius: 8px;
    padding: 1.5rem;
    width: 90%;
    max-width: 500px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  }
  
  .modal-title {
    margin: 0 0 1rem 0;
    color: #343a40;
  }
  
  .modal-content {
    margin-bottom: 1.5rem;
    color: #495057;
  }
  
  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 1rem;
  }
  
  .page-footer {
    background-color: #343a40;
    color: #f8f9fa;
    padding: 1.5rem 0;
    margin-top: auto;
  }
  
  .page-footer p {
    margin: 0;
    text-align: center;
    font-size: 0.9rem;
  }
  
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.5rem 1rem;
    border-radius: 4px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    border: none;
    font-size: 0.9rem;
  }
  
  .btn-primary {
    background-color: #4caf50;
    color: white;
    text-decoration: none;
  }
  
  .btn-primary:hover {
    background-color: #43a047;
  }
  
  .btn-secondary {
    background-color: #6c757d;
    color: white;
    text-decoration: none;
  }
  
  .btn-secondary:hover {
    background-color: #5a6268;
  }
  
  .btn-danger {
    background-color: #dc3545;
    color: white;
  }
  
  .btn-danger:hover {
    background-color: #c82333;
  }
  
  .btn-text {
    background-color: transparent;
    color: #6c757d;
    text-decoration: none;
  }
  
  .btn-text:hover {
    color: #343a40;
  }
  
  .btn:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }
  
  .sensors-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 1rem;
    margin-top: 1rem;
  }
  
  .sensor-card {
    background-color: #f9f9f9;
    border-radius: 8px;
    padding: 1rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    transition: transform 0.2s, box-shadow 0.2s;
  }
  
  .sensor-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 3px 6px rgba(0, 0, 0, 0.15);
  }
  
  .sensor-header {
    display: flex;
    align-items: center;
    margin-bottom: 0.8rem;
  }
  
  .sensor-icon {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 0.5rem;
    color: white;
    font-size: 14px;
  }
  
  .type-temperature { background-color: #ff9800; }
  .type-humidity { background-color: #2196f3; }
  .type-light { background-color: #ffc107; }
  .type-soil { background-color: #795548; }
  .type-pressure { background-color: #9c27b0; }
  .type-wind { background-color: #00bcd4; }
  .type-rain { background-color: #3f51b5; }
  .type-other { background-color: #607d8b; }
  
  .sensor-name {
    font-weight: 500;
    flex: 1;
  }
  
  .sensor-status {
    font-size: 0.7rem;
    padding: 0.2rem 0.5rem;
    border-radius: 12px;
    font-weight: 500;
  }
  
  .status-online {
    background-color: #d4edda;
    color: #155724;
  }
  
  .status-offline {
    background-color: #f8d7da;
    color: #721c24;
  }
  
  .status-maintenance {
    background-color: #fff3cd;
    color: #856404;
  }
  
  .status-fault {
    background-color: #f8d7da;
    color: #721c24;
  }
  
  .sensor-info {
    margin-bottom: 1rem;
  }
  
  .info-row {
    display: flex;
    margin-bottom: 0.5rem;
    font-size: 0.9rem;
  }
  
  .battery-indicator {
    display: inline-block;
    width: 40px;
    height: 10px;
    background-color: #e9ecef;
    border-radius: 5px;
    margin-right: 5px;
    overflow: hidden;
  }
  
  .battery-level {
    height: 100%;
    background-color: #4caf50;
    border-radius: 5px;
  }
  
  .sensor-actions {
    display: flex;
    justify-content: space-between;
    margin-top: 0.5rem;
  }
  
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
  }
  
  .btn-outline {
    background: none;
    border: 1px solid #4caf50;
    color: #4caf50;
  }
  
  .btn-outline:hover {
    background-color: #4caf50;
    color: white;
  }
  
  .btn-sm {
    font-size: 0.85rem;
    padding: 0.25rem 0.5rem;
  }
  
  .btn-text-danger {
    color: #dc3545;
    background: none;
    border: none;
  }
  
  .btn-text-danger:hover {
    text-decoration: underline;
  }
  
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    background-color: #f9f9f9;
    border-radius: 8px;
    text-align: center;
  }
  
  .empty-icon {
    font-size: 2rem;
    margin-bottom: 1rem;
  }
  
  @media (max-width: 768px) {
    .page-title-section {
      flex-direction: column;
      align-items: flex-start;
      gap: 1rem;
    }
    
    .info-grid {
      grid-template-columns: 1fr;
    }
    
    .action-buttons {
      width: 100%;
    }
    
    .btn {
      flex: 1;
    }
  }
  
  .sensor-action-buttons {
    display: flex;
    gap: 0.6rem;
  }
  
  .modal-container {
    max-width: 500px;
    max-height: 80vh;
    overflow-y: auto;
  }
  
  .loading-container.small {
    padding: 1rem;
    min-height: auto;
  }
  
  .empty-state.small {
    padding: 1rem;
  }
  
  .sensor-selection-list {
    margin: 1rem 0;
    max-height: 300px;
    overflow-y: auto;
    border: 1px solid #e9ecef;
    border-radius: 4px;
  }
  
  .sensor-selection-item {
    padding: 0.8rem;
    border-bottom: 1px solid #e9ecef;
  }
  
  .sensor-selection-item:last-child {
    border-bottom: none;
  }
  
  .sensor-checkbox {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    cursor: pointer;
  }
  
  .sensor-selection-info {
    flex: 1;
  }
  
  .sensor-selection-name {
    font-weight: 500;
    margin-bottom: 0.3rem;
  }
  
  .sensor-selection-type {
    font-weight: normal;
    color: #6c757d;
    font-size: 0.85em;
  }
  
  .sensor-selection-details {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    font-size: 0.8rem;
    color: #6c757d;
  }
  
  .sensor-selection-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.8rem;
    background-color: #f8f9fa;
    border-top: 1px solid #e9ecef;
  }
  
  .selection-count {
    font-size: 0.9rem;
    color: #495057;
  }
  
  .selection-buttons {
    display: flex;
    gap: 0.6rem;
  }
  
  .map-note {
    margin-top: 1rem;
    text-align: center;
    font-size: 0.8rem;
    color: #6c757d;
  }
  
  .note-icon {
    margin-right: 0.5rem;
    font-size: 1rem;
  }
  
  .note-text {
    font-weight: normal;
  }
  
  .sensor-filters {
    display: flex;
    gap: 1rem;
    margin-bottom: 1rem;
  }
  
  .search-filter {
    flex: 2;
  }
  
  .search-filter input {
    width: 100%;
    padding: 0.5rem 0.8rem;
    border: 1px solid #ced4da;
    border-radius: 4px;
    font-size: 0.9rem;
  }
  
  .type-filter {
    flex: 1;
  }
  
  .type-filter select {
    width: 100%;
    padding: 0.5rem 0.8rem;
    border: 1px solid #ced4da;
    border-radius: 4px;
    font-size: 0.9rem;
    background-color: white;
  }
  
  .sensor-selection-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.8rem;
    background-color: #f8f9fa;
    border-bottom: 1px solid #e9ecef;
  }
  
  .select-all-checkbox {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    cursor: pointer;
  }
  
  .sensor-selection-item {
    transition: background-color 0.2s ease;
  }
  
  .sensor-selection-item:hover {
    background-color: rgba(76, 175, 80, 0.05);
  }
  
  .sensor-selection-item.selected {
    background-color: rgba(76, 175, 80, 0.1);
  }
  
  .detail-item {
    display: inline-flex;
    align-items: center;
    margin-right: 1rem;
  }
  
  .battery-indicator.inline {
    display: inline-block;
    width: 30px;
    height: 8px;
    margin: 0 5px;
    vertical-align: middle;
  }
  
  .selected-preview {
    margin-top: 1rem;
    padding: 0.8rem;
    background-color: #e8f5e9;
    border-radius: 4px;
    border-left: 4px solid #4caf50;
  }
  
  .selected-preview h4 {
    margin: 0 0 0.5rem 0;
    font-size: 1.1rem;
    color: #2e7d32;
  }
  
  .selected-preview p {
    margin: 0;
    font-size: 0.9rem;
    color: #388e3c;
  }
  
  .batch-bind-modal {
    width: 90%;
    max-width: 700px;
    max-height: 80vh;
  }
  
  .modal-subtitle {
    margin-bottom: 1.2rem;
    padding-bottom: 0.8rem;
    border-bottom: 1px solid #eee;
  }
  
  .field-name-highlight {
    font-weight: 600;
    color: #2e7d32;
  }
  
  .count-highlight {
    font-weight: 600;
    color: #2e7d32;
  }
  
  .input-with-icon {
    position: relative;
    width: 100%;
  }
  
  .search-icon {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.9rem;
    color: #6c757d;
  }
  
  .input-with-icon input {
    padding-left: 32px;
  }
  
  .empty-actions {
    display: flex;
    gap: 0.8rem;
    margin-top: 0.8rem;
    justify-content: center;
  }
  
  .sensor-list-actions {
    display: flex;
    justify-content: center;
    margin-top: 1.5rem;
    padding-top: 1rem;
    border-top: 1px solid #eee;
  }
  
  .btn-icon {
    margin-right: 5px;
    font-size: 0.9em;
  }
  
  .compact-modal {
    padding: 0.8rem;
  }
  
  .compact-modal .modal-subtitle {
    margin-bottom: 0.8rem;
    padding-bottom: 0.6rem;
  }
  
  .sensor-filters {
    margin-bottom: 0.6rem;
  }
  
  .sensor-items-container {
    max-height: 280px;
    overflow-y: auto;
    border: 1px solid #e9ecef;
    border-radius: 4px;
  }
  
  .sensor-selection-list {
    margin: 0.6rem 0;
    border: none;
    max-height: none;
    overflow-y: visible;
  }
  
  .sensor-selection-item {
    padding: 0.5rem 0.6rem;
    border-bottom: 1px solid #e9ecef;
    transition: background-color 0.2s ease;
  }
  
  .sensor-selection-item:hover {
    background-color: rgba(76, 175, 80, 0.08);
  }
  
  .sensor-selection-item.selected {
    background-color: rgba(76, 175, 80, 0.15);
  }
  
  .sensor-checkbox {
    display: flex;
    align-items: flex-start;
    gap: 0.4rem;
  }
  
  .sensor-icon {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    margin-top: 2px;
  }
  
  .sensor-selection-info {
    min-width: 0;
  }
  
  .sensor-selection-name {
    margin-bottom: 0.2rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .sensor-selection-details {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    font-size: 0.75rem;
  }
  
  .detail-item {
    background-color: #f5f5f5;
    border-radius: 3px;
    padding: 0.1rem 0.3rem;
    margin-right: 0;
  }
  
  .selected-preview {
    margin-top: 0.8rem;
    padding: 0.6rem;
  }
  
  .sensor-selection-header {
    padding: 0.5rem 0.6rem;
  }
  
  .batch-bind-modal {
    width: 90%;
    max-width: 600px;
  }
  
  @media (max-width: 768px) {
    .sensor-selection-details {
    flex-direction: column;
      gap: 0.2rem;
  }
  
    .sensor-filters {
      flex-direction: column;
      gap: 0.5rem;
  }
  
    .batch-bind-modal {
      width: 95%;
    }
  }
  
  @keyframes modal-appear {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  
  .sensor-bind-modal {
    padding: 0;
    border-radius: 8px;
    width: 90%;
    max-width: 550px;
    display: flex;
    flex-direction: column;
    max-height: 90vh;
    animation: modal-appear 0.3s ease-out;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.2);
    overflow: hidden;
  }
  
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid #e0e0e0;
    background-color: #f8f9fa;
  }
  
  .modal-title {
    margin: 0;
    font-size: 18px;
    color: #333;
    font-weight: 600;
  }
  
  .close-btn {
    background: transparent;
    border: none;
    font-size: 22px;
    line-height: 1;
    color: #666;
    cursor: pointer;
    padding: 0;
    margin: 0;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: color 0.15s;
  }
  
  .close-btn:hover {
    color: #333;
  }
  
  .modal-body {
    padding: 16px;
    overflow-y: auto;
    flex: 1;
  }
  
  .modal-desc {
    margin-bottom: 16px;
    color: #666;
  }
  
  .modal-desc p {
    margin: 0;
    font-size: 14px;
  }
  
  .field-name-highlight {
    font-weight: 600;
    color: #2e7d32;
  }
  
  .filter-bar {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
  }
  
  .search-box {
    flex: 2;
    position: relative;
  }
  
  .search-icon {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    color: #999;
    font-style: normal;
    font-size: 14px;
  }
  
  .search-box input {
    width: 100%;
    padding: 8px 8px 8px 30px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
    transition: border-color 0.15s;
  }
  
  .search-box input:focus {
    border-color: #4caf50;
    outline: none;
    box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.2);
  }
  
  .filter-box {
    flex: 1;
  }
  
  .filter-box select {
    width: 100%;
    padding: 8px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
    background-color: white;
    transition: border-color 0.15s;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23666' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 10px center;
    padding-right: 30px;
  }
  
  .filter-box select:focus {
    border-color: #4caf50;
    outline: none;
    box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.2);
  }
  
  .loading-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px;
    color: #666;
  }
  
  .loading-spinner {
    border: 3px solid rgba(0, 0, 0, 0.1);
    border-left-color: #4caf50;
    border-radius: 50%;
    width: 24px;
    height: 24px;
    animation: spin 1s linear infinite;
    margin-bottom: 12px;
  }
  
  .loading-spinner.small {
    width: 16px;
    height: 16px;
    border-width: 2px;
  }
  
  .error-state {
    color: #d32f2f;
    padding: 16px;
    text-align: center;
    background-color: #ffebee;
    border-radius: 4px;
    margin-bottom: 16px;
  }
  
  .empty-state {
    text-align: center;
    padding: 24px 16px;
    color: #666;
    background-color: #f5f5f5;
    border-radius: 4px;
  }
  
  .empty-actions {
    display: flex;
    justify-content: center;
    gap: 12px;
    margin-top: 16px;
  }
  
  .sensor-list-container {
    border: 1px solid #e0e0e0;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 16px;
  }
  
  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 12px;
    background-color: #f5f5f5;
    border-bottom: 1px solid #e0e0e0;
  }
  
  .select-all {
    display: flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    user-select: none;
    font-size: 14px;
    color: #555;
  }
  
  .select-all input[type="checkbox"] {
    cursor: pointer;
    width: 14px;
    height: 14px;
    accent-color: #4caf50;
  }
  
  .selection-info {
    font-size: 14px;
    color: #555;
  }
  
  .highlight {
    font-weight: 600;
    color: #2e7d32;
  }
  
  .sensor-list {
    max-height: 300px;
    overflow-y: auto;
  }
  
  .sensor-item {
    padding: 10px 12px;
    border-bottom: 1px solid #e0e0e0;
    cursor: pointer;
    transition: background-color 0.15s;
  }
  
  .sensor-item:last-child {
    border-bottom: none;
  }
  
  .sensor-item:hover {
    background-color: #f9f9f9;
  }
  
  .sensor-item.selected {
    background-color: #e8f5e9;
  }
  
  .sensor-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }
  
  .sensor-row input[type="checkbox"] {
    margin-top: 6px;
    cursor: pointer;
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    accent-color: #4caf50;
  }
  
  .sensor-icon {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  
  .type-temperature { background-color: #ff9800; }
  .type-humidity { background-color: #2196f3; }
  .type-light { background-color: #ffc107; }
  .type-soil { background-color: #795548; }
  .type-pressure { background-color: #9c27b0; }
  .type-wind { background-color: #00bcd4; }
  .type-rain { background-color: #3f51b5; }
  .type-other { background-color: #607d8b; }
  
  .sensor-main {
    flex: 1;
    min-width: 0;
  }
  
  .sensor-title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 6px;
  }
  
  .sensor-name {
    font-weight: 500;
    color: #333;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .sensor-type {
    font-size: 12px;
    color: #666;
    background-color: #f0f0f0;
    padding: 2px 6px;
    border-radius: 10px;
  }
  
  .sensor-status {
    font-size: 12px;
    padding: 2px 6px;
    border-radius: 10px;
    font-weight: 500;
  }
  
  .status-online {
    background-color: #e8f5e9;
    color: #2e7d32;
  }
  
  .status-offline {
    background-color: #ffebee;
    color: #c62828;
  }
  
  .status-maintenance {
    background-color: #fff8e1;
    color: #f57f17;
  }
  
  .status-fault {
    background-color: #ffebee;
    color: #c62828;
  }
  
  .sensor-details {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  
  .detail-tag {
    font-size: 12px;
    color: #666;
    background-color: #f5f5f5;
    padding: 2px 6px;
    border-radius: 3px;
    white-space: nowrap;
  }
  
  .battery {
    display: inline-block;
    width: 24px;
    height: 6px;
    background-color: #e0e0e0;
    border-radius: 3px;
    margin: 0 4px;
    overflow: hidden;
    vertical-align: middle;
  }
  
  .battery-bar {
    height: 100%;
    background-color: #4caf50;
    border-radius: 3px;
  }
  
  .selection-summary {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background-color: #e8f5e9;
    border-radius: 4px;
    margin-top: 16px;
  }
  
  .summary-icon {
    width: 24px;
    height: 24px;
    background-color: #4caf50;
    color: white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
  }
  
  .summary-text {
    flex: 1;
  }
  
  .summary-title {
    font-weight: 600;
    color: #2e7d32;
    margin-bottom: 4px;
  }
  
  .summary-desc {
    font-size: 13px;
    color: #388e3c;
  }
  
  .modal-footer {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background-color: #f8f9fa;
    border-top: 1px solid #e0e0e0;
  }
  
  .btn {
    border: none;
    padding: 8px 16px;
    font-size: 14px;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.15s;
    font-weight: 500;
  }
  
  .btn-cancel {
    background-color: transparent;
    color: #666;
  }
  
  .btn-cancel:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }
  
  .btn-confirm {
    background-color: #4caf50;
    color: white;
  }
  
  .btn-confirm:hover {
    background-color: #43a047;
  }
  
  .btn-confirm:disabled {
    background-color: #a5d6a7;
    cursor: not-allowed;
  }
  
  .btn-primary {
    background-color: #4caf50;
    color: white;
  }
  
  .btn-primary:hover {
    background-color: #43a047;
  }
  
  .btn-outline {
    background-color: transparent;
    border: 1px solid #4caf50;
    color: #4caf50;
  }
  
  .btn-outline:hover {
    background-color: rgba(76, 175, 80, 0.1);
  }
  
  .btn-sm {
    padding: 4px 10px;
    font-size: 12px;
  }
  
  .btn-icon {
    margin-right: 4px;
    font-style: normal;
  }
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  
  @keyframes modal-appear {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  
  @media (max-width: 768px) {
    .sensor-bind-modal {
      width: 95%;
      max-width: none;
    }
    
    .modal-header, .modal-body, .modal-footer {
      padding: 12px;
    }
    
    .filter-bar {
      flex-direction: column;
      gap: 8px;
    }
    
    .sensor-list {
      max-height: 250px;
    }
    
    .sensor-details {
      flex-direction: column;
      gap: 4px;
    }
  }
  
  .delete-confirm-modal {
    padding: 0;
    border-radius: 8px;
    width: 90%;
    max-width: 450px;
    display: flex;
    flex-direction: column;
    animation: modal-appear 0.3s ease-out;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.2);
    overflow: hidden;
  }
  
  .modal-body {
    padding: 16px;
    overflow-y: auto;
    flex: 1;
  }
  
  .confirm-icon {
    display: flex;
    justify-content: center;
    margin-bottom: 16px;
  }
  
  .warn-icon {
    font-size: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 70px;
    height: 70px;
    background-color: #fff3e0;
    border-radius: 50%;
    color: #ff9800;
  }
  
  .confirm-content {
    text-align: center;
  }
  
  .confirm-message {
    font-size: 16px;
    margin-bottom: 8px;
    color: #333;
  }
  
  .confirm-hint {
    font-size: 14px;
    color: #777;
    margin: 0;
  }
  
  .btn-danger {
    background-color: #f44336;
    color: white;
  }
  
  .btn-danger:hover {
    background-color: #d32f2f;
  }
  
  .btn-danger:disabled {
    background-color: #e57373;
    cursor: not-allowed;
  }
  
  .unbind-confirm-modal,
  .batch-unbind-modal {
    padding: 0;
    border-radius: 8px;
    width: 90%;
    max-width: 450px;
    display: flex;
    flex-direction: column;
    animation: modal-appear 0.3s ease-out;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.2);
    overflow: hidden;
  }
  
  .sensor-name-highlight {
    font-weight: 600;
    color: #2196f3;
  }
  </style>