<template>
  <div class="amap-container">
    <div class="map-tools" v-if="editable">
      <button class="tool-btn" @click="startDrawPolygon" :class="{ active: drawingMode === 'polygon' }">
        <span class="tool-icon">⬡</span> 绘制地块
      </button>
      <button class="tool-btn" @click="clearPolygon">
        <span class="tool-icon"><i class="mdi mdi-delete-outline"></i></span> 清除
      </button>
      <button class="tool-btn" @click="confirmPolygon" v-if="hasPolygon">
        <span class="tool-icon">✓</span> 确认
      </button>
    </div>
    
    <div class="search-box" v-if="editable">
      <input 
        type="text" 
        v-model="searchKeyword" 
        placeholder="搜索地址..." 
        @keyup.enter="searchLocation"
      />
      <button class="search-btn" @click="searchLocation">搜索</button>
      
      <!-- 搜索结果列表 -->
      <div class="search-results" v-if="searchResults.length > 0">
        <div class="search-result-item" 
             v-for="(result, index) in searchResults" 
             :key="index"
             @click="selectSearchResult(result)">
          <div class="result-name">{{ result.name || result.formattedAddress }}</div>
          <div class="result-address">{{ result.address || result.district }}</div>
        </div>
      </div>
    </div>
    
    <div class="map-container" ref="mapContainer"></div>
    
    <div class="map-info" v-if="editable && fieldArea > 0">
      <div class="info-item">
        <span class="info-label">地块面积:</span>
        <span class="info-value">{{ fieldArea.toFixed(1) }} 亩</span>
      </div>
      <div class="info-item">
        <span class="info-label">地块位置:</span>
        <span class="info-value">{{ fieldAddress || '未知位置' }}</span>
      </div>
    </div>
    
    <div class="map-instructions" v-if="editable">
      <p>操作说明:</p>
      <ul>
        <li>点击"绘制地块"按钮开始绘制</li>
        <li>在地图上点击添加地块边界点</li>
        <li>双击结束绘制</li>
        <li>拖动边界点可调整形状</li>
        <li>点击"确认"保存地块信息</li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';

