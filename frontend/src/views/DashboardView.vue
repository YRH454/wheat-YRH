<template>
  <div class="dashboard-container">
    <main class="dashboard-main">
      <div class="container">
        <div class="welcome-section">
          <div class="welcome-header">
            <div class="welcome-text">
              <h2 class="welcome-title">欢迎回来，{{ user.username }}！</h2>
              <p class="welcome-subtitle">今天是个适合种植小麦的好日子</p>
            </div>
            <div class="weather-info">
              <div class="weather-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 2v2"></path>
                  <path d="M12 20v2"></path>
                  <path d="m4.93 4.93 1.41 1.41"></path>
                  <path d="m17.66 17.66 1.41 1.41"></path>
                  <path d="M2 12h2"></path>
                  <path d="M20 12h2"></path>
                  <path d="m6.34 17.66-1.41 1.41"></path>
                  <path d="m19.07 4.93-1.41 1.41"></path>
                  <circle cx="12" cy="12" r="5"></circle>
                </svg>
              </div>
              <div class="weather-details">
                <p class="weather-temp">24°C</p>
                <p class="weather-desc">晴朗 | <span class="weather-advice">适合小麦生长</span></p>
              </div>
            </div>
          </div>
        </div>
        
        <div class="dashboard-cards">
          <div class="dashboard-card growth-card">
            <div class="card-header">
              <div class="card-title-section">
                <div class="card-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2v8"></path>
                    <path d="m4.93 10.93 1.41 1.41"></path>
                    <path d="M2 18h2"></path>
                    <path d="M20 18h2"></path>
                    <path d="m19.07 10.93-1.41 1.41"></path>
                    <path d="M22 22H2"></path>
                    <path d="M12 10v12"></path>
                    <path d="m8 16 4-4 4 4"></path>
                  </svg>
                </div>
                <h3 class="card-title">生长状态</h3>
              </div>
            </div>
            
            <div class="card-content">
              <div v-if="fields.length === 0" class="no-data">
                <p>暂无种植地块数据</p>
              </div>
              <div v-else>
                <div class="card-stats">
                  <div class="stat-item">
                    <div class="stat-label">地块总数</div>
                    <div class="stat-value">{{ fields.length }}</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-label">平均完成度</div>
                    <div class="stat-value">{{ averageGrowthPercentage }}%</div>
                  </div>
                </div>
                
                <div class="chart-wrapper">
                  <v-chart class="chart" :option="growthChartOption" autoresize />
                </div>
              </div>
            </div>
          </div>
          
          <!-- 我的地块卡片 -->
          <div class="dashboard-card fields-list-card">
            <div class="card-header">
              <div class="card-title-section">
                <div class="card-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 3a2 2 0 0 0-2 2"></path>
                    <path d="M19 3a2 2 0 0 1 2 2"></path>
                    <path d="M21 19a2 2 0 0 1-2 2"></path>
                    <path d="M5 21a2 2 0 0 1-2-2"></path>
                    <path d="M9 3h6"></path>
                    <path d="M3 9v6"></path>
                    <path d="M21 9v6"></path>
                    <path d="M9 21h6"></path>
                    <path d="M12 12h.01"></path>
                  </svg>
                </div>
                <h3 class="card-title">我的地块</h3>
              </div>
              <router-link to="/fields" class="btn-view-all">
                查看全部
              </router-link>
            </div>
            
            <div class="card-content">
              <div v-if="loading" class="loading-container">
                <div class="loading-spinner"></div>
                <p>加载中...</p>
              </div>
              
              <div v-else-if="error" class="error-container">
                <p class="error-message">{{ error }}</p>
                <button @click="fetchFields" class="btn btn-secondary">重试</button>
              </div>
              
              <div v-else-if="fields.length === 0" class="empty-container">
                <p>您还没有添加任何小麦地块</p>
                <router-link to="/fields/new" class="btn btn-primary mt-3">添加新地块</router-link>
              </div>
              
              <div v-else>
                <div class="card-stats">
                  <div class="stat-item">
                    <div class="stat-label">总地块数</div>
                    <div class="stat-value">{{ fields.length }}</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-label">总面积</div>
                    <div class="stat-value">{{ fieldStatistics.totalArea }} 亩</div>
                  </div>
                </div>
                
                <div class="chart-wrapper">
                  <v-chart class="chart" :option="fieldAreaChartOption" autoresize />
                </div>
              </div>
            </div>
          </div>
          
          <!-- 地块统计卡片 -->
          <div class="dashboard-card fields-card">
            <div class="card-header">
              <div class="card-title-section">
                <div class="card-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 3h18v18H3z"></path>
                    <path d="M21 9H3"></path>
                    <path d="M21 15H3"></path>
                    <path d="M9 21V3"></path>
                    <path d="M15 21V3"></path>
                  </svg>
                </div>
                <h3 class="card-title">地块统计</h3>
              </div>
            </div>
            
            <div class="card-content">
              <div class="card-stats">
                <div class="stat-item">
                  <div class="stat-label">总地块数</div>
                  <div class="stat-value">{{ fieldStatistics.total }}</div>
                </div>
                <div class="stat-item">
                  <div class="stat-label">总种植面积</div>
                  <div class="stat-value">{{ fieldStatistics.totalArea }} 亩</div>
                </div>
              </div>
              
              <div class="chart-wrapper">
                <v-chart class="chart" :option="fieldStatusChartOption" autoresize />
              </div>
            </div>
          </div>
          
          <!-- 传感器统计卡片 -->
          <div class="dashboard-card sensors-card">
            <div class="card-header">
              <div class="card-title-section">
                <div class="card-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
                  </svg>
                </div>
                <h3 class="card-title">传感器统计</h3>
              </div>
            </div>
            
            <div class="card-content">
              <div class="card-stats">
                <div class="stat-item">
                  <div class="stat-label">传感器总数</div>
                  <div class="stat-value">{{ sensorStatistics.total }}</div>
                </div>
                <div class="stat-item">
                  <div class="stat-label">在线传感器</div>
                  <div class="stat-value">{{ sensorStatistics.online }} <span class="stat-percent">({{ sensorStatistics.onlinePercent }}%)</span></div>
                </div>
              </div>
              
              <div class="chart-wrapper">
                <v-chart class="chart" :option="sensorTypeChartOption" autoresize />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
    
    <footer class="dashboard-footer">
      <div class="container">
        <p>© 2025 小麦种植管理系统 | 专注于提供高效的小麦种植解决方案</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { fieldAPI, sensorAPI } from '@/services/api';
