<template>
  <div class="map-view-container">
    <header class="map-header">
      <h2 class="page-title">地块卫星地图</h2>
      <div class="view-toggle">
        <router-link to="/fields" class="btn btn-text">列表视图</router-link>
        <router-link to="/fields/map" class="btn btn-primary">地图视图</router-link>
      </div>
    </header>
    
    <div class="map-container" ref="mapContainer" data-will-read-frequently="true"></div>
    
    <div v-if="loading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>
    
    <div v-if="error" class="error-message">
      {{ error }}
      <button @click="fetchFields" class="btn btn-secondary btn-sm">重试</button>
    </div>
    
    <!-- 地块详情弹窗 -->
    <div v-if="selectedField" class="field-popup" :style="popupStyle">
      <button class="close-btn" @click="closePopup">&times;</button>
      <h3 class="field-name">{{ selectedField.name }}</h3>
      <div class="field-info">
        <div class="info-item">
          <span class="info-label">面积:</span>
          <span class="info-value">{{ selectedField.area }} 亩</span>
        </div>
        <div class="info-item">
          <span class="info-label">位置:</span>
          <span class="info-value">{{ selectedField.location }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">状态:</span>
          <span class="info-value" :class="getStatusClass(selectedField.status)">{{ selectedField.status }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">小麦品种:</span>
          <span class="info-value">{{ selectedField.wheatVariety }}</span>
        </div>
      </div>
      <div class="field-actions">
        <router-link :to="`/fields/${selectedField._id}`" class="btn btn-text">查看详情</router-link>
        <router-link :to="`/fields/${selectedField._id}/edit`" class="btn btn-text">编辑</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { fieldAPI } from '@/services/api';

const mapContainer = ref(null);
const fields = ref([]);
const loading = ref(true);
const error = ref('');
const map = ref(null);
const mapLoaded = ref(false);
const selectedField = ref(null);
const popupStyle = ref({
  top: '0px',
  left: '0px',
});

// 获取地块列表
const fetchFields = async () => {
  loading.value = true;
  error.value = '';
  
  try {
    const response = await fieldAPI.getFields();
    fields.value = response.data.data;
    if (mapLoaded.value) {
      renderFieldsOnMap();
    }
  } catch (err) {
    console.error('获取地块失败:', err);
    error.value = err.response?.data?.message || '获取地块失败，请稍后再试';
  } finally {
    loading.value = false;
  }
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

// 初始化地图
const initMap = () => {
  if (!window.AMap) {
    error.value = '高德地图API加载失败，请刷新页面重试';
    return;
  }
  
  try {
    // 设置全局配置，提高Canvas性能
    if (window.AMap.Util && window.AMap.Util.canvas) {
      window.AMap.Util.canvas.willReadFrequently = true;
    }
    
    map.value = new window.AMap.Map(mapContainer.value, {
      zoom: 11,
      // 使用标准地图样式替代卫星地图，避免卫星图层加载失败
      mapStyle: 'amap://styles/normal',
      viewMode: '3D',
      pitch: 35, // 俯仰角度，实现3D效果
      willReadFrequently: true // 添加此配置
    });
    
    // 添加卫星图层作为备选方案，如果加载失败会自动降级到标准地图
    try {
      const satelliteLayer = new window.AMap.TileLayer.Satellite();
      map.value.add(satelliteLayer);
    } catch (e) {
      console.warn('卫星图层加载失败，使用标准地图:', e);
    }
    
    // 添加地图控件
    map.value.addControl(new window.AMap.Scale());
    map.value.addControl(new window.AMap.ToolBar());
    
    mapLoaded.value = true;
    
    // 如果已经有地块数据，直接渲染
    if (fields.value.length > 0) {
      renderFieldsOnMap();
    }
  } catch (err) {
    console.error('地图初始化失败:', err);
    error.value = '地图初始化失败，请刷新页面重试';
  }
};

// 在地图上渲染所有地块
const renderFieldsOnMap = () => {
  if (!map.value) return;
  
  try {
    // 清除已有的覆盖物
    map.value.clearMap();
    
    // 边界坐标集合，用于自动调整地图视野
    const bounds = [];
    
    // 创建地块图层，提高性能
    const polygons = [];
    const texts = [];
    
    fields.value.forEach(field => {
      if (!field.geometry || !field.geometry.coordinates || field.geometry.coordinates.length === 0) {
        console.warn(`地块 ${field.name} 缺少有效的坐标数据`);
        return;
      }
      
      try {
        const path = field.geometry.coordinates[0].map(coord => {
          if (!Array.isArray(coord) || coord.length !== 2 || 
              typeof coord[0] !== 'number' || typeof coord[1] !== 'number' ||
              isNaN(coord[0]) || isNaN(coord[1])) {
            throw new Error(`无效的坐标数据: ${JSON.stringify(coord)}`);
          }
          const lngLat = new window.AMap.LngLat(coord[0], coord[1]);
          bounds.push(lngLat);
          return lngLat;
        });
        
        if (path.length < 3) {
          throw new Error(`地块 ${field.name} 的坐标点数量不足`);
        }
        
        // 生成多边形
        const polygon = new window.AMap.Polygon({
          path: path,
          strokeColor: '#3388ff', 
          strokeWeight: 2,
          fillColor: getPolygonFillColor(field.status),
          fillOpacity: 0.6,
          extData: field
        });
        
        // 添加点击事件
        polygon.on('click', (e) => {
          const pixel = e.pixel;
          popupStyle.value = {
            left: `${pixel.x}px`,
            top: `${pixel.y - 180}px`
          };
          selectedField.value = e.target.getExtData();
        });
        
        // 添加鼠标移入效果
        polygon.on('mouseover', () => {
          polygon.setOptions({
            fillOpacity: 0.8,
            strokeWeight: 3
          });
        });
        
        // 添加鼠标移出效果
        polygon.on('mouseout', () => {
          polygon.setOptions({
            fillOpacity: 0.6,
            strokeWeight: 2
          });
        });
        
        polygons.push(polygon);
        
        // 添加地块名称标注
        const center = field.geometry.centerCoordinates || getCenterOfPolygon(path);
        if (center && !isNaN(center[0]) && !isNaN(center[1])) {
          const text = new window.AMap.Text({
            text: field.name,
            position: new window.AMap.LngLat(center[0], center[1]),
            style: {
              'color': '#fff',
              'text-align': 'center',
              'background-color': 'rgba(0,0,0,0.5)',
              'border-radius': '5px',
              'padding': '2px 5px',
              'font-size': '12px',
              'border': '1px solid #fff',
              'cursor': 'pointer'
            },
            offset: new window.AMap.Pixel(0, -20),
            zIndex: 1000
          });
          
          // 添加点击事件
          text.on('click', () => {
            // 选中当前地块
            selectedField.value = field;
            // 定位并放大到地块
            zoomToField(field, path);
          });
          
          texts.push(text);
        } else {
          // 如果无法计算中心点，尝试使用第一个有效坐标点作为标签位置
          let fallbackPosition = null;
          for (const point of path) {
            if (point && typeof point.getLng === 'function' && typeof point.getLat === 'function') {
              const lng = point.getLng();
              const lat = point.getLat();
              if (!isNaN(lng) && !isNaN(lat)) {
                fallbackPosition = [lng, lat];
                break;
              }
            }
          }
          
          if (fallbackPosition) {
            const text = new window.AMap.Text({
              text: field.name,
              position: new window.AMap.LngLat(fallbackPosition[0], fallbackPosition[1]),
              style: {
                'color': '#fff',
                'text-align': 'center',
                'background-color': 'rgba(0,0,0,0.5)',
                'border-radius': '5px',
                'padding': '2px 5px',
                'font-size': '12px',
                'border': '1px solid #fff',
                'cursor': 'pointer'
              },
              offset: new window.AMap.Pixel(0, -20),
              zIndex: 1000
            });
            
            // 添加点击事件
            text.on('click', () => {
              // 选中当前地块
              selectedField.value = field;
              // 定位并放大到地块
              zoomToField(field, path);
            });
            
            texts.push(text);
          } else {
            console.warn(`无法为地块 ${field.name} 添加标签：找不到有效的坐标点`);
          }
        }
      } catch (err) {
        console.error(`渲染地块 ${field.name} 失败:`, err);
      }
    });
    
    // 批量添加到地图以提高性能
    if (polygons.length > 0) {
      map.value.add(polygons);
    }
    
    if (texts.length > 0) {
      map.value.add(texts);
    }
    
    // 自动调整视野到包含所有地块
    if (bounds.length > 0) {
      try {
        map.value.setFitView(null, false, [60, 60, 60, 60]);
      } catch (e) {
        console.warn('自动调整地图视野失败:', e);
      }
    }
  } catch (err) {
    console.error('渲染地块失败:', err);
    error.value = '渲染地块失败，请刷新页面重试';
  }
};

// 根据地块状态获取填充颜色
const getPolygonFillColor = (status) => {
  const colorMap = {
    '准备中': '#e6c35c',
    '种植中': '#4a7c59',
    '生长中': '#3c896d',
    '收获中': '#a44a3f',
    '已收获': '#666666',
    '休耕中': '#d64045'
  };
  
  return colorMap[status] || '#3388ff';
};

// 计算多边形中心点
const getCenterOfPolygon = (path) => {
  if (!path || path.length === 0) return null;
  
  try {
    let sumX = 0;
    let sumY = 0;
    let validPoints = 0;
    
    for (let i = 0; i < path.length; i++) {
      const lngLat = path[i];
      if (!lngLat || typeof lngLat.getLng !== 'function' || typeof lngLat.getLat !== 'function') {
        continue; // 跳过无效点而不是返回null
      }
      
      const lng = lngLat.getLng();
      const lat = lngLat.getLat();
      
      if (isNaN(lng) || isNaN(lat)) {
        continue; // 跳过NaN值
      }
      
      sumX += lng;
      sumY += lat;
      validPoints++;
    }
    
    // 只有当没有有效点时才返回null
    if (validPoints === 0) return null;
    
    return [sumX / validPoints, sumY / validPoints];
  } catch (err) {
    console.error('计算多边形中心点失败:', err);
    return null;
  }
};

// 关闭弹窗
const closePopup = () => {
  selectedField.value = null;
};

// 点击地图空白处关闭弹窗
const handleMapClick = (e) => {
  // 检查是否点击了多边形，如果不是则关闭弹窗
  if (!e.target || e.target.CLASS_NAME !== 'AMap.Polygon') {
    selectedField.value = null;
  }
};

// 定位并放大到指定地块
const zoomToField = (field, path) => {
  if (!map.value) {
    console.error('地图实例不存在');
    return;
  }
  
  console.log('准备缩放到地块:', field.name);
  
  try {
    // 先定位到地块位置
    if (path && path.length > 0) {
      // 先获取中心点
      const center = field.geometry.centerCoordinates || getCenterOfPolygon(path);
      if (center && !isNaN(center[0]) && !isNaN(center[1])) {
        console.log('地块中心点:', center);
        
        // 先设置中心点
        map.value.setCenter(new window.AMap.LngLat(center[0], center[1]));
        
        // 强制设置缩放级别
        map.value.setZoom(17);
        
        // 延迟更新弹窗位置
        setTimeout(() => {
          try {
            const pixel = map.value.lngLatToContainer(new window.AMap.LngLat(center[0], center[1]));
            popupStyle.value = {
              left: `${pixel.x}px`,
              top: `${pixel.y - 180}px`
            };
          } catch (err) {
            console.error('更新弹窗位置失败:', err);
          }
        }, 300);
      } else {
        console.warn('找不到地块中心点，尝试使用第一个有效坐标点');
        // 如果无法获取中心点，使用第一个有效坐标点
        let foundValidPoint = false;
        for (const point of path) {
          if (point && typeof point.getLng === 'function' && typeof point.getLat === 'function') {
            const lng = point.getLng();
            const lat = point.getLat();
            if (!isNaN(lng) && !isNaN(lat)) {
              console.log('使用第一个有效坐标点:', lng, lat);
              map.value.setCenter(new window.AMap.LngLat(lng, lat));
              map.value.setZoom(17);
              foundValidPoint = true;
              break;
            }
          }
        }
        
        if (!foundValidPoint) {
          console.error('未找到有效坐标点，无法缩放');
        }
      }
    } else {
      console.error('地块没有有效路径数据');
    }
  } catch (err) {
    console.error('缩放到地块失败:', err);
  }
};

onMounted(() => {
  // 获取地块数据
  fetchFields();
  
  // 延迟初始化地图，确保DOM已完全加载
  setTimeout(() => {
    try {
      // 初始化地图
      initMap();
      
      // 添加地图点击事件监听
      if (map.value) {
        map.value.on('click', handleMapClick);
      }
    } catch (err) {
      console.error('地图初始化失败:', err);
      error.value = '地图初始化失败，请刷新页面重试';
    }
  }, 300);
});

onUnmounted(() => {
  // 清理地图及事件监听器
  try {
    if (map.value) {
      map.value.off('click', handleMapClick);
      map.value.destroy();
    }
  } catch (err) {
    console.error('清理地图资源失败:', err);
  }
});
</script>

<style lang="scss" scoped>
@use "sass:color";

.map-view-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
}

.map-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: var(--color-white);
  border-bottom: 1px solid #eee;
  box-shadow: var(--shadow-sm);
  z-index: 10;
  
  .page-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--color-primary-dark);
    margin: 0;
  }
  
  .view-toggle {
    display: flex;
    gap: 0.5rem;
    
    .btn-text {
      color: var(--color-text-light);
      
      &:hover {
        color: var(--color-primary);
      }
    }
    
    .btn-primary {
      background-color: var(--color-primary);
      color: var(--color-text);
      
      &:hover {
        background-color: var(--color-primary-dark);
      }
    }
  }
}