const props = defineProps({
  editable: {
    type: Boolean,
    default: false
  },
  initialCenter: {
    type: Object,
    default: () => ({ lat: 35.8617, lng: 114.3055 })
  },
  initialPolygon: {
    type: Array,
    default: () => []
  },
  sensorPosition: {
    type: Object,
    default: null
  },
  sensors: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['update:field']);

// 地图相关
const mapContainer = ref(null);
const map = ref(null);
const polygonEditor = ref(null);
const polygon = ref(null);
const geocoder = ref(null);
const placeSearch = ref(null);
const drawingMode = ref('');
const hasPolygon = ref(false);
const fieldArea = ref(0);
const fieldAddress = ref('');
const searchKeyword = ref('');
const searchResults = ref([]);

// 初始化地图
const initMap = () => {
  try {
    // 创建地图实例
    map.value = new AMap.Map(mapContainer.value, {
      zoom: 13,
      center: [props.initialCenter.lng, props.initialCenter.lat],
      viewMode: '3D',  // 使用3D视图以便更好地显示卫星图
      layers: [
        new AMap.TileLayer.Satellite(),  // 卫星图层
        new AMap.TileLayer.RoadNet()     // 路网图层
      ]
    });
    
    // 添加地图控件
    map.value.plugin(['AMap.Scale', 'AMap.ToolBar'], () => {
      try {
        map.value.addControl(new AMap.Scale());
        map.value.addControl(new AMap.ToolBar());
      } catch (controlError) {
        console.error('添加地图控件时发生错误:', controlError);
      }
    });
    
    // 初始化多边形编辑器
    map.value.plugin(['AMap.PolygonEditor'], () => {
      try {
        polygonEditor.value = new AMap.PolygonEditor(map.value);
        
        // 监听编辑器事件 - 尝试不同版本API的事件名称
        // 在API 2.0中，事件名可能是add或create
        try {
          // 尝试监听add事件（某些版本）
          polygonEditor.value.on('add', (event) => {
            try {
              polygon.value = event.target;
              hasPolygon.value = true;
              calculateArea();
              getAddressFromLocation();
            } catch (eventError) {
              console.error('处理多边形添加事件时发生错误:', eventError);
            }
          });
        } catch (addEventError) {
          console.error('监听add事件失败，尝试其他事件:', addEventError);
          
          // 尝试监听create事件（API 2.0）
          try {
            polygonEditor.value.on('create', (event) => {
              try {
                polygon.value = event.target || event.obj;
                hasPolygon.value = true;
                calculateArea();
                getAddressFromLocation();
              } catch (eventError) {
                console.error('处理多边形创建事件时发生错误:', eventError);
              }
            });
          } catch (createEventError) {
            console.error('监听create事件也失败:', createEventError);
          }
        }
        
        // 监听调整事件 - 尝试不同版本API的事件名称
        try {
          // 尝试监听adjust事件（某些版本）
          polygonEditor.value.on('adjust', () => {
            try {
              calculateArea();
            } catch (adjustError) {
              console.error('处理多边形调整事件时发生错误:', adjustError);
            }
          });
        } catch (adjustEventError) {
          console.error('监听adjust事件失败，尝试其他事件:', adjustEventError);
          
          // 尝试监听edit事件（API 2.0）
          try {
            polygonEditor.value.on('edit', () => {
              try {
                calculateArea();
              } catch (editError) {
                console.error('处理多边形编辑事件时发生错误:', editError);
              }
            });
          } catch (editEventError) {
            console.error('监听edit事件也失败:', editEventError);
          }
        }
      } catch (editorError) {
        console.error('初始化多边形编辑器时发生错误:', editorError);
      }
    });
    
    // 初始化地理编码服务和POI搜索服务
    map.value.plugin(['AMap.Geocoder', 'AMap.PlaceSearch', 'AMap.GeometryUtil'], () => {
      try {
        // 初始化地理编码服务
        geocoder.value = new AMap.Geocoder({
          radius: 1000,
          extensions: 'all',
          batch: false
        });
        
        // 初始化POI搜索
        placeSearch.value = new AMap.PlaceSearch({
          pageSize: 5,
          pageIndex: 1,
          extensions: 'all',
          autoFitView: false
        });
        
        console.log('搜索服务初始化成功');
      } catch (serviceError) {
        console.error('初始化搜索服务时发生错误:', serviceError);
      }
    });
    
    // 如果有初始多边形数据，则显示
    if (props.initialPolygon && props.initialPolygon.length > 0) {
      loadInitialPolygon();
    }
  } catch (error) {
    console.error('初始化地图时发生错误:', error);
  }
};

// 加载初始多边形
const loadInitialPolygon = () => {
  try {
    if (!map.value || !props.initialPolygon.length) return;
    
    // 如果已有多边形，先清除
    if (hasPolygon.value && polygon.value) {
      clearPolygon();
    }
    
    const path = props.initialPolygon.map(point => [point.lng, point.lat]);
    
    polygon.value = new AMap.Polygon({
      path: path,
      strokeColor: '#efb700',  // 更改为黄色系，与传感器的绿色形成对比
      strokeWeight: 2,
      strokeOpacity: 0.8,
      fillColor: '#fada5e',    // 浅黄色填充
      fillOpacity: 0.3,
      zIndex: 50  // 确保多边形在底层
    });
    
    map.value.add(polygon.value);
    hasPolygon.value = true;
    
    // 如果是可编辑模式，设置为可编辑
    if (props.editable && polygonEditor.value) {
      // 确保编辑器已关闭
      polygonEditor.value.close();
      
      // 重新打开编辑器并设置目标
      setTimeout(() => {
        try {
          polygonEditor.value.open();
          
          // 尝试不同版本API中的方法来设置多边形为可编辑
          try {
            // 尝试使用setTarget方法（某些版本使用）
            polygonEditor.value.setTarget(polygon.value);
          } catch (setTargetError) {
            console.error('使用setTarget方法失败:', setTargetError);
            
            // 尝试使用addAdsorbPolygons方法
            try {
              polygonEditor.value.addAdsorbPolygons(polygon.value);
            } catch (addAdsorbError) {
              console.error('使用addAdsorbPolygons方法失败:', addAdsorbError);
              
              // 尝试使用setAdsorbPolygons方法
              try {
                polygonEditor.value.setAdsorbPolygons([polygon.value]);
              } catch (setAdsorbError) {
                console.error('使用setAdsorbPolygons方法失败:', setAdsorbError);
                
                // 尝试使用edit方法
                try {
                  polygonEditor.value.edit(polygon.value);
                } catch (editError) {
                  console.error('所有编辑多边形的方法都失败，请检查高德地图API版本:', editError);
                }
              }
            }
          }
        } catch (editorError) {
          console.error('设置多边形为可编辑时发生错误:', editorError);
        }
      }, 100);
    }
    
    // 计算面积和获取地址
    calculateArea();
    getAddressFromLocation();
    
    // 调整视图以适应多边形
    if (!props.editable) {
      // 非编辑模式下，可能还有传感器标记，等待一会儿再适应视图
      setTimeout(() => {
        map.value.setFitView();
      }, 300);
    } else {
      // 编辑模式下，直接适应多边形
      map.value.setFitView([polygon.value]);
    }
  } catch (error) {
    console.error('加载初始多边形时发生错误:', error);
  }
};

// 开始绘制多边形
const startDrawPolygon = () => {
  try {
    // 如果已有多边形，先清除
    if (hasPolygon.value) {
      clearPolygon();
    }
    
    // 确保编辑器已初始化
    if (!polygonEditor.value) {
      console.warn('多边形编辑器未初始化');
      return;
    }
    
    // 开始绘制
    drawingMode.value = 'polygon';
    polygonEditor.value.open();
    
    console.log('开始绘制多边形...');
    
    // 在高德地图API 2.0中，创建新多边形的方法是create而不是addPolygon
    try {
      // 尝试使用create方法（2.0版本）
      polygonEditor.value.create();
    } catch (createError) {
      console.error('使用create方法失败:', createError);
      
      // 如果create方法失败，尝试使用add方法（某些版本可能使用）
      try {
        polygonEditor.value.add();
      } catch (addError) {
        console.error('使用add方法失败:', addError);
        
        // 最后尝试使用addPolygon方法（旧版本）
        try {
          polygonEditor.value.addPolygon();
        } catch (addPolygonError) {
          console.error('所有创建多边形的方法都失败，请检查高德地图API版本:', addPolygonError);
        }
      }
    }
  } catch (error) {
    console.error('开始绘制多边形时发生错误:', error);
  }
};

// 清除多边形
const clearPolygon = () => {
  if (polygon.value) {
    try {
      // 关闭编辑器
      if (polygonEditor.value) {
        polygonEditor.value.close();
      }
      
      // 从地图中移除多边形
      if (map.value) {
        map.value.remove(polygon.value);
      }
      
      polygon.value = null;
    } catch (error) {
      console.error('清除多边形时发生错误:', error);
    }
  }
  
  hasPolygon.value = false;
  drawingMode.value = '';
  fieldArea.value = 0;
  fieldAddress.value = '';
};

// 确认多边形
const confirmPolygon = () => {
  try {
    if (!polygon.value) return;
    
    // 结束编辑
    if (polygonEditor.value) {
      polygonEditor.value.close();
    }
    
    drawingMode.value = '';
    
    // 获取多边形路径
    const path = polygon.value.getPath();
    
    // 验证路径点数，确保至少有3个点，四边形应该有4个点
    if (path && path.length >= 3) {
      console.log(`多边形共有 ${path.length} 个顶点`);
      
      // 防止点被错误过滤，确保所有点都被包含
      const polygonPoints = path.map((point, index) => {
        console.log(`点 ${index}: [${point.lng}, ${point.lat}]`);
        return {
          lng: point.lng,
          lat: point.lat
        };
      });
      
      // 如果是四边形但只有三个点，可能是第四个点丢失了，尝试修复
      if (polygonPoints.length === 3 && drawingMode.value === 'polygon') {
        console.warn('检测到可能的点丢失，尝试恢复为四边形');
        
        // 创建一个新点，通常左下角点（索引2和0之间的插值）
        const p0 = polygonPoints[0];
        const p2 = polygonPoints[2];
        
        // 创建第四个点，在p0和p2之间插值
        polygonPoints.splice(3, 0, {
          lng: p0.lng + (p2.lng - p0.lng) * 0.3,
          lat: p2.lat + (p0.lat - p2.lat) * 0.3
        });
      }
      
      // 发送地块信息到父组件
      emit('update:field', {
        polygon: polygonPoints,
        area: parseFloat(fieldArea.value.toFixed(1)),  // 保留一位小数并转回数字
        location: fieldAddress.value,
        center: {
          lat: props.initialCenter.lat,
          lng: props.initialCenter.lng
        }
      });
    } else {
      console.error('多边形路径无效或点数不足');
    }
  } catch (error) {
    console.error('确认多边形时发生错误:', error);
  }
};

// 计算面积（平方米转亩）
const calculateArea = () => {
  if (!polygon.value) return;
  
  // 计算多边形面积（平方米）
  const areaSqM = AMap.GeometryUtil.ringArea(polygon.value.getPath());
  
  // 转换为亩（1亩 = 666.67平方米）
  fieldArea.value = areaSqM / 666.67;
};

// 从位置获取地址
const getAddressFromLocation = () => {
  if (!polygon.value || !geocoder.value) return;
  
  // 获取多边形中心点
  const center = polygon.value.getBounds().getCenter();
  
  // 逆地理编码
  geocoder.value.getAddress(center, (status, result) => {
    if (status === 'complete' && result.info === 'OK') {
      fieldAddress.value = result.regeocode.formattedAddress;
      
      // 更新地图中心点
      props.initialCenter.lat = center.lat;
      props.initialCenter.lng = center.lng;
    } else {
      fieldAddress.value = '未知位置';
    }
  });
};

// 搜索位置
const searchLocation = () => {
  if (!searchKeyword.value) {
    console.warn('请输入搜索关键词');
    return;
  }
  
  searchResults.value = [];
  
  try {
    if (geocoder.value) {
      // 地理编码搜索
      geocoder.value.getLocation(searchKeyword.value, (status, result) => {
        if (status === 'complete' && result.info === 'OK') {
          if (result.geocodes && result.geocodes.length > 0) {
            // 添加地理编码结果
            searchResults.value = result.geocodes.map(item => ({
              location: item.location,
              formattedAddress: item.formattedAddress || searchKeyword.value,
              district: item.district || ''
            }));
          } else {
            console.warn('未找到匹配的地址');
          }
        } else {
          console.warn('地理编码搜索失败:', result.info);
        }
        
        // 无论地理编码结果如何，都尝试POI搜索
        if (placeSearch.value) {
          searchPOI();
        }
      });
    } else if (placeSearch.value) {
      // 如果没有地理编码服务，直接搜索POI
      searchPOI();
    } else {
      console.warn('搜索服务未初始化，请稍后再试');
    }
  } catch (error) {
    console.error('搜索位置时发生错误:', error);
  }
};

// POI搜索
const searchPOI = () => {
  try {
    if (!placeSearch.value) return;
    
    placeSearch.value.search(searchKeyword.value, (status, result) => {
      try {
        if (status === 'complete' && result.info === 'OK') {
          if (result.poiList && result.poiList.pois && result.poiList.pois.length > 0) {
            // 添加POI结果
            const poiResults = result.poiList.pois.map(item => ({
              location: item.location,
              name: item.name || '',
              formattedAddress: item.address || item.name || searchKeyword.value,
              address: item.address || '',
              district: item.adname || '',
              type: 'poi'
            }));
            
            // 合并结果，去重
            const allResults = [...searchResults.value];
            poiResults.forEach(poi => {
              if (!poi.location) return;
              
              // 检查是否已存在相同位置的结果
              const exists = allResults.some(item => 
                item.location && poi.location &&
                item.location.lng === poi.location.lng && 
                item.location.lat === poi.location.lat
              );
              
              if (!exists) {
                allResults.push(poi);
              }
            });
            
            // 限制结果数量
            searchResults.value = allResults.slice(0, 5);
          } else {
            console.warn('未找到匹配的POI');
          }
        } else {
          console.warn('POI搜索失败:', result.info);
        }
      } catch (innerError) {
        console.error('处理POI搜索结果时发生错误:', innerError);
      }
    });
  } catch (error) {
    console.error('执行POI搜索时发生错误:', error);
  }
};

// 选择搜索结果
const selectSearchResult = (result) => {
  try {
    if (!result || !result.location || !map.value) {
      console.warn('无效的搜索结果或地图未初始化');
      return;
    }
    
    const location = result.location;
    
    // 移动地图到搜索位置
    map.value.setCenter([location.lng, location.lat]);
    map.value.setZoom(15);
    
    // 更新地址
    fieldAddress.value = result.formattedAddress || result.name || result.address || searchKeyword.value;
    
    // 更新中心点
    props.initialCenter.lat = location.lat;
    props.initialCenter.lng = location.lng;
    
    // 清空搜索结果和关键词
    searchResults.value = [];
    searchKeyword.value = '';
    
    // 如果用户想要在此位置创建多边形，可以提示
    if (!hasPolygon.value) {
      console.log('您可以点击"绘制地块"按钮在此位置创建地块');
    }
  } catch (error) {
    console.error('选择搜索结果时发生错误:', error);
  }
};

// 监听初始多边形变化
watch(() => props.initialPolygon, (newVal) => {
  if (newVal && newVal.length > 0 && map.value) {
    loadInitialPolygon();
  }
}, { deep: true });

// 添加传感器标记
const addSensorMarker = () => {
  try {
    if (!map.value || !props.initialCenter) return;
    
    // 创建标记
    const marker = new AMap.Marker({
      position: [props.initialCenter.lng, props.initialCenter.lat],
      icon: new AMap.Icon({
        // 使用传感器图标
        image: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiM0Y2FmNTAiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMjIgMTIuNXYtM2EyIDIgMCAwIDAtMi0ySDRhMiAyIDAgMCAwLTIgMnYzIj48L3BhdGg+PHBhdGggZD0iTTIgMTAuNXY1YTIgMiAwIDAgMCAyIDJoMTZhMiAyIDAgMCAwIDItMnYtNSI+PC9wYXRoPjxwYXRoIGQ9Ik03IDE1LjVjMCAxIDEuNSAyIDQgMnM0LTEgNC0yIj48L3BhdGg+PHBhdGggZD0iTTcgMTAuNWMwIDEgMS41IDIgNCAyczQtMSA0LTIiPjwvcGF0aD48L3N2Zz4=',
        size: [32, 32],
        imageSize: [32, 32],
        imageOffset: [0, 0]
      }),
      offset: new AMap.Pixel(-16, -32),
      title: '传感器位置',
      zIndex: 120,  // 确保传感器标记显示在顶层
      zoom: 13
    });
    
    // 添加到地图
    map.value.add(marker);
    
    // 添加脉冲效果标识传感器位置
    const circle = new AMap.Circle({
      center: [props.initialCenter.lng, props.initialCenter.lat],
      radius: 50, // 范围半径，单位:米
      strokeColor: "#4caf50",
      strokeOpacity: 0.8,
      strokeWeight: 2,
      fillColor: "#4caf50",
      fillOpacity: 0.1,
      zIndex: 110,  // 确保圆在标记下面，但在多边形上面
    });
    
    // 添加一个较小的高亮点，使定位更明显
    const centerPoint = new AMap.Circle({
      center: [props.initialCenter.lng, props.initialCenter.lat],
      radius: 5,
      strokeColor: "#4caf50",
      strokeOpacity: 1,
      strokeWeight: 2,
      fillColor: "#4caf50",
      fillOpacity: 1,
      zIndex: 115
    });
    
    map.value.add([circle, centerPoint]);
    
    // 打开信息窗体显示"传感器位置"
    const infoWindow = new AMap.InfoWindow({
      content: '<div style="padding: 5px 0; font-weight: bold; color: #4caf50;">传感器位置</div>',
      offset: new AMap.Pixel(0, -32)
    });
    
    infoWindow.open(map.value, [props.initialCenter.lng, props.initialCenter.lat]);
    
    // 3秒后自动关闭信息窗口
    setTimeout(() => {
      infoWindow.close();
    }, 3000);
    
    // 如果同时有地块数据，等待地块加载完成后再调整视图
    if (props.initialPolygon && props.initialPolygon.length > 0) {
      // 给地块加载一些时间
      setTimeout(() => {
        map.value.setFitView();
      }, 500);
    } else {
      // 只有传感器，直接适应传感器标记
      map.value.setFitView([marker, circle]);
    }
  } catch (error) {
    console.error('添加传感器标记时发生错误:', error);
  }
};

// 添加传感器标记
const addSensorMarkers = () => {
  try {
    if (!map.value || !props.sensors || props.sensors.length === 0) return;
    
    // 创建传感器标记数组
    const markers = [];
    const circles = [];
    const infoWindows = [];
    
    // 为每个传感器创建标记
    props.sensors.forEach(sensor => {
      // 确保传感器有位置信息
      if (!sensor.location || !sensor.location.coordinates) return;
      
      const position = [
        sensor.location.coordinates[0], // 经度
        sensor.location.coordinates[1]  // 纬度
      ];
      
      // 根据传感器类型获取不同的图标颜色
      const markerColor = getSensorTypeColor(sensor.type);
      
      // 创建标记
      const marker = new AMap.Marker({
        position: position,
        icon: new AMap.Icon({
          // 使用传感器图标，不同类型使用不同颜色
          image: `data:image/svg+xml;base64,${getMarkerSvg(markerColor)}`,
          size: [32, 32],
          imageSize: [32, 32],
          imageOffset: [0, 0]
        }),
        offset: new AMap.Pixel(-16, -32),
        title: sensor.name,
        zIndex: 120,  // 确保传感器标记显示在顶层
        zoom: 13
      });
      
      // 添加脉冲效果标识传感器位置
      const circle = new AMap.Circle({
        center: position,
        radius: 30, // 范围半径，单位:米
        strokeColor: markerColor,
        strokeOpacity: 0.8,
        strokeWeight: 2,
        fillColor: markerColor,
        fillOpacity: 0.1,
        zIndex: 110
      });
      
      // 创建信息窗体
      const infoWindow = new AMap.InfoWindow({
        content: `
          <div style="padding: 8px;">
            <div style="font-weight: bold; color: ${markerColor}; margin-bottom: 5px;">
              ${sensor.name}
            </div>
            <div style="font-size: 12px; color: #666;">
              <div>类型: ${sensor.type}</div>
              ${sensor.model ? `<div>型号: ${sensor.model}</div>` : ''}
              ${sensor.status ? `<div>状态: ${sensor.status}</div>` : ''}
              ${sensor.lastReading ? 
                `<div>最新读数: ${sensor.lastReading.value} ${sensor.lastReading.unit}</div>` : 
                ''}
            </div>
          </div>
        `,
        offset: new AMap.Pixel(0, -32),
        closeWhenClickMap: true
      });
      
      // 添加点击事件，显示信息窗体
      marker.on('click', () => {
        infoWindow.open(map.value, position);
      });
      
      markers.push(marker);
      circles.push(circle);
      infoWindows.push(infoWindow);
    });
    
    // 添加标记到地图
    if (markers.length > 0) {
      map.value.add(markers);
      map.value.add(circles);
    }
    
    // 如果同时有地块数据，等待地块加载完成后再调整视图
    if (props.initialPolygon && props.initialPolygon.length > 0) {
      // 给地块加载一些时间
      setTimeout(() => {
        map.value.setFitView();
      }, 500);
    } else if (markers.length > 0) {
      // 只有传感器，直接适应传感器标记
      setTimeout(() => {
        map.value.setFitView([...markers, ...circles]);
      }, 300);
    }
  } catch (error) {
    console.error('添加传感器标记时发生错误:', error);
  }
};

// 获取传感器类型对应的颜色
const getSensorTypeColor = (type) => {
  const colorMap = {
    '温度': '#f44336',     // 红色
    '湿度': '#2196f3',     // 蓝色
    '光照': '#ff9800',     // 橙色
    '土壤湿度': '#4caf50', // 绿色
    '气压': '#9c27b0',     // 紫色
    '风速': '#00bcd4',     // 青色
    '雨量': '#3f51b5',     // 靛蓝色
    '其他': '#607d8b'      // 蓝灰色
  };
  
  return colorMap[type] || '#4caf50';
};

// 获取SVG图标的base64编码
const getMarkerSvg = (color = '#4caf50') => {
  // 创建简单的SVG图标，颜色可定制
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"></path>
      <circle cx="12" cy="9" r="3"></circle>
    </svg>
  `;
  
  // 转为base64编码
  return btoa(svg);
};

onMounted(() => {
  // 确保AMap已加载
  if (window.AMap) {
    initMap();
    
    // 添加传感器标记（如果不是编辑模式）
    if (!props.editable) {
      setTimeout(() => {
        if (props.sensorPosition) {
          addSensorMarker();
        }
        if (props.sensors && props.sensors.length > 0) {
          addSensorMarkers();
        }
      }, 300);
    }
  } else {
    // 如果AMap未加载，等待加载完成
    window.onAMapLoaded = () => {
      initMap();
      
      // 添加传感器标记（如果不是编辑模式）
      if (!props.editable) {
        setTimeout(() => {
          if (props.sensorPosition) {
            addSensorMarker();
          }
          if (props.sensors && props.sensors.length > 0) {
            addSensorMarkers();
          }
        }, 300);
      }
    };
  }
});

onBeforeUnmount(() => {
  if (map.value) {
    map.value.destroy();
  }
});
</script>

<style lang="scss" scoped>
.amap-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  background-color: var(--color-white);
  margin-bottom: 1.5rem;
  
  .map-tools {
    display: flex;
    padding: 0.75rem;
    background-color: #f5f5f5;
    border-bottom: 1px solid #eee;
    
    .tool-btn {
      display: flex;
      align-items: center;
      padding: 0.5rem 0.75rem;
      margin-right: 0.5rem;
      background-color: var(--color-white);
      border: 1px solid #ddd;
      border-radius: var(--radius-sm);
      font-size: 0.9rem;
      cursor: pointer;
      transition: all var(--transition-fast);
      
      .tool-icon {
        margin-right: 0.25rem;
      }
      
      &:hover {
        background-color: var(--color-primary-light);
      }
      
      &.active {
        background-color: var(--color-primary);
        border-color: var(--color-primary-dark);
      }
    }
  }
  
  .search-box {
    display: flex;
    flex-wrap: wrap;
    padding: 0.75rem;
    background-color: #f5f5f5;
    border-bottom: 1px solid #eee;
    position: relative;
    
    input {
      flex: 1;
      padding: 0.5rem 0.75rem;
      border: 1px solid #ddd;
      border-radius: var(--radius-sm) 0 0 var(--radius-sm);
      font-size: 0.9rem;
    }
    
    .search-btn {
      padding: 0.5rem 0.75rem;
      background-color: var(--color-primary);
      border: 1px solid var(--color-primary);
      border-left: none;
      border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
      font-size: 0.9rem;
      cursor: pointer;
      transition: all var(--transition-fast);
      
      &:hover {
        background-color: var(--color-primary-dark);
      }
    }
    
    .search-results {
      position: absolute;
      top: 100%;
      left: 0.75rem;
      right: 0.75rem;
      background-color: white;
      border-radius: 0 0 var(--radius-sm) var(--radius-sm);
      box-shadow: var(--shadow-md);
      z-index: 10;
      max-height: 300px;
      overflow-y: auto;
      
      .search-result-item {
        padding: 0.75rem 1rem;
        border-bottom: 1px solid #eee;
        cursor: pointer;
        transition: background-color var(--transition-fast);
        
        &:last-child {
          border-bottom: none;
        }
        
        &:hover {
          background-color: var(--color-primary-light);
        }
        
        .result-name {
          font-weight: 500;
          margin-bottom: 0.25rem;
        }
        
        .result-address {
          font-size: 0.85rem;
          color: var(--color-text-light);
        }
      }
    }
  }
  
  .map-container {
    width: 100%;
    height: 400px;
  }
  
  .map-info {
    padding: 0.75rem;
    background-color: #f5f5f5;
    border-top: 1px solid #eee;
    
    .info-item {
      display: flex;
      margin-bottom: 0.5rem;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .info-label {
        font-weight: 500;
        margin-right: 0.5rem;
        min-width: 80px;
      }
      
      .info-value {
        color: var(--color-text-light);
      }
    }
  }
  
  .map-instructions {
    padding: 0.75rem;
    background-color: #f5f5f5;
    border-top: 1px solid #eee;
    font-size: 0.9rem;
    
    p {
      font-weight: 500;
      margin-bottom: 0.5rem;
    }
    
    ul {
      padding-left: 1.5rem;
      margin: 0;
      
      li {
        margin-bottom: 0.25rem;
        color: var(--color-text-light);
      }
    }
  }
}

@media (max-width: 768px) {
  .amap-container {
    .map-container {
      height: 300px;
    }
    
    .map-tools {
      flex-wrap: wrap;
      
      .tool-btn {
        margin-bottom: 0.5rem;
      }
    }
  }
}
</style> 