import gsap from 'gsap';
// 导入ECharts组件
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { BarChart, PieChart, LineChart, GaugeChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent, TitleComponent } from 'echarts/components';
import VChart from 'vue-echarts';

// 注册必要的ECharts组件
use([
  CanvasRenderer,
  BarChart,
  PieChart,
  LineChart,
  GaugeChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent
]);

const router = useRouter();
const showUserDropdown = ref(false);
const fields = ref([]);
const sensors = ref([]);
const loading = ref(true);
const error = ref('');

// 用户信息
const user = reactive({
  username: '农民小王',
  email: 'farmer@example.com'
});

// 地块统计信息
const fieldStatistics = reactive({
  total: 0,
  totalArea: 0,
  statusCount: {}
});

// 传感器统计信息
const sensorStatistics = reactive({
  total: 0,
  online: 0,
  onlinePercent: 0,
  typeCount: {}
});

// 为不同状态准备颜色
const statusColors = {
  '准备中': '#e6c35c',
  '种植中': '#4a7c59',
  '生长中': '#3c896d',
  '收获中': '#a44a3f',
  '已收获': '#666666',
  '休耕中': '#d64045',
  '未知': '#adb5bd'
};

// 为不同类型准备颜色
const typeColors = {
  '温度': '#ff6b6b',
  '湿度': '#4dabf7',
  '光照': '#ffd43b',
  '土壤湿度': '#9c7b4a',
  '气压': '#748ffc',
  '风速': '#69db7c',
  '雨量': '#74c0fc',
  '其他': '#adb5bd'
};

