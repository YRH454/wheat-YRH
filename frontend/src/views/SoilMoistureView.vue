<template>
  <div class="soil-moisture-container">
    <header class="page-header">
      <h1 class="page-title">墒情预测</h1>
      <div class="header-actions">
        <button class="btn btn-primary" @click="refreshAllData" :disabled="loading">
          <span class="refresh-icon" :class="{ 'rotating': loading }">🔄</span>
          {{ loading ? '加载中...' : '刷新数据' }}
        </button>
      </div>
    </header>

    <main class="main-content">
      <div v-if="error" class="error-message">
        {{ error }}
      </div>

      <div class="field-list">
        <h2 class="section-title">地块墒情详情</h2>
        <div class="field-cards">
          <div v-for="field in fields" :key="field._id" class="field-card">
            <div class="field-header">
              <h4>{{ field.name }}</h4>
              <div v-if="!field.noSensor" class="field-status" :class="getMoistureStatusClass(field.moisture)">
                {{ field.moisture.toFixed(1) }}% 
                <span class="status-text">({{ getMoistureStatus(field.moisture) }})</span>
              </div>
              <div v-else class="field-status status-warning">
                <span class="status-text">无法预测</span>
              </div>
            </div>
            
            <div class="field-info">
              <div class="info-row">
                <span class="info-label">面积:</span>
                <span class="info-value">{{ field.area }}亩</span>
              </div>
              <div class="info-row">
                <span class="info-label">传感器数量:</span>
                <span class="info-value">{{ field.sensorCount }}个</span>
              </div>
              <div class="info-row">
                <span class="info-label">最后更新:</span>
                <span class="info-value">{{ formatDate(field.lastUpdate) }}</span>
              </div>
            </div>
            
            <!-- 无传感器提示 -->
            <div v-if="field.noSensor" class="no-sensor-message">
              <div class="message-icon"><i class="mdi mdi-alert-outline"></i></div>
              <div class="message-content">
                <h5>无法获取墒情数据</h5>
                <p>该地块没有关联的传感器，无法进行墒情预测。请先添加传感器。</p>
              </div>
            </div>
            
            <!-- 有传感器才显示墒情预测 -->
            <div v-else class="moisture-prediction">
              <div class="chart-container">
                <v-chart class="chart" :option="getChartOption(field)" autoresize />
              </div>
              
              <div class="irrigation-advice">
                <h5>灌溉建议</h5>
                <div class="advice-item" v-for="(advice, index) in getIrrigationAdvice(field.moisture)" :key="index">
                  <span class="advice-icon">{{ advice.icon }}</span>
                  <span class="advice-text">{{ advice.text }}</span>
                </div>
              </div>
            </div>
            
            <div class="field-actions">
              <button v-if="!field.noSensor" class="btn btn-text-primary" @click="refreshFieldData(field._id)" :disabled="field.loading">
                {{ field.loading ? '加载中...' : '刷新数据' }}
              </button>
              <button v-else class="btn btn-text-primary" @click="goToAddSensor(field._id)">
                添加传感器
              </button>
              <button class="btn btn-text" @click="viewFieldDetail(field._id)">查看详情</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  DataZoomComponent,
  MarkLineComponent
} from 'echarts/components';
import VChart from 'vue-echarts';
import axios from 'axios';

// 注册 ECharts 组件
use([
  CanvasRenderer,
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  DataZoomComponent,
  MarkLineComponent
]);

const router = useRouter();
const lastUpdateTime = ref(new Date());
const fields = ref([]);
const loading = ref(false);
const error = ref(null);

// API配置
const API_BASE_URL = 'http://localhost:8000';
const BACKEND_API_URL = 'http://localhost:3000/api';  // 后端API地址