.map-container {
  flex: 1;
  width: 100%;
  height: calc(100vh - 64px); // 减去header高度
}

.loading-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background-color: rgba(255, 255, 255, 0.8);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  z-index: 20;
  
  .loading-spinner {
    width: 40px;
    height: 40px;
    border: 3px solid rgba(0, 0, 0, 0.1);
    border-top-color: var(--color-primary);
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-bottom: 1rem;
  }
  
  p {
    color: var(--color-text);
    font-weight: 500;
  }
}

.error-message {
  position: absolute;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.75rem 1.5rem;
  background-color: var(--color-error);
  color: var(--color-white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  display: flex;
  align-items: center;
  gap: 1rem;
  z-index: 20;
  
  .btn-sm {
    padding: 0.25rem 0.5rem;
    font-size: 0.8rem;
  }
}

.field-popup {
  position: absolute;
  background-color: var(--color-white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  padding: 1rem;
  width: 300px;
  max-width: 90%;
  z-index: 30;
  
  .close-btn {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    background: none;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: var(--color-text-light);
    
    &:hover {
      color: var(--color-error);
    }
  }
  
  .field-name {
    font-size: 1.2rem;
    font-weight: 600;
    margin-bottom: 0.75rem;
    color: var(--color-text);
    padding-right: 20px;
  }
  
  .field-info {
    margin-bottom: 1rem;
    
    .info-item {
      display: flex;
      margin-bottom: 0.5rem;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .info-label {
        width: 80px;
        color: var(--color-text-light);
        font-size: 0.9rem;
      }
      
      .info-value {
        flex: 1;
        color: var(--color-text);
        font-weight: 500;
        
        &.status-preparing {
          color: var(--color-primary-dark);
        }
        
        &.status-planting {
          color: var(--color-secondary);
        }
        
        &.status-growing {
          color: var(--color-success);
        }
        
        &.status-harvesting {
          color: var(--color-accent);
        }
        
        &.status-harvested {
          color: var(--color-text);
        }
        
        &.status-fallow {
          color: var(--color-error);
        }
      }
    }
  }
  
  .field-actions {
    display: flex;
    justify-content: flex-end;
    border-top: 1px solid #eee;
    padding-top: 0.75rem;
    
    .btn {
      margin-left: 0.5rem;
    }
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

// 响应式设计
@media (max-width: 768px) {
  .map-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
    padding: 1rem;
    
    .page-title {
      font-size: 1.2rem;
    }
  }
  
  .map-container {
    height: calc(100vh - 100px);
  }
}
</style> 