// 获取状态对应的颜色
const getStatusColor = (status) => {
  return statusColors[status] || '#adb5bd';
};

// 获取传感器类型对应的颜色
const getSensorTypeColor = (type) => {
  return typeColors[type] || '#adb5bd';
};

// 获取地块列表
const fetchFields = async () => {
  loading.value = true;
  error.value = '';
  
  try {
    const response = await fieldAPI.getFields();
    fields.value = response.data.data;
    
    // 计算地块统计数据
    calculateFieldStatistics();
  } catch (err) {
    console.error('获取地块失败:', err);
    error.value = err.response?.data?.message || '获取地块失败，请稍后再试';
  } finally {
    loading.value = false;
  }
};

// 获取传感器列表
const fetchSensors = async () => {
  try {
    const response = await sensorAPI.getAllSensors();
    
    if (response.data && response.data.data) {
      sensors.value = response.data.data;
    } else if (Array.isArray(response.data)) {
      sensors.value = response.data;
    } else {
      sensors.value = [];
      console.error('获取传感器数据格式错误');
    }
    
    // 计算传感器统计数据
    calculateSensorStatistics();
  } catch (err) {
    console.error('获取传感器失败:', err);
  }
};

// 计算地块统计数据
const calculateFieldStatistics = () => {
  const stats = {
    total: fields.value.length,
    totalArea: 0,
    statusCount: {}
  };
  
  fields.value.forEach(field => {
    // 累加面积
    stats.totalArea += parseFloat(field.area || 0);
    
    // 统计不同状态的地块数量
    const status = field.status || '未知';
    stats.statusCount[status] = (stats.statusCount[status] || 0) + 1;
  });
  
  // 四舍五入总面积到一位小数
  stats.totalArea = Math.round(stats.totalArea * 10) / 10;
  
  // 更新统计数据
  Object.assign(fieldStatistics, stats);
};

// 计算传感器统计数据
const calculateSensorStatistics = () => {
  const stats = {
    total: sensors.value.length,
    online: 0,
    onlinePercent: 0,
    typeCount: {}
  };
  
  sensors.value.forEach(sensor => {
    // 统计在线传感器数量
    if (sensor.status === '在线') {
      stats.online++;
    }
    
    // 统计不同类型的传感器数量
    const type = sensor.type || '其他';
    stats.typeCount[type] = (stats.typeCount[type] || 0) + 1;
  });
  
  // 计算在线传感器百分比
  stats.onlinePercent = stats.total ? Math.round((stats.online / stats.total) * 100) : 0;
  
  // 更新统计数据
  Object.assign(sensorStatistics, stats);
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
    '已收获': 'status-harvested',
    '休耕中': 'status-fallow'
  };
  
  return statusMap[status] || 'status-default';
};

// 查看地块详情
const viewFieldDetail = (id) => {
  router.push(`/fields/${id}`);
};

// 跳转到地块列表页
const goToFields = () => {
  router.push('/fields');
};

// 切换用户下拉菜单
const toggleUserDropdown = () => {
  showUserDropdown.value = !showUserDropdown.value;
};

// 退出登录
const logout = () => {
  // 清除本地存储的用户信息和token
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  
  // 跳转到登录页
  router.push('/');
};

// 主要地块（生长中优先）
const mainField = computed(() => {
  if (!fields.value || fields.value.length === 0) return null;
  
  // 优先选择状态为"生长中"的地块
  const growingField = fields.value.find(field => field.status === '生长中');
  if (growingField) return growingField;
  
  // 其次选择状态为"种植中"的地块
  const plantingField = fields.value.find(field => field.status === '种植中');
  if (plantingField) return plantingField;
  
  // 最后选择第一个有种植日期和预计收获日期的地块
  return fields.value.find(field => field.plantingDate && field.expectedHarvestDate) || fields.value[0];
});