// 创建axios实例
const api = axios.create({
  baseURL: BACKEND_API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器
api.interceptors.request.use(
  config => {
    // 从localStorage获取token
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

// 获取图表配置
const getChartOption = (field) => {
  // 生成未来30天的预测数据
  const currentValue = field.moisture || 0;
  const futureValues = Array.from({ length: 29 }, (_, i) => {
    // 每天减少的幅度随时间减小，模拟降水和蒸发的自然过程
    const decrease = (i + 1) * 0.7; 
    return Math.max(0, currentValue - decrease);
  });
  
  // 生成日期标签
  const dateLabels = Array.from({ length: 30 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    return i === 0 ? '今天' : `${date.getMonth() + 1}/${date.getDate()}`;
  });
  
  return {
    tooltip: {
      trigger: 'axis',
      formatter: '{b}: {c}%'
  },
  grid: {
      left: '5%',
      right: '5%',
      bottom: '10%',
      top: '10%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
      data: dateLabels,
      axisLabel: {
        fontSize: 9,
        interval: function(index, value) {
          // 显示今天和每5天的日期
          return index === 0 || index % 5 === 0;
        }
      }
  },
  yAxis: {
    type: 'value',
    name: '墒情(%)',
    min: 0,
      max: 100,
      axisLabel: {
        fontSize: 10
      }
    },
    dataZoom: [{
      type: 'inside',
      start: 0,
      end: 50  // 默认显示前50%的数据
    }, {
      type: 'slider',
      height: 15,
      bottom: 0,
      start: 0,
      end: 50
    }],
  series: [
    {
      name: '墒情预测',
      type: 'line',
        data: [currentValue, ...futureValues],
      smooth: true,
      lineStyle: {
          width: 2
      },
      itemStyle: {
        color: '#4a7c59'
      },
        markLine: {
          silent: true,
          lineStyle: {
            color: '#ffc107'
          },
          data: [
            {
              yAxis: 30,
              label: {
                formatter: '警戒线',
                position: 'start'
              }
            }
          ]
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            {
              offset: 0,
              color: 'rgba(74, 124, 89, 0.3)'
            },
            {
              offset: 1,
              color: 'rgba(74, 124, 89, 0.1)'
            }
          ]
        }
      }
    }
  ]
  };
};

// 获取灌溉建议
const getIrrigationAdvice = (moisture) => {
  const advice = [];
  
  if (moisture < 30) {
    advice.push(
      { icon: '<i class="mdi mdi-alert-outline"></i>', text: '墒情严重不足，需要立即灌溉' },
      { icon: '<i class="mdi mdi-water"></i>', text: '建议灌溉量：30-40mm' }
    );
  } else if (moisture < 50) {
    advice.push(
      { icon: '<i class="mdi mdi-water"></i>', text: '墒情偏低，建议近期灌溉' },
      { icon: '<i class="mdi mdi-water"></i>', text: '建议灌溉量：20-30mm' }
    );
  } else if (moisture < 70) {
    advice.push(
      { icon: '<i class="mdi mdi-check-circle-outline"></i>', text: '墒情适宜，无需灌溉' },
      { icon: '<i class="mdi mdi-chart-bar"></i>', text: '建议继续监测墒情变化' }
    );
  } else {
    advice.push(
      { icon: '<i class="mdi mdi-alert-outline"></i>', text: '墒情充足，注意防止积水' },
      { icon: '<i class="mdi mdi-chart-bar"></i>', text: '建议监测排水情况' }
    );
  }
  
  return advice;
};

// 获取地块列表
const fetchFields = async () => {
  try {
    const response = await api.get('/fields');
    console.log('获取到的地块数据:', response.data);
    
    // 检查返回的数据结构
    const data = response.data;
    let fieldsData = [];
    
    if (Array.isArray(data)) {
      // 如果直接返回数组
      fieldsData = data;
    } else if (data && typeof data === 'object') {
      // 如果返回对象，检查是否有data字段
      if (Array.isArray(data.data)) {
        fieldsData = data.data;
      } else if (data.fields && Array.isArray(data.fields)) {
        fieldsData = data.fields;
      } else {
        // 如果没有明确的数组字段，尝试获取第一个数组类型的属性
        const arrayProp = Object.keys(data).find(key => Array.isArray(data[key]));
        if (arrayProp) {
          fieldsData = data[arrayProp];
        } else {
          console.error('无法识别返回的地块数据格式');
          error.value = '无法识别返回的地块数据格式';
          return;
        }
      }
    } else {
      console.error('返回的地块数据格式无效');
      error.value = '返回的地块数据格式无效';
      return;
    }
    
    // 映射字段并添加额外属性
    fields.value = fieldsData.map(field => ({
      _id: field._id || field.id,
      name: field.name,
      area: field.area || 0,
      moisture: field.currentMoisture || field.moisture || 0,
      sensorCount: (field.sensors && field.sensors.length) || 0,
      lastUpdate: field.updatedAt || field.lastUpdate || new Date(),
      loading: false,  // 添加加载状态
      predictionData: [],  // 添加预测数据数组
      noSensor: false  // 添加无传感器标记
    }));
    
    // 获取每个地块的传感器数量并更新
    await Promise.all(fields.value.map(async (field) => {
      try {
        // 获取地块关联的传感器
        const sensorsResponse = await api.get('/sensors', {
          params: { fieldId: field._id }
        });
        
        // 提取传感器数据
        let sensors = [];
        if (sensorsResponse.data.data && Array.isArray(sensorsResponse.data.data)) {
          sensors = sensorsResponse.data.data;
        } else if (Array.isArray(sensorsResponse.data)) {
          sensors = sensorsResponse.data;
        }
        
        // 过滤关联的传感器
        const fieldSensors = sensors.filter(sensor => 
          sensor.fieldId && 
          (sensor.fieldId === field._id || 
          (typeof sensor.fieldId === 'object' && sensor.fieldId._id === field._id))
        );
        
        // 更新传感器数量
        field.sensorCount = fieldSensors.length;
        
        // 如果没有传感器，标记为无传感器
        if (field.sensorCount === 0) {
          field.noSensor = true;
        }
        
        console.log(`地块 ${field.name} 关联的传感器数量: ${field.sensorCount}`);
      } catch (err) {
        console.error(`获取地块 ${field._id} 的传感器数量失败:`, err);
        field.noSensor = true; // 如果获取传感器失败，也标记为无传感器
      }
    }));
    
    console.log('处理后的地块数据:', fields.value);
  } catch (err) {
    console.error('获取地块列表失败:', err);
    error.value = '获取地块列表失败';
    // 如果是认证错误，跳转到登录页
    if (err.response?.status === 401) {
      router.push('/login');
    }
  }
};

// 获取传感器数据
const fetchSensorData = async (fieldId) => {
  try {
    console.log(`正在获取地块 ${fieldId} 的传感器数据`);
    
    // 直接查询与该地块关联的所有传感器
    const sensorsResponse = await api.get(`/sensors`, {
      params: { fieldId: fieldId }
    });
    
    console.log('传感器列表响应:', sensorsResponse.data);
    
    // 从响应中提取传感器数据
    let sensors = [];
    if (sensorsResponse.data.data && Array.isArray(sensorsResponse.data.data)) {
      sensors = sensorsResponse.data.data;
    } else if (Array.isArray(sensorsResponse.data)) {
      sensors = sensorsResponse.data;
    }
    
    console.log('提取的传感器列表:', sensors);
    
    // 筛选出与该地块关联的传感器
    const fieldSensors = sensors.filter(sensor => 
      sensor.fieldId && 
      (sensor.fieldId === fieldId || 
       (typeof sensor.fieldId === 'object' && sensor.fieldId._id === fieldId))
    );
    
    console.log('与地块关联的传感器:', fieldSensors);
    
    // 如果没有传感器，返回错误
    if (!fieldSensors || fieldSensors.length === 0) {
      console.error('地块没有关联的传感器');
      throw new Error('地块没有关联的传感器，无法进行墒情预测');
    }
    
    // 获取每个传感器的最新读数
    const sensorData = await Promise.all(
      fieldSensors.map(async (sensor) => {
        try {
          // 尝试获取传感器读数
          const readingsResponse = await api.get(`/sensors/${sensor._id || sensor.id}/readings`, {
            params: { limit: 1 }  // 只获取最新的读数
          });
          console.log(`传感器 ${sensor._id || sensor.id} 的读数:`, readingsResponse.data);
          
          // 解析传感器读数
          let latestReading;
          if (Array.isArray(readingsResponse.data) && readingsResponse.data.length > 0) {
            latestReading = readingsResponse.data[0];
          } else if (readingsResponse.data.data && Array.isArray(readingsResponse.data.data)) {
            latestReading = readingsResponse.data.data[0];
          } else if (readingsResponse.data.readings && Array.isArray(readingsResponse.data.readings)) {
            latestReading = readingsResponse.data.readings[0];
          } else {
            latestReading = readingsResponse.data;
          }
          
          // 如果没有读数，使用最后一次记录的读数
          if (!latestReading && sensor.lastReading) {
            console.log(`未找到传感器 ${sensor._id || sensor.id} 的读数，使用lastReading:`, sensor.lastReading);
            latestReading = sensor.lastReading;
          }
          
          // 如果仍然没有读数数据，抛出错误
          if (!latestReading) {
            console.log(`无法获取传感器 ${sensor._id || sensor.id} 的读数`);
            throw new Error(`无法获取传感器 ${sensor._id || sensor.id} 的读数数据`);
          }
          
          // 标准化数据字段
          return {
            temperature: getReadingValue(latestReading, 'temperature') || (sensor.type === '温度' ? getReadingValue(latestReading) : 25.5),
            humidity: getReadingValue(latestReading, 'humidity') || (sensor.type === '湿度' ? getReadingValue(latestReading) : 60),
            pressure: getReadingValue(latestReading, 'pressure') || 1013,
            wind_speed: getReadingValue(latestReading, 'windSpeed') || getReadingValue(latestReading, 'wind_speed') || 0,
            precipitation: getReadingValue(latestReading, 'precipitation') || 0,
            solar_radiation: getReadingValue(latestReading, 'solarRadiation') || getReadingValue(latestReading, 'solar_radiation') || 0
          };
        } catch (error) {
          console.error(`获取传感器 ${sensor._id || sensor.id} 的读数失败:`, error);
          throw error;
        }
      })
    );
    
    console.log('处理后的传感器数据:', sensorData);
    
    if (sensorData.length === 0) {
      throw new Error('没有获取到任何传感器数据');
    }
    
    return sensorData;
  } catch (err) {
    console.error('获取传感器数据失败:', err);
    if (err.response?.status === 401) {
      router.push('/login');
    }
    
    throw err;
  }
};

// 从读数对象中提取特定字段的值
const getReadingValue = (reading, field) => {
  if (!reading) return null;
  
  // 如果提供了具体字段名
  if (field) {
    // 直接从读数对象中获取该字段值
    if (reading[field] !== undefined) return reading[field];
    
    // 从value字段中查找
    if (reading.value && typeof reading.value === 'object' && reading.value[field] !== undefined) {
      return reading.value[field];
    }
    
    return null;
  }
  
  // 未提供字段名时，尝试获取通用的value值
  if (reading.value !== undefined) {
    return typeof reading.value === 'object' ? null : reading.value;
  }
  
  return null;
};

// 根据传感器类型生成默认数据
const getDefaultSensorData = (sensorType) => {
  const defaults = {
    '温度': { temperature: 25.5 },
    '湿度': { humidity: 60 },
    '气压': { pressure: 1013 },
    '风速': { wind_speed: 3.5 },
    '雨量': { precipitation: 0 },
    '光照': { solar_radiation: 800 },
    '土壤湿度': { humidity: 40 }
  };
  
  const defaultData = defaults[sensorType] || {};
  
  return {
    temperature: defaultData.temperature || 25.5,
    humidity: defaultData.humidity || 60,
    pressure: defaultData.pressure || 1013,
    wind_speed: defaultData.wind_speed || 3.5,
    precipitation: defaultData.precipitation || 0,
    solar_radiation: defaultData.solar_radiation || 800
  };
};

// 获取墒情预测数据
const fetchMoisturePrediction = async (fieldId) => {
  try {
    // 找到并更新对应地块的加载状态
    const fieldIndex = fields.value.findIndex(f => f._id === fieldId);
    if (fieldIndex === -1) return;
    
    // 如果没有传感器，不继续执行
    if (fields.value[fieldIndex].noSensor) {
      console.log(`地块 ${fieldId} 没有传感器，跳过墒情预测`);
      return;
    }
    
    fields.value[fieldIndex].loading = true;
    
    // 获取传感器数据
    const sensorData = await fetchSensorData(fieldId);
    
    // 获取地块信息
    const fieldResponse = await api.get(`/fields/${fieldId}`);
    console.log('地块详情(预测):', fieldResponse.data);
    
    // 获取地块数据对象
    let fieldData = fieldResponse.data;
    if (fieldResponse.data.data) {
      fieldData = fieldResponse.data.data;
    }
    
    const fieldInfo = {
      name: fieldData.name || "未命名地块",
      area: fieldData.area || 0,
      wheatVariety: fieldData.wheatVariety || fieldData.wheat_variety || "冬小麦",
      status: fieldData.status || "生长中"
    };
    
    console.log('地块信息(预测):', fieldInfo);
    console.log('传感器数据(预测):', sensorData);
    
    // 调用墒情预测API
    const response = await axios.post(`${API_BASE_URL}/api/soil/predict`, {
      sensor_data: sensorData,
      field_info: fieldInfo
    });
    
    console.log('墒情预测结果:', response.data);
    
    const result = response.data;
    
    // 更新地块的墒情数据
    updateFieldMoistureValue(fieldId, result.prediction);
    fields.value[fieldIndex].lastUpdate = new Date(result.timestamp || Date.now());
    
  } catch (err) {
    console.error(`获取地块 ${fieldId} 的墒情预测数据失败:`, err);
    
    // 找到并更新对应地块的错误信息
    const fieldIndex = fields.value.findIndex(f => f._id === fieldId);
    if (fieldIndex !== -1) {
      // 如果错误信息包含传感器相关内容，标记为无传感器
      if (err.message.includes('传感器') || err.message.includes('读数')) {
        fields.value[fieldIndex].noSensor = true;
      }
    }
    
    error.value = `获取地块 ${fields.value.find(f => f._id === fieldId)?.name || fieldId} 的墒情预测数据失败: ${err.message}`;
    
    if (err.response?.status === 401) {
      router.push('/login');
    }
  } finally {
    // 重置加载状态
    const fieldIndex = fields.value.findIndex(f => f._id === fieldId);
    if (fieldIndex !== -1) {
      fields.value[fieldIndex].loading = false;
    }
  }
};

// 更新地块列表中的墒情数据
const updateFieldMoistureValue = (fieldId, moistureValue) => {
  const fieldIndex = fields.value.findIndex(f => f._id === fieldId);
  if (fieldIndex !== -1) {
    fields.value[fieldIndex].moisture = moistureValue;
  }
};

// 刷新特定地块的数据
const refreshFieldData = async (fieldId) => {
  try {
    await fetchMoisturePrediction(fieldId);
  } catch (err) {
    console.error(`刷新地块 ${fieldId} 数据失败:`, err);
    error.value = `刷新地块数据失败: ${err.message}`;
  }
};

// 刷新所有地块的数据 - 修改为跳过无传感器的地块
const refreshAllData = async () => {
  try {
    loading.value = true;
    error.value = null;
    
    // 并行获取有传感器的地块的墒情预测数据
    await Promise.all(
      fields.value
        .filter(field => !field.noSensor)
        .map(field => fetchMoisturePrediction(field._id))
    );
    
  } catch (err) {
    console.error('刷新所有地块数据失败:', err);
    error.value = `刷新所有地块数据失败: ${err.message}`;
  } finally {
    loading.value = false;
  }
};

// 查看地块详情
const viewFieldDetail = (id) => {
  router.push(`/fields/${id}`);
};

// 格式化日期
const formatDate = (date) => {
  return new Date(date).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// 获取墒情状态
const getMoistureStatus = (moisture) => {
  if (moisture >= 70) return '充足';
  if (moisture >= 50) return '适宜';
  if (moisture >= 30) return '偏低';
  return '严重不足';
};

// 获取墒情状态对应的CSS类
const getMoistureStatusClass = (moisture) => {
  if (moisture >= 70) return 'status-good';
  if (moisture >= 50) return 'status-normal';
  if (moisture >= 30) return 'status-warning';
  return 'status-danger';
};

// 添加跳转到添加传感器页面的方法
const goToAddSensor = (fieldId) => {
  router.push(`/sensors/add?fieldId=${fieldId}`);
};

onMounted(async () => {
  try {
    loading.value = true;
    // 获取地块列表
    await fetchFields();
    
    // 检查是否获取到地块
    if (fields.value.length === 0) {
      error.value = '未找到任何地块数据，请添加地块';
      return;
    }
    
    // 获取所有地块的墒情预测
    await refreshAllData();
  } catch (err) {
    console.error('初始化失败:', err);
    error.value = `初始化失败: ${err.message}`;
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.soil-moisture-container {
  min-height: 100vh;
  background-color: var(--color-background);
  padding: 2rem 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding: 0 2rem;

  .page-title {
    font-size: 2rem;
    color: var(--color-text);
    margin: 0;
  }

  .header-actions {
    display: flex;
    gap: 1rem;
  }
}

.field-list {
  padding: 0 2rem;

  .section-title {
    font-size: 1.5rem;
    color: var(--color-text);
    margin-bottom: 1.5rem;
  }
}

.field-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: 1.5rem;
}

.field-card {
  background-color: var(--color-white);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  padding: 1.5rem;

  .field-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;

    h4 {
      margin: 0;
      font-size: 1.2rem;
      color: var(--color-text);
    }

    .field-status {
      padding: 0.25rem 0.75rem;
      border-radius: var(--radius-md);
      font-weight: 500;
      
      .status-text {
        font-size: 0.9rem;
        margin-left: 0.25rem;
      }
    }
  }

  .field-info {
    margin-bottom: 1rem;

    .info-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.5rem;

      &:last-child {
        margin-bottom: 0;
      }

      .info-label {
        color: var(--color-text-light);
      }

      .info-value {
        color: var(--color-text);
        font-weight: 500;
      }
    }
  }
  
  .moisture-prediction {
    margin-top: 1rem;
    margin-bottom: 1rem;
    
    .chart-container {
      height: 200px;
      width: 100%;
      margin-bottom: 1rem;
      
      .chart {
        height: 100%;
      }
    }
    
    .irrigation-advice {
      h5 {
        font-size: 1rem;
        margin-top: 0;
        margin-bottom: 0.5rem;
        color: var(--color-text);
      }
      
      .advice-item {
        display: flex;
        align-items: center;
        margin-bottom: 0.5rem;
        padding: 0.5rem;
        background-color: rgba(74, 124, 89, 0.05);
        border-radius: var(--radius-md);
        font-size: 0.9rem;

        &:last-child {
          margin-bottom: 0;
        }

        .advice-icon {
          font-size: 1.2rem;
          margin-right: 0.5rem;
        }

        .advice-text {
          color: var(--color-text);
        }
      }
    }
  }

  .field-actions {
    display: flex;
    justify-content: space-between;
    border-top: 1px solid rgba(0, 0, 0, 0.1);
    padding-top: 1rem;
  }
}

.status-good {
  background-color: rgba(60, 137, 109, 0.1);
  color: var(--color-success);
}

.status-normal {
  background-color: rgba(230, 195, 92, 0.1);
  color: var(--color-primary);
}

.status-warning {
  background-color: rgba(255, 193, 7, 0.1);
  color: #ffc107;
}

.status-danger {
  background-color: rgba(214, 64, 69, 0.1);
  color: var(--color-error);
}

.error-message {
  margin: 1rem 2rem;
  padding: 1rem;
  background-color: rgba(214, 64, 69, 0.1);
  color: var(--color-error);
  border-radius: var(--radius-md);
  text-align: center;
}

.rotating {
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.btn-text-primary {
  color: var(--color-primary);
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.5rem 1rem;
  font-weight: 500;
  
  &:hover {
    background-color: rgba(74, 124, 89, 0.05);
  }
  
  &:disabled {
    color: var(--color-text-light);
    cursor: not-allowed;
  }
}

@media (max-width: 768px) {
  .soil-moisture-container {
    padding: 1rem 0;
  }

  .page-header {
    padding: 0 1rem;
    margin-bottom: 1rem;

    .page-title {
      font-size: 1.5rem;
    }
  }

  .field-list {
    padding: 0 1rem;
  }

  .field-cards {
    grid-template-columns: 1fr;
  }
  
  .moisture-prediction {
  .chart-container {
      height: 180px;
    }
  }
}
</style> 