// 生长状态信息
const growthStatus = computed(() => {
  if (!mainField.value) {
    return { stage: '无数据', percentage: 0, daysRemaining: 0 };
  }
  
  const field = mainField.value;
  const now = new Date();
  
  // 如果没有种植日期或预计收获日期，返回默认值
  if (!field.plantingDate || !field.expectedHarvestDate) {
    return { stage: '数据不完整', percentage: 0, daysRemaining: 0 };
  }
  
  const plantingDate = new Date(field.plantingDate);
  const harvestDate = new Date(field.expectedHarvestDate);
  
  // 计算总生长天数和已生长天数
  const totalGrowthDays = Math.round((harvestDate - plantingDate) / (1000 * 60 * 60 * 24));
  const daysGrown = Math.round((now - plantingDate) / (1000 * 60 * 60 * 24));
  const daysRemaining = Math.max(0, Math.round((harvestDate - now) / (1000 * 60 * 60 * 24)));
  
  // 如果已经超过了预计收获日期
  if (now > harvestDate) {
    return { stage: '已超过预计收获期', percentage: 100, daysRemaining: 0 };
  }
  
  // 如果还未到种植日期
  if (now < plantingDate) {
    return { stage: '未开始种植', percentage: 0, daysRemaining: totalGrowthDays };
  }
  
  // 计算生长百分比
  const percentage = Math.min(100, Math.round((daysGrown / totalGrowthDays) * 100));
  
  // 根据百分比确定生长阶段
  let stage = '';
  if (percentage < 20) {
    stage = '出苗期';
  } else if (percentage < 40) {
    stage = '分蘖期';
  } else if (percentage < 60) {
    stage = '拔节期';
  } else if (percentage < 75) {
    stage = '抽穗期';
  } else if (percentage < 90) {
    stage = '灌浆期';
  } else {
    stage = '成熟期';
  }
  
  return { stage, percentage, daysRemaining };
});

// 减少重新计算的频率，只在字段数据变化时更新
const growthChartData = computed(() => {
  if (!fields.value || fields.value.length === 0) return [];
  
  // 限制最大地块数量，避免过多数据导致渲染慢
  const maxFields = 10;
  const filteredFields = fields.value.slice(0, maxFields);
  
  return filteredFields.map(field => {
    // 计算生长百分比
    const growthData = calculateGrowthData(field);
    return {
      name: field.name,
      value: growthData.percentage,
      status: field.status,
      stage: growthData.stage
    };
  }).sort((a, b) => b.value - a.value); // 按照百分比从高到低排序
});

// 计算平均生长完成度
const averageGrowthPercentage = computed(() => {
  if (!growthChartData.value || growthChartData.value.length === 0) return 0;
  
  const total = growthChartData.value.reduce((sum, item) => sum + item.value, 0);
  return Math.round(total / growthChartData.value.length);
});

// 计算单个地块的生长数据
const calculateGrowthData = (field) => {
  const now = new Date();
  
  // 如果没有种植日期或预计收获日期，返回默认值
  if (!field.plantingDate || !field.expectedHarvestDate) {
    return { stage: '数据不完整', percentage: 0, daysRemaining: 0 };
  }
  
  const plantingDate = new Date(field.plantingDate);
  const harvestDate = new Date(field.expectedHarvestDate);
  
  // 计算总生长天数和已生长天数
  const totalGrowthDays = Math.round((harvestDate - plantingDate) / (1000 * 60 * 60 * 24));
  const daysGrown = Math.round((now - plantingDate) / (1000 * 60 * 60 * 24));
  const daysRemaining = Math.max(0, Math.round((harvestDate - now) / (1000 * 60 * 60 * 24)));
  
  // 如果已经超过了预计收获日期
  if (now > harvestDate) {
    return { stage: '已超过预计收获期', percentage: 100, daysRemaining: 0 };
  }
  
  // 如果还未到种植日期
  if (now < plantingDate) {
    return { stage: '未开始种植', percentage: 0, daysRemaining: totalGrowthDays };
  }
  
  // 计算生长百分比
  const percentage = Math.min(100, Math.round((daysGrown / totalGrowthDays) * 100));
  
  // 根据百分比确定生长阶段
  let stage = '';
  if (percentage < 20) {
    stage = '出苗期';
  } else if (percentage < 40) {
    stage = '分蘖期';
  } else if (percentage < 60) {
    stage = '拔节期';
  } else if (percentage < 75) {
    stage = '抽穗期';
  } else if (percentage < 90) {
    stage = '灌浆期';
  } else {
    stage = '成熟期';
  }
  
  return { stage, percentage, daysRemaining };
};

// 生长状态图表配置
const growthChartOption = computed(() => {
  return {
    tooltip: {
      trigger: 'axis',
      formatter: '{b}: {c}%',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'value',
      max: 100,
      axisLabel: {
        formatter: '{value}%'
      }
    },
    yAxis: {
      type: 'category',
      data: growthChartData.value.slice(0, 5).map(item => item.name),
      inverse: true
    },
    series: [
      {
        name: '生长进度',
        type: 'bar',
        data: growthChartData.value.slice(0, 5).map(item => ({
          value: item.value,
          itemStyle: {
            color: getStatusColor(item.status)
          }
        })),
        label: {
          show: true,
          position: 'right',
          formatter: '{c}%'
        }
      }
    ]
  };
});

// 地块状态分布图表配置
const fieldStatusChartOption = computed(() => {
  const data = Object.entries(fieldStatistics.statusCount).map(([name, value]) => ({
    name,
    value,
    itemStyle: {
      color: getStatusColor(name)
    }
  }));
  
  return {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      type: 'scroll',
      textStyle: {
        fontSize: 12
      }
    },
    series: [
      {
        name: '地块状态',
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['65%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 4,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false
        },
        emphasis: {
          label: {
            show: true,
            fontSize: '12',
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: data
      }
    ]
  };
});

// 传感器类型分布图表配置
const sensorTypeChartOption = computed(() => {
  const data = Object.entries(sensorStatistics.typeCount).map(([name, value]) => ({
    name,
    value,
    itemStyle: {
      color: getSensorTypeColor(name)
    }
  }));
  
  return {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      type: 'scroll',
      textStyle: {
        fontSize: 12
      }
    },
    series: [
      {
        name: '传感器类型',
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['65%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 4,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false
        },
        emphasis: {
          label: {
            show: true,
            fontSize: '12',
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: data
      }
    ]
  };
});

// 地块面积分布图表配置
const fieldAreaChartOption = computed(() => {
  if (!fields.value || fields.value.length === 0) return {};
  
  // 获取前5个最大面积的地块
  const topFields = [...fields.value]
    .sort((a, b) => parseFloat(b.area || 0) - parseFloat(a.area || 0))
    .slice(0, 5);
  
  return {
    tooltip: {
      trigger: 'axis',
      formatter: '{b}: {c}亩',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: topFields.map(field => field.name),
      axisLabel: {
        interval: 0,
        rotate: 30,
        fontSize: 10
      }
    },
    yAxis: {
      type: 'value',
      name: '亩',
      nameTextStyle: {
        fontSize: 10
      }
    },
    series: [
      {
        name: '地块面积',
        type: 'bar',
        barWidth: '50%',
        data: topFields.map(field => ({
          value: parseFloat(field.area || 0),
          itemStyle: {
            color: getStatusColor(field.status)
          }
        })),
        label: {
          show: true,
          position: 'top',
          formatter: '{c}亩'
        }
      }
    ]
  };
});

// 简化生命周期钩子
onMounted(() => {
  // 从localStorage获取用户信息
  const storedUser = localStorage.getItem('user');
  if (storedUser) {
    try {
      const userData = JSON.parse(storedUser);
      user.username = userData.username || '用户';
      user.email = userData.email || '';
    } catch (error) {
      console.error('Failed to parse user data:', error);
    }
  }
  
  // 获取数据
  fetchFields();
  fetchSensors();
  
  // 添加页面加载动画
  gsap.from('.welcome-section', {
    y: -30,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
  });
  
  gsap.from('.dashboard-card', {
    y: 40,
    opacity: 0,
    duration: 0.6,
    stagger: 0.2,
    delay: 0.3,
    ease: 'back.out(1.4)'
  });
  
  // 点击页面其他区域关闭下拉菜单
  document.addEventListener('click', (event) => {
    const userMenu = document.querySelector('.user-menu');
    if (userMenu && !userMenu.contains(event.target)) {
      showUserDropdown.value = false;
    }
  });
  
  // 窗口resize时重绘图表
  window.addEventListener('resize', handleResize);
});

// 窗口resize处理
const handleResize = () => {
  nextTick(() => {
    const charts = document.querySelectorAll('.chart');
    charts.forEach(chart => {
      const instance = chart.__vue__?._instance?.proxy?.chart;
      if (instance) {
        instance.resize();
      }
    });
  });
};

// 在组件卸载时清理事件监听器
onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<style lang="scss" scoped>
.dashboard-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.dashboard-main {
  flex: 1;
  padding: 2rem 0;
  
  .welcome-section {
    margin-bottom: 2rem;
    
    .welcome-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      background-color: var(--color-white);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-md);
    }
    
    .welcome-text {
      .welcome-title {
        font-size: 1.8rem;
        font-weight: 700;
        color: var(--color-primary-dark);
        margin-bottom: 0.5rem;
      }
      
      .welcome-subtitle {
        color: var(--color-text-light);
        font-size: 1.1rem;
      }
    }
    
    .weather-info {
      display: flex;
      align-items: center;
      padding-left: 2rem;
      border-left: 1px solid rgba(0,0,0,0.05);
      
      .weather-icon {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background-color: rgba(230, 195, 92, 0.15);
        color: var(--color-primary-dark);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 1rem;
        
        svg {
          width: 24px;
          height: 24px;
        }
      }
      
      .weather-details {
        .weather-temp {
          font-size: 1.8rem;
          font-weight: 700;
          color: var(--color-text);
          margin-bottom: 0.25rem;
          line-height: 1;
        }
        
        .weather-desc {
          color: var(--color-text-light);
          
          .weather-advice {
            color: var(--color-success);
          }
        }
      }
    }
  }
  
  .dashboard-cards {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
    margin-bottom: 2rem;
    
    .dashboard-card {
      background-color: var(--color-white);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-md);
      padding: 0;
      transition: transform var(--transition-normal), box-shadow var(--transition-normal);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      
      &:hover {
        transform: translateY(-5px);
        box-shadow: var(--shadow-lg);
      }
      
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1.25rem 1.5rem;
        border-bottom: 1px solid rgba(0, 0, 0, 0.05);
        background-color: rgba(0, 0, 0, 0.01);
        
        .card-title-section {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          
          .card-icon {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            
            svg {
              width: 20px;
              height: 20px;
            }
          }
          
          .card-title {
            font-size: 1.1rem;
            font-weight: 600;
            color: var(--color-text);
            margin: 0;
          }
        }
        
        .btn-view-all {
          font-size: 0.85rem;
          color: var(--color-primary);
          text-decoration: none;
          display: flex;
          align-items: center;
          
          &:hover {
            text-decoration: underline;
          }
        }
      }
      
      .card-content {
        color: var(--color-text-light);
        padding: 1.5rem;
        flex: 1;
      }
      
      .card-stats {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 1.25rem;
        
        .stat-item {
          display: flex;
          flex-direction: column;
          background-color: rgba(0, 0, 0, 0.02);
          padding: 0.75rem;
          border-radius: var(--radius-md);
          flex: 1;
          
          .stat-label {
            color: var(--color-text-light);
            font-size: 0.8rem;
            margin-bottom: 0.25rem;
          }
          
          .stat-value {
            font-size: 1.4rem;
            font-weight: 600;
            color: var(--color-text);
            
            .stat-percent {
              font-size: 0.9rem;
              color: var(--color-text-light);
            }
          }
        }
      }
      
      &.growth-card {
        .card-icon {
          background-color: rgba(74, 124, 89, 0.15);
          color: var(--color-secondary);
        }
        
        .growth-table-container {
          margin-top: 0;
        }
      }
      
      &.fields-list-card {
        .card-icon {
          background-color: rgba(230, 195, 92, 0.15);
          color: var(--color-primary-dark);
        }
        
        .field-items {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
      }
      
      &.fields-card {
        .card-icon {
          background-color: rgba(99, 156, 185, 0.15);
          color: #3b88c3;
        }
        
        .status-distribution {
          margin-top: 0;
        }
      }
      
      &.sensors-card {
        .card-icon {
          background-color: rgba(148, 93, 214, 0.15);
          color: #945dd6;
        }
        
        .sensor-types {
          margin-top: 0;
        }
      }
    }
  }
}

.dashboard-footer {
  background-color: var(--color-white);
  padding: 1.5rem 0;
  text-align: center;
  margin-top: auto;
  border-top: 1px solid #eee;
  
  p {
    color: var(--color-text-light);
    font-size: 0.9rem;
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

// 响应式设计
@media (max-width: 992px) {
  .dashboard-cards {
    grid-template-columns: 1fr !important;
  }
}

@media (max-width: 768px) {
  .welcome-section {
    .welcome-header {
      flex-direction: column;
      
      .welcome-text {
        margin-bottom: 1.5rem;
        text-align: center;
      }
      
      .weather-info {
        padding-left: 0;
        border-left: none;
        border-top: 1px solid rgba(0,0,0,0.05);
        padding-top: 1.5rem;
        width: 100%;
        justify-content: center;
      }
    }
    
    .welcome-title {
      font-size: 1.5rem;
    }
    
    .welcome-subtitle {
      font-size: 1rem;
    }
  }
}

@media (max-width: 576px) {
  .welcome-section {
    .welcome-title {
      font-size: 1.25rem;
    }
    
    .welcome-subtitle {
      font-size: 1rem;
    }
  }
}

.growth-table-container {
  margin-top: 1rem;
  overflow-x: auto;
  
  .growth-table {
    width: 100%;
    border-collapse: collapse;
    
    th, td {
      padding: 0.5rem;
      text-align: left;
      font-size: 0.9rem;
    }
    
    th {
      color: var(--color-text);
      font-weight: 600;
      border-bottom: 2px solid #eee;
    }
    
    td {
      border-bottom: 1px solid #eee;
      color: var(--color-text-light);
    }
    
    tr:last-child td {
      border-bottom: none;
    }
    
    .progress-bar-container {
      position: relative;
      height: 8px;
      background-color: #eee;
      border-radius: 4px;
      width: 100%;
      
      .progress-bar {
        position: absolute;
        height: 100%;
        border-radius: 4px;
      }
      
      .progress-text {
        position: absolute;
        right: 0;
        top: -18px;
        font-size: 0.8rem;
        font-weight: 600;
      }
    }
  }
}

.status-distribution, .sensor-types {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
  
  .status-item, .sensor-type-item {
    display: flex;
    align-items: center;
    
    .status-color, .sensor-type-color {
      width: 12px;
      height: 12px;
      border-radius: 3px;
      margin-right: 0.5rem;
    }
    
    .status-info, .sensor-type-info {
      .status-name, .sensor-type-name {
        font-size: 0.9rem;
        color: var(--color-text);
      }
      
      .status-count, .sensor-type-count {
        font-size: 0.8rem;
        color: var(--color-text-light);
      }
    }
  }
}

// 删除不需要的图表相关样式
.loading-chart,
.chart-loading,
.chart-error {
  display: none;
}

.chart-wrapper {
  position: relative;
  height: 250px;
  width: 100%;
  margin-top: 1rem;
}

.chart {
  height: 100%;
  width: 100%;
}

// 删除不需要的进度条样式，已经用图表替代
.growth-table-container {
  display: none;
}

.status-distribution, .sensor-types {
  display: none;
}

.top-fields-title {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text);
  margin-top: 1rem;
  margin-bottom: 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}
</style> 