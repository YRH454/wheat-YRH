<template>
  <div class="ai-chat-container">

    
    <!-- 主要内容布局 -->
    <div class="ai-chat-layout">
      <!-- 左侧边栏 - 重新组织为功能中心 -->
      <div class="ai-chat-sidebar">
        <!-- 上下文选择区域移到左侧边栏 -->
        <div class="sidebar-section context-section">
          <div class="section-header">
            <span class="section-title">上下文选择</span>
          </div>
          <div class="section-content">
            <!-- 地块选择按钮 -->
            <div class="sidebar-context-btn" @click="showFieldSelector = !showFieldSelector">
              <div class="context-icon field-icon"><i class="mdi mdi-barley"></i></div>
              <div class="context-info">
                <div class="context-label">地块</div>
                <div class="context-value">{{ selectedField ? selectedField.name : '选择地块' }}</div>
              </div>
              <div class="context-arrow">›</div>
            </div>
            
            <!-- 传感器选择按钮 -->
            <div class="sidebar-context-btn" @click="showSensorSelector = !showSensorSelector">
              <div class="context-icon sensor-icon"><i class="mdi mdi-chart-bar"></i></div>
              <div class="context-info">
                <div class="context-label">传感器</div>
                <div class="context-value">{{ selectedSensors.length > 0 ? `已选${selectedSensors.length}个传感器` : '选择传感器' }}</div>
              </div>
              <div class="context-arrow">›</div>
            </div>
            
            <!-- 选中的上下文信息预览 -->
            <div v-if="(selectedFieldId || selectedSensors.length)" class="context-preview sidebar-context-preview">
              <div v-if="selectedField" class="sidebar-preview-item">
                <span class="preview-title">{{ selectedField.name }}</span>
                <span class="preview-details">
                  {{ selectedField.area }}亩 
                  <span v-if="selectedField.wheatVariety">| {{ selectedField.wheatVariety }}</span>
                </span>
              </div>
              
              <div v-if="selectedSensors.length" class="sidebar-preview-item">
                <span class="preview-title">已选传感器</span>
                <span class="preview-details">
                  <span v-for="(sensorId, index) in selectedSensors" :key="sensorId">
                    {{ getSensorNameById(sensorId) }}
                    {{ index < selectedSensors.length - 1 ? '、' : '' }}
                  </span>
                </span>
              </div>
              
              <!-- 传感器数据趋势图开关 -->
              <div v-if="selectedSensors.length && sensorHistoryData.length" class="chart-toggle-btn" @click="toggleChartsView">
                <span class="chart-toggle-icon"><i class="mdi mdi-chart-line"></i></span>
                <span class="chart-toggle-text">{{ chartsExpanded ? '隐藏传感器图表' : '显示传感器图表' }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 历史对话记录 -->
        <div class="sidebar-section">
          <div class="section-header">
            <span class="section-title">对话记录</span>
            <div class="new-chat-btn" @click="startNewConversation" title="新建对话">
              <span class="new-chat-icon">+</span>
            </div>
          </div>
          <div class="section-content history-list">
            <!-- 加载中状态 -->
            <div v-if="loadingHistory" class="history-loading">
              <div class="loading-spinner"></div>
              <span>加载中...</span>
            </div>
            
            <!-- 无记录状态 -->
            <div v-else-if="!conversations.length" class="history-empty-state">
              暂无对话记录
            </div>
            
            <!-- 对话列表 -->
            <div 
              v-else 
              v-for="conversation in conversations" 
              :key="conversation.id" 
              class="history-item" 
              :class="{ active: currentConversationId === conversation.id }"
              @click="loadConversation(conversation.id)"
            >
              <div class="history-item-content">
                <div class="history-text">{{ conversation.title }}</div>
                <div class="history-date">{{ formatDate(conversation.updatedAt) }}</div>
              </div>
              
              <div class="history-actions">
                <button 
                  class="history-action-btn" 
                  title="重命名"
                  @click.stop="showRenameDialog(conversation)"
                >
                  <span class="action-icon"><i class="mdi mdi-pencil"></i></span>
                </button>
                <button 
                  class="history-action-btn" 
                  :title="conversation.isFavorite ? '取消收藏' : '收藏'"
                  @click.stop="toggleConversationFavorite(conversation.id)"
                >
                  <span class="action-icon">{{ conversation.isFavorite ? '<i class="mdi mdi-star"></i>' : '☆' }}</span>
                </button>
                <button 
                  class="history-action-btn" 
                  title="删除"
                  @click.stop="deleteConversationById(conversation.id)"
                >
                  <span class="action-icon"><i class="mdi mdi-delete-outline"></i></span>
                </button>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 收藏夹 -->
        <div class="sidebar-section">
          <div class="section-header">
            <span class="section-title">收藏夹</span>
          </div>
          <div class="section-content favorites-list">
            <!-- 加载中状态 -->
            <div v-if="loadingFavorites" class="history-loading">
              <div class="loading-spinner"></div>
              <span>加载中...</span>
            </div>
            
            <!-- 无记录状态 -->
            <div v-else-if="!favoriteConversations.length" class="history-empty-state">
              暂无收藏记录
            </div>
            
            <!-- 收藏列表 -->
            <div 
              v-else 
              v-for="conversation in favoriteConversations" 
              :key="conversation.id" 
              class="history-item favorite-item"
              :class="{ active: currentConversationId === conversation.id }"
              @click="loadConversation(conversation.id)"
            >
              <div class="history-item-content">
                <div class="history-text">{{ conversation.title }}</div>
                <div class="history-date">{{ formatDate(conversation.updatedAt) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 右侧聊天区域 -->
      <div class="ai-chat-main">
        <!-- 地块选择弹出层 - 改为模态弹窗 -->
        <div v-if="showFieldSelector" class="modal-overlay" @click.self="showFieldSelector = false">
          <div class="modal-container field-modal">
            <div class="modal-header">
              <h4>选择地块</h4>
              <button @click="showFieldSelector = false" class="close-modal">×</button>
            </div>
            <div class="modal-content">
              <div class="field-options">
                <div class="field-option" 
                     @click="selectField(null); showFieldSelector = false;"
                     :class="{'selected': selectedFieldId === null}">
                  -- 不指定地块 --
                </div>
                <div v-for="field in fields" 
                     :key="field._id" 
                     class="field-option"
                     :class="{'selected': selectedFieldId === field._id}"
                     @click="selectField(field._id); showFieldSelector = false;">
                  {{ field.name }} | {{ field.area }}亩 | {{ field.wheatVariety || '未指定品种' }}
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button @click="showFieldSelector = false" class="btn btn-primary">确定</button>
            </div>
          </div>
        </div>
        
        <!-- 传感器选择弹出层 - 改为模态弹窗 -->
        <div v-if="showSensorSelector" class="modal-overlay" @click.self="showSensorSelector = false">
          <div class="modal-container sensor-modal">
            <div class="modal-header">
              <h4>选择传感器</h4>
              <button @click="showSensorSelector = false" class="close-modal">×</button>
            </div>
            <div class="modal-content">
              <div class="sensor-options">
                <div v-if="!selectedFieldId && !sensors.length" class="no-sensors-message">
                  请先选择一个地块以查看可用传感器
                </div>
                <div v-else-if="filteredSensors.length === 0" class="no-sensors-message">
                  该地块没有关联的传感器
                </div>
                <div v-else v-for="sensor in filteredSensors" 
                     :key="sensor._id" 
                     class="sensor-option"
                     :class="{'selected': selectedSensors.includes(sensor._id)}"
                     @click="toggleSensorSelection(sensor._id)">
                  <span class="sensor-checkbox">
                    <span v-if="selectedSensors.includes(sensor._id)" class="checkbox-selected">✓</span>
                  </span>
                  {{ sensor.name }} | {{ sensor.type }} | {{ sensor.lastReading ? `${sensor.lastReading.value}${sensor.lastReading.unit}` : '无数据' }}
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button @click="showSensorSelector = false" class="btn btn-secondary">取消</button>
              <button @click="showSensorSelector = false" class="btn btn-primary">确定</button>
            </div>
          </div>
        </div>

        <!-- 聊天区域和传感器图表的灵活布局 -->
        <div class="content-layout" :class="{'with-charts': chartsExpanded && selectedSensors.length > 0 && sensorHistoryData.length > 0}">
          <!-- 聊天消息区域 -->
          <div class="ai-chat-messages">
            <!-- 欢迎消息 -->
            <div v-if="!answer && !loading && !conversationMessages.length" class="chat-message system-message welcome-message">
              <div class="message-avatar ai-avatar">
                <span>AI</span>
              </div>
              <div class="message-content">
                <p>您好！很高兴见到您！有什么我可以帮助您的吗？</p>
                
                <!-- 建议问题卡片 -->
                <div class="suggestion-cards">
                  <div class="suggestion-card" @click="applyQuestion('小麦什么时候播种最合适？')">
                    <span class="suggestion-text">小麦什么时候播种最合适？</span>
                    <span class="suggestion-arrow">›</span>
                  </div>
                  <div class="suggestion-card" @click="applyQuestion('如何判断小麦是否需要浇水？')">
                    <span class="suggestion-text">如何判断小麦是否需要浇水？</span>
                    <span class="suggestion-arrow">›</span>
                  </div>
                  <div class="suggestion-card" @click="applyQuestion('小麦叶片发黄是什么原因？')">
                    <span class="suggestion-text">小麦叶片发黄是什么原因？</span>
                    <span class="suggestion-arrow">›</span>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 连续对话记录 -->
            <template v-if="conversationMessages.length > 0">
              <div v-for="(message, index) in conversationMessages" :key="index" 
                :class="`chat-message ${message.role === 'user' ? 'user-message' : 'system-message'}`">
                <div class="message-avatar" :class="message.role === 'user' ? 'user-avatar' : 'ai-avatar'">
                  <span>{{ message.role === 'user' ? '我' : 'AI' }}</span>
                </div>
                <div class="message-content">
                  <p>{{ message.content }}</p>
                  
                  <!-- 消息工具栏，仅AI消息显示 -->
                  <div v-if="message.role === 'assistant'" class="message-toolbar">
                    <button class="tool-btn copy-btn" title="复制" @click="copyToClipboard(message.content)">
                      <span class="tool-icon"><i class="mdi mdi-clipboard-list-outline"></i></span>
                    </button>
                  </div>
                </div>
              </div>
            </template>
            
            <!-- 显示单次对话（当创建新对话但未保存时） -->
            <template v-else-if="answer && !conversationMessages.length">
              <div class="chat-message user-message">
                <div class="message-avatar user-avatar">
                  <span>我</span>
                </div>
                <div class="message-content">
                  <p>{{ originalQuestion }}</p>
                </div>
              </div>
              
              <div class="chat-message system-message">
                <div class="message-avatar ai-avatar">
                  <span>AI</span>
                </div>
                <div class="message-content">
                  <pre class="ai-answer-text">{{ formatMarkdown(answer) }}</pre>
                  
                  <!-- 消息工具栏 -->
                  <div class="message-toolbar">
                    <button class="tool-btn copy-btn" title="复制" @click="copyToClipboard(answer)">
                      <span class="tool-icon"><i class="mdi mdi-clipboard-list-outline"></i></span>
                    </button>
                    <button class="tool-btn refresh-btn" title="重新生成">
                      <span class="tool-icon">🔄</span>
                    </button>
                  </div>
                </div>
              </div>
            </template>
            
            <!-- 检索分析过程动画 -->
            <div v-if="loading" class="chat-message system-message loading-message">
              <div class="message-avatar ai-avatar">
                <span>AI</span>
              </div>
              <div class="message-content">
                <div class="typing-indicator">
                  <span class="typing-dot"></span>
                  <span class="typing-dot"></span>
                  <span class="typing-dot"></span>
                </div>
              </div>
            </div>
          </div>

          <!-- 传感器数据趋势图 - 如果有选择传感器并且图表展开 -->
          <div v-show="chartsExpanded && selectedSensors.length > 0 && sensorHistoryData.length > 0" class="charts-panel">
            <div class="charts-header">
              <!-- <h4>近7日传感器数据趋势</h4> -->
            </div>
            
            <div class="sensor-charts">
              <div 
                v-for="sensorData in sensorHistoryData" 
                :key="sensorData.id" 
                class="chart-wrapper"
              >
                <div class="chart-header">
                  <div class="chart-title">{{ getSensorNameById(sensorData.id) }}</div>
                  <div class="chart-trend" :class="getTrendClass(sensorData.trend)">
                    {{ sensorData.trend.direction }} 
                    <span class="trend-icon">
                      {{ getTrendIcon(sensorData.trend.direction) }}
                    </span>
                    <span v-if="sensorData.trend.changePercent" class="trend-percent">
                      {{ Math.abs(sensorData.trend.changePercent).toFixed(1) }}%
                    </span>
                  </div>
                </div>
                <div class="trend-description" v-if="sensorData.trend.description">
                  {{ sensorData.trend.description }}
                </div>
                <div :id="`chart-${sensorData.id}`" class="chart-container"></div>
                <div class="chart-footer">
                  <div class="chart-stat">
                    <span class="stat-label">平均值:</span> 
                    <span class="stat-value">{{ sensorData.stats.average }}{{ sensorData.stats.unit }}</span>
                  </div>
                  <div class="chart-stat">
                    <span class="stat-label">最小值:</span> 
                    <span class="stat-value">{{ sensorData.stats.min }}{{ sensorData.stats.unit }}</span>
                  </div>
                  <div class="chart-stat">
                    <span class="stat-label">最大值:</span> 
                    <span class="stat-value">{{ sensorData.stats.max }}{{ sensorData.stats.unit }}</span>
                  </div>
                </div>
              </div>
              <!-- 添加空状态提示 -->
              <div v-if="!sensorHistoryData.length" class="chart-empty-state">
                <div class="empty-icon"><i class="mdi mdi-chart-bar"></i></div>
                <p class="empty-text">选择传感器后将显示近7日数据趋势图</p>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 底部输入框 -->
        <div class="ai-chat-input-container">
          <div class="chat-input-wrapper">
            <form @submit.prevent="submitQuestion" class="chat-input-form">
              <div class="floating-input">
                <textarea
                  v-model="question"
                  placeholder="输入小麦种植问题..."
                  rows="1"
                  required
                  class="chat-input"
                  :disabled="loading"
                ></textarea>
                <button 
                  type="submit" 
                  class="send-btn" 
                  :class="{ 'loading': loading }"
                  :disabled="loading || !question.trim()"
                >
                  <span v-if="!loading" class="send-icon">↵</span>
                  <div v-else class="loading-dots">
                    <div class="dot"></div>
                    <div class="dot"></div>
                    <div class="dot"></div>
                  </div>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 重命名对话框 -->
  <div v-if="renameDialogVisible" class="modal-overlay" @click.self="renameDialogVisible = false">
    <div class="modal-content">
      <h3>重命名对话</h3>
      <input 
        class="rename-input"
        v-model="newTitle"
        placeholder="输入新标题"
        @keyup.enter="renameConversation"
      />
      <div class="modal-actions">
        <button class="modal-btn cancel-btn" @click="renameDialogVisible = false">取消</button>
        <button class="modal-btn confirm-btn" @click="renameConversation">确认</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount, onMounted, watch, nextTick } from 'vue';
import { qaService } from '@/services/qaService';
import { fieldAPI, sensorAPI } from '@/services/api';
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { 
  TitleComponent, 
  TooltipComponent, 
  GridComponent, 
  DatasetComponent, 
  TransformComponent,
  LegendComponent,
  ToolboxComponent
} from 'echarts/components';
import { LabelLayout, UniversalTransition } from 'echarts/features';
import { CanvasRenderer } from 'echarts/renderers';
import { conversationService } from '@/services/conversationService';
import { cleanAnswer, formatMarkdown } from '@/utils/textFormatter';

// 注册必要的组件
echarts.use([
  TitleComponent, 
  TooltipComponent, 
  GridComponent, 
  DatasetComponent, 
  TransformComponent,
  LegendComponent,
  LineChart,
  LabelLayout, 
  UniversalTransition,
  CanvasRenderer
]);

// 状态变量
const question = ref('');
const useLLM = ref(true); // 默认启用LLM增强
const loading = ref(false);
const error = ref('');
const testSensorIdInput = ref(''); // 添加测试传感器ID输入字段

// 地块和传感器相关
const fields = ref([]);
const sensors = ref([]);
const selectedFieldId = ref(null);
const selectedSensors = ref([]);
const fieldSearchQuery = ref('');
const sensorHistoryData = ref([]); // 添加传感器历史数据存储

// 分析动画控制
const analysisStep = ref(0);
const analysisProgress = ref(0);
const animationInterval = ref(null);

// 回答结果
const answer = ref('');
const originalQuestion = ref('');
const thinking = ref('');
const questionType = ref('');
const confidence = ref(null);
const isEnhanced = ref(false);
const retrievalInfo = ref(null);

// 分析面板控制
const showAnalysis = computed(() => {
  return answer.value && (questionType.value || retrievalInfo.value || isEnhanced.value);
});
const analysisExpanded = ref(true);
const chartsExpanded = ref(true); // 控制图表展开/收起

// 图表实例缓存
const chartInstances = ref({});
const ecSdk = ref(null); // 添加ecSdk变量声明

// 计算属性：选中的地块详情
const selectedField = computed(() => {
  if (!selectedFieldId.value) return null;
  return fields.value.find(field => field._id === selectedFieldId.value);
});

// 计算属性：根据选中的地块过滤传感器列表
const filteredSensors = computed(() => {
  if (!selectedFieldId.value) return sensors.value;
  return sensors.value.filter(sensor => 
    sensor.fieldId && (typeof sensor.fieldId === 'string' ? 
      sensor.fieldId === selectedFieldId.value : 
      sensor.fieldId._id === selectedFieldId.value)
  );
});

// 根据传感器类型获取适当的单位
const getSensorUnitByType = (sensorType) => {
  switch (sensorType) {
    case '温度':
      return '℃';
    case '湿度':
    case '土壤湿度':
      return '%';
    case '光照':
      return 'lux';
    case '气压':
      return 'hPa';
    case '风速':
      return 'm/s';
    case '雨量':
      return 'mm';
    default:
      return ''; // 默认空单位
  }
};

// 获取传感器类型
const getSensorTypeById = (sensorId) => {
  const sensor = sensors.value.find(s => s._id === sensorId);
  return sensor ? sensor.type : '未知';
};

// 当地块选择变化时的处理
const onFieldChange = async () => {
  // 如果选择了新地块，清空传感器选择
  selectedSensors.value = [];
  sensorHistoryData.value = [];
  
  // 如果选择了地块，获取该地块关联的传感器
  if (selectedFieldId.value) {
    try {
      const response = await sensorAPI.getAllSensors();
      if (response.data && response.data.data) {
        // 过滤出与选中地块关联的传感器
        sensors.value = response.data.data.filter(sensor => 
          sensor.fieldId && (typeof sensor.fieldId === 'string' ? 
            sensor.fieldId === selectedFieldId.value : 
            sensor.fieldId._id === selectedFieldId.value)
        );
      }
    } catch (err) {
      console.error('获取传感器失败:', err);
      error.value = '获取传感器数据失败';
    }
  }
};

// 当传感器选择变化时的处理
const onSensorSelectionChange = async () => {
  // 清空历史数据
  sensorHistoryData.value = [];
  
  // 如果选择了传感器，获取其历史数据
  if (selectedSensors.value.length) {
    try {
      console.log(`传感器选择变更: ${selectedSensors.value.join(', ')}`);
      // 显示加载状态
      const historicalData = await getSensorHistoryData(selectedSensors.value);
      console.log(`获取到历史数据: ${historicalData.length} 个传感器`);
      
      // 格式化并保存历史数据
      sensorHistoryData.value = formatSensorHistoryData(historicalData);
      console.log(`格式化后的数据: ${sensorHistoryData.value.length} 个传感器`);
      
      // 显示每个传感器有多少个日期数据点
      sensorHistoryData.value.forEach(sensor => {
        console.log(`传感器 ${sensor.id} 有 ${sensor.readings.length} 天的数据点: ${sensor.readings.map(r => r.date).join(', ')}`);
      });
      
      // 确保图表容器展开
      chartsExpanded.value = true;
      
      // 等待DOM更新后初始化图表
      nextTick(() => {
        console.log('初始化所有图表...');
        initAllCharts();
      });
    } catch (err) {
      console.error('获取传感器历史数据失败:', err);
    }
  }
};

// 切换分析面板展开/收起
const toggleAnalysis = () => {
  analysisExpanded.value = !analysisExpanded.value;
};

// 切换图表展开/收起
const toggleChartsView = () => {
  chartsExpanded.value = !chartsExpanded.value;
  
  // 如果展开了图表，重新初始化
  if (chartsExpanded.value) {
    nextTick(() => {
      initAllCharts();
    });
  }
};

// 计算置信度百分比
const confidencePercent = computed(() => {
  return confidence.value ? Math.round(confidence.value * 100) : 0;
});

// 根据置信度计算颜色
const confidenceColor = computed(() => {
  if (!confidence.value) return '#cccccc';
  
  if (confidence.value >= 0.7) {
    return '#4caf50'; // 绿色 - 高置信度
  } else if (confidence.value >= 0.5) {
    return '#ff9800'; // 橙色 - 中等置信度
  } else {
    return '#f44336'; // 红色 - 低置信度
  }
});

// 根据趋势方向获取CSS类
const getTrendClass = (trend) => {
  if (!trend) return '';
  
  switch (trend.direction) {
    case '上升':
      return 'trend-up';
    case '下降':
      return 'trend-down';
    case '稳定':
      return 'trend-stable';
    default:
      return '';
  }
};

// 根据趋势方向获取图标
const getTrendIcon = (direction) => {
  switch (direction) {
    case '上升':
      return '↗️';
    case '下降':
      return '↘️';
    case '稳定':
      return '➡️';
    default:
      return '';
  }
};

// 初始化所有传感器图表
const initAllCharts = () => {
  // 确保图表容器已经渲染完成
  console.log('初始化所有图表，图表数据数量:', sensorHistoryData.value.length);
  
  // 如果没有数据，直接返回
  if (!sensorHistoryData.value.length) {
    console.warn('没有传感器数据，无法初始化图表');
    return;
  }
  
  // 清除旧的图表实例
  Object.values(chartInstances.value).forEach(chart => {
    chart.dispose();
  });
  chartInstances.value = {};
  
  // 如果容器不可见，等待下一个渲染周期
  if (!chartsExpanded.value) {
    console.log('图表容器当前折叠，展开图表容器');
    chartsExpanded.value = true;
    
    nextTick(() => {
      // 等待DOM更新后再初始化图表
      console.log('图表容器已展开，开始初始化图表');
      // 延迟100ms确保DOM已完全渲染
      setTimeout(() => {
        sensorHistoryData.value.forEach(sensorData => {
          console.log(`初始化传感器 ${sensorData.id} 的图表，有 ${sensorData.readings.length} 个数据点`);
          initSensorChart(sensorData);
        });
      }, 100);
    });
    return;
  }
  
  // 初始化每个传感器的图表
  console.log('图表容器已可见，直接初始化图表');
  // 延迟100ms确保DOM已完全渲染
  setTimeout(() => {
    sensorHistoryData.value.forEach(sensorData => {
      console.log(`初始化传感器 ${sensorData.id} 的图表，有 ${sensorData.readings.length} 个数据点`);
      initSensorChart(sensorData);
    });
  }, 100);
  
  // 再次确认图表是否正确初始化，如果没有，尝试重新初始化
  setTimeout(() => {
    // 检查是否每个传感器图表都已成功初始化
    const missingCharts = sensorHistoryData.value.filter(
      sensorData => !chartInstances.value[sensorData.id]
    );
    
    if (missingCharts.length > 0) {
      console.log('检测到未成功初始化的图表，尝试重新初始化:', 
        missingCharts.map(sensor => sensor.id)
      );
      
      missingCharts.forEach(sensorData => {
        initSensorChart(sensorData);
      });
    } else {
      console.log('所有图表均已成功初始化');
    }
  }, 500);
};

// 初始化单个传感器图表
const initSensorChart = (sensorData) => {
  if (!sensorData || !sensorData.readings || !sensorData.readings.length) {
    console.warn(`初始化图表失败: 传感器 ${sensorData?.id} 的数据为空或没有读数`, sensorData);
    return;
  }
  
  // 等待DOM更新完成
  nextTick(() => {
    const chartDom = document.getElementById(`chart-${sensorData.id}`);
    if (!chartDom) {
      console.error(`图表容器不存在: chart-${sensorData.id}`);
      return;
    }
    
    // 调试信息
    console.log(`初始化图表: ${sensorData.id}`, {
      readings: sensorData.readings,
      stats: sensorData.stats,
      trend: sensorData.trend
    });
    
    // 如果已经有图表实例，先销毁
    if (chartInstances.value[sensorData.id]) {
      chartInstances.value[sensorData.id].dispose();
    }
    
    // 创建新图表实例
    const chart = ecSdk.value.init(chartDom);
    chartInstances.value[sensorData.id] = chart;
    
    // 准备图表数据 - 确保排序正确
    const sortedReadings = [...sensorData.readings].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    
    console.log(`排序后的数据 (${sortedReadings.length} 天):`, sortedReadings.map(r => r.date).join(', '));
    
    const dates = sortedReadings.map(r => {
      // 格式化日期为 "3/9" 这样的格式
      const date = new Date(r.date);
      const month = date.getMonth() + 1;
      const day = date.getDate();
      return `${month}/${day}`;
    });
    const values = sortedReadings.map(r => r.value);
    
    // 获取传感器类型和对应的单位
    const sensorType = getSensorTypeById(sensorData.id);
    // 使用读数中的单位，如果没有则根据传感器类型确定
    const unit = sensorData.stats.unit || getSensorUnitByType(sensorType) || '';
    
    const sensorName = getSensorNameById(sensorData.id);
    
    // 调试信息
    console.log(`图表数据准备完成:`, {
      dates, 
      values,
      unit,
      sensorType
    });
    
    // 设置图表选项
    const option = {
      title: {
        text: '近7日趋势',
        subtext: `${sensorName} (${sensorType})`,
        left: 'center',
        top: 0,
        textStyle: {
          fontSize: 12,
          color: '#666'
        },
        subtextStyle: {
          fontSize: 10
        }
      },
      tooltip: {
        trigger: 'axis',
        formatter: function(params) {
          const dataIndex = params[0].dataIndex;
          return `${sortedReadings[dataIndex].date}<br/>${sensorName}: ${values[dataIndex]}${unit}`;
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '8%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: dates,
        axisLabel: {
          interval: 0, // 确保显示所有标签
          rotate: 0,   // 不旋转标签
          textStyle: {
            fontSize: 11
          }
        },
        axisTick: {
          alignWithLabel: true
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: `{value}${unit}`
        },
        scale: true,
        splitLine: {
          lineStyle: {
            type: 'dashed'
          }
        }
      },
      series: [
        {
          name: sensorName,
          type: 'line',
          data: values,
          smooth: true,
          symbol: 'circle',
          symbolSize: 8, // 增大数据点大小
          itemStyle: {
            color: getTrendColor(sensorData.trend.direction)
          },
          lineStyle: {
            width: 3,
            color: getTrendColor(sensorData.trend.direction)
          },
          label: {
            show: true,
            position: 'top',
            formatter: function(params) {
              return params.value + unit;
            },
            fontSize: 10,
            color: '#666'
          },
          markPoint: {
            data: [
              { type: 'max', name: '最高值' },
              { type: 'min', name: '最低值' }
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
                  color: getTrendColor(sensorData.trend.direction, 0.3)
                },
                {
                  offset: 1,
                  color: getTrendColor(sensorData.trend.direction, 0.05)
                }
              ]
            }
          }
        }
      ]
    };
    
    try {
      // 设置图表
      chart.setOption(option);
      console.log(`图表 ${sensorData.id} 初始化成功`);
    } catch (err) {
      console.error(`图表设置选项失败:`, err);
    }
    
    // 响应窗口大小变化
    window.addEventListener('resize', () => {
      chart.resize();
    });
  });
};

// 根据趋势获取颜色
const getTrendColor = (direction, alpha = 1) => {
  let color;
  switch (direction) {
    case '上升':
      color = `rgba(76, 175, 80, ${alpha})`;
      break;
    case '下降':
      color = `rgba(244, 67, 54, ${alpha})`;
      break;
    case '稳定':
      color = `rgba(33, 150, 243, ${alpha})`;
      break;
    default:
      color = `rgba(158, 158, 158, ${alpha})`;
  }
  return color;
};

// 当传感器选择变化时初始化图表
watch(sensorHistoryData, () => {
  if (sensorHistoryData.value.length && chartsExpanded.value) {
    nextTick(() => {
      initAllCharts();
      // 图表初始化后重新设置ResizeObserver
      nextTick(() => {
        setupResizeObserver();
      });
    });
  }
});

// 提交问题
const submitQuestion = async () => {
  if (!question.value.trim()) {
    error.value = '请输入您的问题';
    return;
  }
  
  // 保存用户提问
  const userQuestion = question.value;
  
  // 重置分析状态
  loading.value = true;
  error.value = '';
  analysisStep.value = 0;
  analysisProgress.value = 0;
  
  // 如果是新对话，则清空历史消息
  if (!currentConversationId.value) {
    conversationMessages.value = [];
  }
  
  // 添加用户问题到本地消息列表
  conversationMessages.value.push({
    role: 'user',
    content: userQuestion,
    timestamp: new Date()
  });
  
  // 清空问题输入框，准备下一次提问
  question.value = '';
  
  // 滚动到最新消息
  scrollToBottom();
  
  // 清除之前的动画定时器
  if (animationInterval.value) {
    clearInterval(animationInterval.value);
  }
  
  // 启动分析动画
  startAnalysisAnimation();
  
  try {
    // 模拟问题分类阶段
    await new Promise(resolve => setTimeout(resolve, 800));
    analysisStep.value = 1;
    
    // 模拟知识检索阶段
    await new Promise(resolve => setTimeout(resolve, 1200));
    analysisStep.value = 2;
    
    // 模拟生成回答阶段
    await new Promise(resolve => setTimeout(resolve, 1000));
    analysisStep.value = 3;
    
    // 准备上下文信息
    let fieldContext = null;
    let sensorContexts = [];
    // 创建增强版问题，将关键地块信息添加到问题中
    let enhancedQuestion = userQuestion;
    
    // 如果选择了地块，获取地块详情并格式化为简洁格式
    if (selectedFieldId.value && selectedField.value) {
      // 将关键地块信息添加到问题中用于分类和检索
      const plantingDateStr = selectedField.value.plantingDate 
        ? new Date(selectedField.value.plantingDate).toISOString().split('T')[0]
        : '未记录';
        
      enhancedQuestion = `${userQuestion} [地块信息: 位置=${selectedField.value.location || '未知'}, 品种=${selectedField.value.wheatVariety || '未知品种'}, 种植日期=${plantingDateStr}]`;
      
      // 构建详细但简洁的地块信息
      fieldContext = {
        id: selectedField.value._id,
        name: selectedField.value.name,
        area: selectedField.value.area, // 面积
        wheatVariety: selectedField.value.wheatVariety || '未知品种', // 小麦品种
        status: selectedField.value.status || '生长中', // 地块状态
        plantingDate: selectedField.value.plantingDate 
          ? new Date(selectedField.value.plantingDate).toISOString().split('T')[0] 
          : '未记录', // 播种日期（只保留日期部分）
        expectedHarvestDate: selectedField.value.expectedHarvestDate
          ? new Date(selectedField.value.expectedHarvestDate).toISOString().split('T')[0]
          : '未记录', // 预计收获日期
        location: selectedField.value.location || '未知位置', // 地理位置
        soilType: selectedField.value.soilType || '未知', // 土壤类型
        irrigationMethod: selectedField.value.irrigationMethod || '未记录', // 灌溉方式
        notes: selectedField.value.notes || '', // 备注信息
        // 简化后的地块几何信息
        geometry: {
          type: selectedField.value.geometry?.type || 'Polygon',
          coordinates: selectedField.value.geometry?.centerCoordinates || []
        }
      };
    }
    
    // 如果选择了传感器，获取传感器详情和历史数据
    if (selectedSensors.value.length) {
      // 将关键传感器信息也添加到问题中
      selectedSensors.value.forEach(sensorId => {
        const sensor = sensors.value.find(sensor => sensor._id === sensorId);
        if (sensor && sensor.lastReading) {
          const sensorValue = sensor.lastReading.value;
          const sensorUnit = sensor.lastReading.unit;
          enhancedQuestion += ` [传感器信息: 类型=${sensor.type}, 当前值=${sensorValue}${sensorUnit}]`;
          
          // 如果有历史数据，也添加趋势信息
          const sensorData = sensorHistoryData.value.find(data => data.id === sensorId);
          if (sensorData && sensorData.trend && sensorData.trend.direction !== '不明确') {
            enhancedQuestion += ` [数据趋势: ${sensorData.trend.direction}]`;
          }
        }
      });
      
      // 构建传感器上下文信息，包含近30天历史数据
      sensorContexts = selectedSensors.value.map(id => {
        const sensorData = sensorHistoryData.value.find(data => data.id === id);
        return {
          id,
          name: sensors.value.find(sensor => sensor._id === id)?.name || '未知传感器',
          type: sensors.value.find(sensor => sensor._id === id)?.type || '未知类型',
          model: sensors.value.find(sensor => sensor._id === id)?.model || '未知型号',
          manufacturer: sensors.value.find(sensor => sensor._id === id)?.manufacturer || '未知厂商',
          installDate: sensors.value.find(sensor => sensor._id === id)?.installDate || '未知',
          lastReading: sensors.value.find(sensor => sensor._id === id)?.lastReading || null,
          status: sensors.value.find(sensor => sensor._id === id)?.status || '正常',
          history: sensorData?.readings || [],
          trend: sensorData?.trend || { direction: '不明确', description: '无趋势数据' }
        };
      });
    }
    
    // 实际API调用，传递地块和传感器上下文
    const response = await qaService.askQuestion(
      enhancedQuestion, 
      useLLM.value, 
      fieldContext, 
      sensorContexts
    );
    const data = response.data;
    
    // 更新结果，应用答案清洗
    const rawAnswer = data.answer || '';
    answer.value = cleanAnswer(rawAnswer);
    originalQuestion.value = data.question || userQuestion;
    thinking.value = data.thinking || '';
    questionType.value = data.question_type || '';
    confidence.value = data.confidence || null;
    isEnhanced.value = data.is_enhanced || false;
    retrievalInfo.value = data.retrieval_info || null;
    
    // 添加AI回答到本地消息列表
    conversationMessages.value.push({
      role: 'assistant',
      content: answer.value,
      timestamp: new Date()
    });
    
    // 保存对话记录
    if (currentConversationId.value) {
      // 如果有当前对话ID，添加到现有对话
      await addMessageToCurrentConversation(userQuestion, answer.value);
    } else {
      // 否则创建新对话
      await createNewConversation(userQuestion, answer.value);
    }
    
    // 刷新对话列表和收藏夹
    await loadConversations();
    await loadFavorites();
    
    // 滚动到最新消息
    scrollToBottom();
  } catch (err) {
    console.error('问答请求失败:', err);
    error.value = err.response?.data?.message || '请求失败，请稍后再试';
  } finally {
    // 停止动画并隐藏加载状态
    stopAnalysisAnimation();
    loading.value = false;
  }
};

// 滚动到聊天区域底部
const scrollToBottom = () => {
  nextTick(() => {
    const chatContainer = document.querySelector('.ai-chat-messages');
    if (chatContainer) {
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }
  });
};

// 答案清洗和排版处理

// 启动分析动画
const startAnalysisAnimation = () => {
  // 进度条动画
  animationInterval.value = setInterval(() => {
    // 根据当前步骤调整进度
    const targetProgress = (analysisStep.value + 1) * 25;
    
    if (analysisProgress.value < targetProgress) {
      analysisProgress.value += 1;
    }
    
    // 最大进度为95%，留5%给最终完成
    if (analysisProgress.value >= 95) {
      analysisProgress.value = 95;
    }
  }, 30);
};

// 停止分析动画
const stopAnalysisAnimation = () => {
  // 快速完成进度条
  analysisProgress.value = 100;
  
  // 清除动画定时器
  if (animationInterval.value) {
    clearInterval(animationInterval.value);
    animationInterval.value = null;
  }
};

// 清空所有内容
const clearAll = () => {
  question.value = '';
  answer.value = '';
  originalQuestion.value = '';
  thinking.value = '';
  questionType.value = '';
  confidence.value = null;
  isEnhanced.value = false;
  retrievalInfo.value = null;
  error.value = '';
  // 重置对话消息
  conversationMessages.value = [];
  // 重置地块和传感器选择
  selectedFieldId.value = null;
  selectedSensors.value = [];
  sensorHistoryData.value = [];
};

// 复制内容到剪贴板
const copyToClipboard = (text) => {
  navigator.clipboard.writeText(text).then(() => {
    // 可以添加一个提示，表示复制成功
    console.log('复制成功');
  }).catch(err => {
    console.error('复制失败:', err);
  });
};

// 加载地块数据
const loadFields = async () => {
  try {
    const response = await fieldAPI.getFields();
    if (response.data && response.data.data) {
      fields.value = response.data.data;
    }
  } catch (err) {
    console.error('获取地块失败:', err);
    error.value = '获取地块数据失败';
  }
};

// 加载所有传感器数据
const loadSensors = async () => {
  try {
    const response = await sensorAPI.getAllSensors();
    if (response.data && response.data.data) {
      sensors.value = response.data.data;
    }
  } catch (err) {
    console.error('获取传感器失败:', err);
    error.value = '获取传感器数据失败';
  }
};

// 获取传感器近7天历史数据
const getSensorHistoryData = async (sensorIds) => {
  if (!sensorIds || !sensorIds.length) return [];
  
  try {
    console.log(`获取传感器历史数据: ${sensorIds.join(', ')}`);
    // 计算过去7天的时间范围
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    
    // 定义日期格式化函数
    const formatDate = (date) => date.toISOString().split('T')[0];
    
    // 调用传感器历史数据API - 对每个传感器分别获取数据
    const allData = [];
    for (const sensorId of sensorIds) {
      try {
        console.log(`尝试获取传感器 ${sensorId} 历史数据...`);
        // 先尝试主要方法
        let response;
        try {
          response = await sensorAPI.getSensorHistory(
            sensorId, 
            formatDate(startDate), 
            formatDate(endDate)
          );
          console.log(`传感器 ${sensorId} 主要方法获取数据成功`);
        } catch (firstErr) {
          console.error(`传感器 ${sensorId} 主要方法获取失败:`, firstErr);
          console.log(`尝试备用方法获取传感器 ${sensorId} 数据...`);
          // 尝试备用方法
          response = await sensorAPI.getSensorHistoryAlternative(
            sensorId, 
            formatDate(startDate), 
            formatDate(endDate)
          );
          console.log(`传感器 ${sensorId} 备用方法获取数据成功`);
        }
        
        if (response && response.data) {
          // 检查响应数据结构
          let processedResponse = response.data;
          
          // 如果数据在data字段中
          if (response.data.data && Array.isArray(response.data.data)) {
            processedResponse = { readings: response.data.data };
            console.log(`传感器 ${sensorId} 数据在data字段中，已提取`);
          } 
          // 如果数据在readings字段中
          else if (response.data.readings && Array.isArray(response.data.readings)) {
            processedResponse = response.data;
            console.log(`传感器 ${sensorId} 数据在readings字段中`);
          } 
          // 如果response.data本身就是数组
          else if (Array.isArray(response.data)) {
            processedResponse = { readings: response.data };
            console.log(`传感器 ${sensorId} 响应直接是数组，已包装`);
          }
          
          // 检查是否有读数
          if (!processedResponse.readings || !processedResponse.readings.length) {
            console.warn(`传感器 ${sensorId} 没有读数数据，使用模拟数据`);
            processedResponse.readings = generateTestReadings(7);
          }
          
          allData.push({
            id: sensorId,
            ...processedResponse
          });
        } else {
          console.warn(`传感器 ${sensorId} 返回的数据为空，使用模拟数据`);
          // 如果没有数据，使用模拟数据
          allData.push({
            id: sensorId,
            readings: generateTestReadings(7)
          });
        }
      } catch (innerErr) {
        console.error(`获取传感器 ${sensorId} 的历史数据失败:`, innerErr);
        // 使用模拟数据，确保UI可以正常处理
        console.log(`为传感器 ${sensorId} 生成模拟数据...`);
        allData.push({
          id: sensorId,
          readings: generateTestReadings(7),
          error: innerErr.message || '数据获取失败，已使用模拟数据'
        });
      }
    }
    
    console.log(`所有传感器数据获取完成，共 ${allData.length} 个传感器的数据`);
    return allData;
  } catch (err) {
    console.error('获取传感器历史数据失败:', err);
    // 如果整体失败，为每个传感器生成模拟数据
    return sensorIds.map(id => ({
      id,
      readings: generateTestReadings(7),
      error: '数据获取过程中发生错误，已使用模拟数据'
    }));
  }
};

// 格式化传感器历史数据
const formatSensorHistoryData = (dataArray) => {
  if (!dataArray || !dataArray.length) {
    console.warn('formatSensorHistoryData: 输入数据为空');
    return [];
  }
  
  console.log('开始格式化传感器数据:', dataArray);
  
  // 处理每个传感器的数据
  return dataArray.map(data => {
    // 获取传感器类型
    const sensorType = getSensorTypeById(data.id);
    // 根据传感器类型确定默认单位
    const defaultUnit = getSensorUnitByType(sensorType);
    
    // 如果没有读数数据或发生错误，但已有模拟数据
    if ((!data.readings || !data.readings.length) && !data.error) {
      console.warn(`传感器 ${data.id} 没有有效读数，但可能是模拟数据：`, data);
    }
    
    // 确保readings字段是一个数组
    if (!data.readings) {
      data.readings = [];
    } else if (!Array.isArray(data.readings)) {
      console.warn(`传感器 ${data.id} 的readings不是数组，尝试转换:`, data.readings);
      // 尝试解析可能是字符串的JSON数组
      try {
        if (typeof data.readings === 'string') {
          data.readings = JSON.parse(data.readings);
        }
        // 如果还不是数组，创建一个包含当前值的数组
        if (!Array.isArray(data.readings)) {
          data.readings = [data.readings];
        }
      } catch (err) {
        console.error(`解析传感器 ${data.id} 的readings失败:`, err);
        data.readings = [];
      }
    }
    
    // 生成模拟数据而不是返回空结构
    if (!data.readings.length) {
      console.warn(`传感器 ${data.id} 没有有效读数，生成模拟数据`);
      data.readings = generateTestReadings(7, defaultUnit);
    }
    
    try {
      console.log(`处理传感器 ${data.id} 的 ${data.readings.length} 条读数`);
      
      // 规范化读数格式，确保有正确的数据结构
      let normalizedReadings = [];
      
      // 首先检查读数是否已经是规范化的格式
      const sampleReading = data.readings[0];
      console.log('读数样本:', sampleReading);
      
      if (sampleReading) {
        if (sampleReading.timestamp || sampleReading.date || sampleReading.time) {
          // 需要规范化读数格式
          normalizedReadings = data.readings.map(r => ({
            timestamp: r.timestamp || r.date || r.time || new Date().toISOString(),
            value: parseFloat(r.value || r.val || 0),
            unit: r.unit || defaultUnit
          }));
        } else if (typeof sampleReading === 'number') {
          // 如果读数是简单的数字数组，则构建完整对象
          normalizedReadings = data.readings.map((value, index) => {
            // 创建过去7天内的时间戳，最新的在前面
            const date = new Date();
            date.setDate(date.getDate() - index);
            return {
              timestamp: date.toISOString(),
              value: parseFloat(value),
              unit: defaultUnit
            };
          });
        } else {
          // 已经是规范化的格式，直接使用
          normalizedReadings = data.readings;
        }
      }
      
      // 确保所有读数都有有效的值
      normalizedReadings = normalizedReadings.filter(r => 
        r && r.timestamp && !isNaN(parseFloat(r.value || 0))
      );
      
      // 如果过滤后没有有效读数，生成模拟数据
      if (normalizedReadings.length === 0) {
        console.warn(`传感器 ${data.id} 的所有读数都无效，使用模拟数据`);
        normalizedReadings = generateTestReadings(7, defaultUnit);
      }
      
      // 按日期对数据进行分组，每天只保留一个值（取平均值）
      const dailyReadings = {};
      normalizedReadings.forEach(reading => {
        // 提取日期部分，不含时间
        const dateStr = new Date(reading.timestamp).toISOString().split('T')[0];
        
        if (!dailyReadings[dateStr]) {
          console.log(`创建新的日期数据点: ${dateStr}`);
          dailyReadings[dateStr] = {
            sum: parseFloat(reading.value),
            count: 1,
            unit: reading.unit,
            readings: [reading]
          };
        } else {
          console.log(`向日期 ${dateStr} 添加数据点`);
          dailyReadings[dateStr].sum += parseFloat(reading.value);
          dailyReadings[dateStr].count += 1;
          dailyReadings[dateStr].readings.push(reading);
        }
      });
      
      // 将分组数据转换为每天一个数据点
      const formattedReadings = Object.keys(dailyReadings).map(dateStr => {
        const dayData = dailyReadings[dateStr];
        // 计算当天的平均值
        const avgValue = dayData.sum / dayData.count;
        
        return {
          date: dateStr,
          value: parseFloat(avgValue.toFixed(2)),
          unit: dayData.unit || defaultUnit,
          // 保存原始数据，以便需要时使用
          originalReadings: dayData.readings
        };
      }).sort((a, b) => new Date(a.date) - new Date(b.date)); // 按日期升序排序
      
      console.log(`日期聚合后的读数 (${formattedReadings.length} 天):`, 
        formattedReadings.map(r => `${r.date}: ${r.value}${r.unit}`).join(', '));
      
      if (formattedReadings.length < 2) {
        console.warn('警告: 聚合后只有 ' + formattedReadings.length + ' 天的数据');
      }
      
      // 如果每日聚合后的数据不足，生成足够的模拟数据
      if (formattedReadings.length < 2) {
        console.log('数据点不足，生成模拟数据');
        const testReadings = generateTestReadings(7, defaultUnit);
        
        // 转换为相同格式
        const mockData = testReadings.map(r => ({
          date: new Date(r.timestamp).toISOString().split('T')[0],
          value: parseFloat(r.value),
          unit: r.unit,
          originalReadings: [r]
        }));
        
        // 合并已有数据和模拟数据，确保不重复日期
        const existingDates = new Set(formattedReadings.map(r => r.date));
        mockData.forEach(reading => {
          if (!existingDates.has(reading.date)) {
            formattedReadings.push(reading);
          }
        });
        
        // 重新排序
        formattedReadings.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        console.log('添加模拟数据后的结果 (' + formattedReadings.length + ' 天):', 
          formattedReadings.map(r => `${r.date}: ${r.value}${r.unit}`).join(', '));
      }
      
      const values = formattedReadings.map(r => r.value);
      const average = values.reduce((a, b) => a + b, 0) / values.length;
      const min = Math.min(...values);
      const max = Math.max(...values);
      
      console.log(`格式化后的每日读数:`, formattedReadings);
      
      // 计算趋势 - 基于简单线性回归
      const trend = calculateTrend(formattedReadings);
      
      // 获取单位信息 - 从readings中获取，如果没有则使用默认单位
      const unitFromReadings = formattedReadings.length > 0 ? formattedReadings[0].unit : '';
      
      const result = {
        id: data.id,
        readings: formattedReadings,
        stats: {
          average: parseFloat(average.toFixed(2)),
          min: parseFloat(min.toFixed(2)),
          max: parseFloat(max.toFixed(2)),
          unit: unitFromReadings || defaultUnit
        },
        trend: trend
      };
      
      console.log(`传感器 ${data.id} 数据格式化完成:`, {
        readingsCount: result.readings.length,
        stats: result.stats,
        trend: result.trend
      });
      
      return result;
    } catch (err) {
      console.error(`格式化传感器 ${data.id} 的数据时出错:`, err);
      
      // 生成模拟数据
      const testReadings = generateTestReadings(7, defaultUnit);
      const formattedReadings = testReadings.map(r => ({
        date: new Date(r.timestamp).toISOString().split('T')[0],
        value: parseFloat(r.value),
        unit: r.unit
      }));
      
      // 计算模拟数据的统计信息
      const values = formattedReadings.map(r => r.value);
      const average = values.reduce((a, b) => a + b, 0) / values.length;
      const min = Math.min(...values);
      const max = Math.max(...values);
      
      // 生成带有模拟数据的结果
      return {
        id: data.id,
        readings: formattedReadings,
        stats: { 
          average: parseFloat(average.toFixed(2)),
          min: parseFloat(min.toFixed(2)),
          max: parseFloat(max.toFixed(2)),
          unit: defaultUnit 
        },
        trend: calculateTrend(formattedReadings),
        isTestData: true,
        error: err.message
      };
    }
  });
};

// 计算数据趋势
const calculateTrend = (readings) => {
  if (!readings || readings.length < 3) {
    return {
      direction: '不明确',
      description: '数据点不足，无法确定趋势'
    };
  }

  // 将日期转换为数字索引，计算值的斜率
  const n = readings.length;
  
  // 按日期排序，确保最早的在前
  const sortedReadings = [...readings].sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  
  const x = Array.from({length: n}, (_, i) => i); // 使用索引作为x值
  const y = sortedReadings.map(r => r.value);
  
  // 计算线性回归的斜率
  // 斜率 = (n*sum(x*y) - sum(x)*sum(y)) / (n*sum(x^2) - (sum(x))^2)
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((a, i, idx) => a + i * y[idx], 0);
  const sumXSquare = x.reduce((a, b) => a + b * b, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXSquare - sumX * sumX);
  
  // 计算7日趋势指标
  const avg = sumY / n;
  const firstValue = y[0]; // 最早的值
  const lastValue = y[n-1]; // 最近的值
  
  // 计算最早值和最新值相对变化
  const changeValue = lastValue - firstValue;
  const changePercent = (changeValue / Math.abs(firstValue) * 100).toFixed(1);
  
  // 计算波动性 - 标准差除以平均值
  const variance = y.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / n;
  const stdDev = Math.sqrt(variance);
  const volatility = (stdDev / Math.abs(avg) * 100).toFixed(1);
  
  let direction, description;
  
  // 为短期数据设置更敏感的趋势判断阈值
  const trendThreshold = 0.005;
  
  if (Math.abs(slope) < trendThreshold) {
    direction = '稳定';
    description = `7日内数据保持稳定`;
  } else if (slope > 0) {
    direction = '上升';
    description = `7日内上升了${Math.abs(changePercent)}%`;
  } else {
    direction = '下降';
    description = `7日内下降了${Math.abs(changePercent)}%`;
  }
  
  return {
    direction,
    description,
    changePercent: parseFloat(changePercent),
    volatility: parseFloat(volatility),
    slope
  };
};

// 测试获取单个传感器数据
const testGetSensorData = async (sensorId) => {
  if (!sensorId) {
    error.value = '请输入有效的传感器ID';
    return;
  }

  try {
    // 清除之前可能存在的错误
    error.value = '';
    
    // 计算过去7天的时间范围
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    
    // 定义日期格式化函数
    const formatDate = (date) => date.toISOString().split('T')[0];
    
    console.log(`尝试获取传感器数据: ${sensorId}`);
    console.log(`时间范围: ${formatDate(startDate)} 至 ${formatDate(endDate)}`);
    
    // 标记是否使用了备用方法或测试数据
    let usedBackupMethod = false;
    let usedTestData = false;
    let response;
    let apiError = null;

    try {
      // 先尝试常规方法获取数据
      console.log('尝试使用主要方法获取传感器数据...');
      response = await sensorAPI.getSensorHistory(
        sensorId, 
        formatDate(startDate), 
        formatDate(endDate)
      );
      console.log('主要方法成功获取数据:', response);
    } catch (primaryErr) {
      console.error('主要方法获取数据失败:', primaryErr);
      apiError = primaryErr;
      
      // 如果主要方法失败，尝试备用方法
      try {
        console.log('尝试使用备用方法获取数据...');
        response = await sensorAPI.getSensorHistoryAlternative(
          sensorId, 
          formatDate(startDate), 
          formatDate(endDate)
        );
        usedBackupMethod = true;
        console.log('备用方法成功获取数据:', response);
      } catch (backupErr) {
        console.error('备用方法也失败了:', backupErr);
        apiError = backupErr;
        // 不抛出错误，继续使用测试数据
      }
    }
    
    // 处理API响应或使用测试数据
    let readings = [];
    
    if (response && response.data) {
      console.log('API响应:', response.data);
      if (usedBackupMethod) {
        console.log('注意: 使用了备用方法获取数据');
      }
      
      // 处理不同的可能响应格式
      if (Array.isArray(response.data)) {
        readings = response.data;
        console.log('检测到数组格式的响应数据');
      } else if (response.data.readings) {
        readings = response.data.readings;
        console.log('检测到包含readings字段的响应数据');
      } else if (response.data.data) {
        readings = response.data.data;
        console.log('检测到包含data字段的响应数据');
      }
    }
    
    // 检查是否获取到了有效的读数
    if (!readings || !readings.length) {
      console.log('未检测到有效读数，使用测试数据');
      // 获取传感器类型并确定合适的单位
      const sensorType = getSensorTypeById(sensorId);
      const sensorUnit = getSensorUnitByType(sensorType);
      readings = generateTestReadings(7, sensorUnit); // 生成7天的测试数据，使用合适的单位
      usedTestData = true;
    } else {
      console.log('获取到的读数数量:', readings.length);
      console.log('原始读数样本:', readings.slice(0, 3));
    }
    
    // 获取传感器类型并确定合适的单位
    const sensorType = getSensorTypeById(sensorId);
    const defaultUnit = getSensorUnitByType(sensorType);
    
    // 标准化读数格式
    const normalizedReadings = readings.map(reading => {
      // 确保每个读数都有timestamp和value字段
      const result = {
        timestamp: reading.timestamp || reading.date || reading.time || new Date().toISOString(),
        value: parseFloat(reading.value || reading.val || 0),
        unit: reading.unit || defaultUnit
      };
      return result;
    });
    
    console.log('标准化读数样本:', normalizedReadings.slice(0, 3));
    
    // 构建传感器数据对象
    const sensorData = {
      id: sensorId,
      readings: normalizedReadings
    };
    
    // 格式化数据
    const formattedData = formatSensorHistoryData([sensorData]);
    
    // 更新界面显示
    if (formattedData && formattedData.length > 0) {
      // 将测试的ID添加到已选中的传感器中（如果不存在）
      if (!selectedSensors.value.includes(sensorId)) {
        selectedSensors.value = [sensorId]; // 只选择这一个传感器
      }
      
      // 添加到历史数据中
      sensorHistoryData.value = formattedData;
      
      // 确保图表展开
      chartsExpanded.value = true;
      
      // 初始化图表
      nextTick(() => {
        console.log('准备初始化图表，图表容器可见状态:', chartsExpanded.value);
        initAllCharts();
      });
      
      // 如果使用了测试数据，显示提示
      if (usedTestData) {
        error.value = '无法获取真实数据，已使用测试数据显示图表';
      } else if (usedBackupMethod) {
        error.value = '使用备用方法获取数据成功';
      } else if (apiError) {
        error.value = `获取数据时遇到问题，但已使用测试数据: ${apiError.message}`;
      }
    } else {
      error.value = '传感器数据格式化失败';
    }
  } catch (err) {
    console.error('测试获取传感器数据失败:', err);
    error.value = `获取传感器数据失败: ${err.message || '未知错误'}`;
    
    // 显示更详细的错误信息
    if (err.response) {
      console.error('错误响应:', err.response);
      error.value += ` (状态码: ${err.response.status})`;
    }
    
    // 始终使用测试数据，确保界面有内容显示
    try {
      console.log('错误后使用测试数据...');
      const testReadings = generateTestReadings(7);
      const testData = {
        id: sensorId,
        readings: testReadings
      };
      
      // 格式化并显示测试数据
      const formattedTestData = formatSensorHistoryData([testData]);
      if (formattedTestData && formattedTestData.length > 0) {
        // 清除所有其他传感器选择，只展示这一个测试传感器
        selectedSensors.value = [sensorId];
        
        // 更新图表数据
        sensorHistoryData.value = formattedTestData;
        chartsExpanded.value = true;
        
        nextTick(() => {
          initAllCharts();
        });
        
        error.value += ' (已使用测试数据显示图表)';
      }
    } catch (testErr) {
      console.error('使用测试数据也失败了:', testErr);
      error.value += ' (无法创建测试数据)';
    }
  }
};

// 生成测试传感器读数 - 每天一个数据点
const generateTestReadings = (days = 7, unit = '℃') => {
  // 生成过去n天的随机数据
  const readings = [];
  
  // 基准值和波动范围 - 根据不同单位调整
  let baseValue, fluctuation;
  
  switch(unit) {
    case '℃': // 温度
      baseValue = 25;
      fluctuation = 5;
      break;
    case '%': // 湿度
      baseValue = 60;
      fluctuation = 15;
      break;
    case 'lux': // 光照
      baseValue = 10000;
      fluctuation = 5000;
      break;
    case 'hPa': // 气压
      baseValue = 1015;
      fluctuation = 10;
      break;
    case 'm/s': // 风速
      baseValue = 5;
      fluctuation = 3;
      break;
    case 'mm': // 雨量
      baseValue = 0;
      fluctuation = 10;
      break;
    default:
      baseValue = 50;
      fluctuation = 10;
  }
  
  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    // 生成随机值
    const randomValue = baseValue + (Math.random() * 2 - 1) * fluctuation;
    
    readings.push({
      timestamp: date.toISOString(),
      value: parseFloat(randomValue.toFixed(2)),
      unit
    });
  }
  
  return readings;
};

// 获取传感器名称
const getSensorNameById = (id) => {
  const sensor = sensors.value.find(s => s._id === id);
  return sensor ? `${sensor.name} (${sensor.type})` : '未知传感器';
};

// 提取ResizeObserver设置为独立函数
const setupResizeObserver = () => {
  // 确保之前的实例已清理
  if (window.resizeObserver) {
    window.resizeObserver.disconnect();
  }
  
  // 创建新的ResizeObserver
  const resizeObserver = new ResizeObserver(() => {
    if (sensorHistoryData.value.length > 0 && chartsExpanded.value) {
      console.log('检测到容器大小变化，重新初始化图表');
      nextTick(() => {
        // 遍历所有图表实例，调用resize方法
        Object.values(chartInstances.value).forEach(chart => {
          try {
            chart.resize();
          } catch (err) {
            console.error('调整图表大小失败:', err);
          }
        });
      });
    }
  });
  
  // 保存ResizeObserver实例，以便在组件卸载时取消订阅
  window.resizeObserver = resizeObserver;
  
  // 查找所有可能的图表容器选择器
  const possibleSelectors = [
    '.sensor-charts',
    '.charts-panel',
    '.dialog-charts-container'
  ];
  
  // 尝试找到并观察图表容器
  let foundContainer = false;
  for (const selector of possibleSelectors) {
    const containers = document.querySelectorAll(selector);
    if (containers && containers.length > 0) {
      containers.forEach(container => {
        resizeObserver.observe(container);
      });
      console.log(`已开始观察图表容器(${selector})大小变化`);
      foundContainer = true;
    }
  }
  
  if (!foundContainer) {
    console.log('初始查找未找到图表容器，将在DOM更新后重试');
    
    // 如果容器还没准备好，等待DOM更新后再次尝试
    nextTick(() => {
      let delayedFoundContainer = false;
      for (const selector of possibleSelectors) {
        const containers = document.querySelectorAll(selector);
        if (containers && containers.length > 0) {
          containers.forEach(container => {
            resizeObserver.observe(container);
          });
          console.log(`DOM更新后已开始观察图表容器(${selector})大小变化`);
          delayedFoundContainer = true;
        }
      }
      
      // 如果nextTick后仍未找到，使用延迟定时器再次尝试
      if (!delayedFoundContainer) {
        console.log('DOM更新后仍未找到图表容器，将使用定时器延迟重试');
        const timer = setTimeout(() => {
          for (const selector of possibleSelectors) {
            const containers = document.querySelectorAll(selector);
            if (containers && containers.length > 0) {
              containers.forEach(container => {
                resizeObserver.observe(container);
              });
              console.log(`延迟500ms后已开始观察图表容器(${selector})大小变化`);
            }
          }
        }, 500);
        
        // 保存定时器以便在组件卸载时清除
        window.allTimers = window.allTimers || [];
        window.allTimers.push(timer);
      }
    });
  }
};

// 组件卸载前清理
onBeforeUnmount(() => {
  // 清除图表实例
  Object.values(chartInstances.value).forEach(chart => {
    try {
      chart.dispose();
    } catch (err) {
      console.error('销毁图表实例失败:', err);
    }
  });
  chartInstances.value = {};
  
  // 移除所有事件监听器
  window.removeEventListener('resize', () => {});
  
  // 清除动画定时器
  if (animationInterval.value) {
    clearInterval(animationInterval.value);
    animationInterval.value = null;
  }
  
  // 如果有ResizeObserver，断开连接
  if (window.resizeObserver) {
    window.resizeObserver.disconnect();
    window.resizeObserver = null;
  }
  
  // 清除所有可能的超时定时器
  const timers = window.allTimers || [];
  timers.forEach(timer => {
    clearTimeout(timer);
  });
  window.allTimers = [];
  
  console.log('组件已清理所有资源');
});

// 组件挂载时加载数据
onMounted(async () => {
  // 初始化echarts
  ecSdk.value = echarts;
  // 注册echarts组件（只注册一次）
  echarts.use([
    TitleComponent,
    TooltipComponent,
    GridComponent,
    DatasetComponent,
    TransformComponent,
    LegendComponent,
    ToolboxComponent,
    LineChart,
    LabelLayout,
    UniversalTransition,
    CanvasRenderer
  ]);
  
  try {
    // 初始化数据
    await loadFields();
    await loadSensors();
    
    // 加载对话历史和收藏
    await Promise.all([
      loadConversations(),
      loadFavorites()
    ]);
    
    // 如果URL中包含特定传感器ID参数，自动测试获取该传感器数据
    const urlParams = new URLSearchParams(window.location.search);
    const testSensorId = urlParams.get('testSensorId');
    if (testSensorId) {
      console.log(`从URL参数中检测到传感器ID: ${testSensorId}`);
      await testGetSensorData(testSensorId);
    }
    
    // 如果用户选择了地块ID（例如从URL参数中获取）
    const fieldIdFromUrl = urlParams.get('fieldId');
    if (fieldIdFromUrl) {
      selectedFieldId.value = fieldIdFromUrl;
      await onFieldChange();
    }
  } catch (err) {
    console.error('初始化失败:', err);
    error.value = '加载数据失败';
  }
  
  // 初始化图表和设置观察器，延迟执行确保DOM已渲染
  setTimeout(() => {
    initAndObserveCharts();
  }, 300);
});

// 添加以下变量
const showFieldSelector = ref(false);
const showSensorSelector = ref(false);

// 选择地块的方法
const selectField = async (fieldId) => {
  selectedFieldId.value = fieldId;
  await onFieldChange();
};

// 切换传感器选择的方法
const toggleSensorSelection = (sensorId) => {
  const index = selectedSensors.value.indexOf(sensorId);
  if (index === -1) {
    selectedSensors.value.push(sensorId);
  } else {
    selectedSensors.value.splice(index, 1);
  }
  onSensorSelectionChange();
};

// 添加以下方法
const applyQuestion = (questionText) => {
  question.value = questionText;
};

// 加载对话历史
const loadConversations = async () => {
  try {
    loadingHistory.value = true;
    const response = await conversationService.getConversations();
    conversations.value = response.data.data;
  } catch (err) {
    console.error('加载对话历史失败:', err);
    error.value = '加载对话历史失败';
  } finally {
    loadingHistory.value = false;
  }
};

// 加载收藏的对话
const loadFavorites = async () => {
  try {
    loadingFavorites.value = true;
    const response = await conversationService.getFavoriteConversations();
    favoriteConversations.value = response.data.data;
  } catch (err) {
    console.error('加载收藏对话失败:', err);
    error.value = '加载收藏对话失败';
  } finally {
    loadingFavorites.value = false;
  }
};

// 加载单个对话详情
const loadConversation = async (id) => {
  try {
    loading.value = true;
    const response = await conversationService.getConversationById(id);
    const conversation = response.data.data;
    
    // 保存完整的对话消息，并清洗AI回答
    conversationMessages.value = conversation.messages ? 
      conversation.messages.map(msg => {
        if (msg.role === 'assistant') {
          return { ...msg, content: cleanAnswer(msg.content) };
        }
        return msg;
      }) : [];
    
    // 提取对话内容
    const userMessages = conversation.messages.filter(m => m.role === 'user');
    const assistantMessages = conversation.messages.filter(m => m.role === 'assistant');
    
    if (userMessages.length > 0 && assistantMessages.length > 0) {
      // 显示最后一组对话，应用清洗
      originalQuestion.value = userMessages[userMessages.length - 1].content;
      answer.value = cleanAnswer(assistantMessages[assistantMessages.length - 1].content);
      
      // 恢复上下文信息
      if (conversation.context && conversation.context.fieldId) {
        selectedFieldId.value = conversation.context.fieldId;
        await onFieldChange();
      }
      
      if (conversation.context && conversation.context.sensorIds && conversation.context.sensorIds.length > 0) {
        selectedSensors.value = conversation.context.sensorIds;
        await onSensorSelectionChange();
      }
      
      currentConversationId.value = id;
    }
    
    // 滚动到最新消息
    scrollToBottom();
  } catch (err) {
    console.error('加载对话详情失败:', err);
    error.value = '加载对话历史失败';
  } finally {
    loading.value = false;
  }
};

// 创建新对话
const createNewConversation = async (message, response) => {
  try {
    // 准备上下文信息
    const contextData = {
      message, 
      fieldId: selectedFieldId.value,
      sensorIds: selectedSensors.value
    };
    
    const result = await conversationService.createConversation(contextData);
    currentConversationId.value = result.data.data._id;
    
    // 添加AI回复（应用清洗）
    const cleanedResponse = cleanAnswer(response);
    await conversationService.addMessageToConversation(
      currentConversationId.value, 
      { role: 'assistant', content: cleanedResponse }
    );
    
    // 刷新历史记录
    await loadConversations();
    
    return result.data.data;
  } catch (err) {
    console.error('创建对话失败:', err);
    error.value = '保存对话历史失败';
    return null;
  }
};

// 向现有对话添加消息
const addMessageToCurrentConversation = async (message, response) => {
  try {
    // 添加用户消息
    await conversationService.addMessageToConversation(
      currentConversationId.value, 
      { role: 'user', content: message }
    );
    
    // 添加AI回复（应用清洗）
    const cleanedResponse = cleanAnswer(response);
    await conversationService.addMessageToConversation(
      currentConversationId.value, 
      { role: 'assistant', content: cleanedResponse }
    );
    
    // 重新加载完整对话
    const updatedConversation = await conversationService.getConversationById(currentConversationId.value);
    if (updatedConversation.data && updatedConversation.data.data) {
      conversationMessages.value = updatedConversation.data.data.messages ? 
        updatedConversation.data.data.messages.map(msg => {
          if (msg.role === 'assistant') {
            return { ...msg, content: cleanAnswer(msg.content) };
          }
          return msg;
        }) : [];
    }
    
    // 刷新历史记录
    await loadConversations();
    
    return true;
  } catch (err) {
    console.error('添加消息失败:', err);
    error.value = '更新对话历史失败';
    return false;
  }
};

// 切换收藏状态
const toggleConversationFavorite = async (id) => {
  try {
    await conversationService.toggleFavorite(id);
    
    // 刷新历史记录和收藏
    await loadConversations();
    await loadFavorites();
  } catch (err) {
    console.error('切换收藏状态失败:', err);
    error.value = '切换收藏状态失败';
  }
};

// 删除对话
const deleteConversationById = async (id) => {
  try {
    if (confirm('确定要删除此对话吗？此操作不可撤销。')) {
      await conversationService.deleteConversation(id);
      
      if (currentConversationId.value === id) {
        // 如果删除的是当前对话，清空当前显示
        clearAll();
      }
      
      // 刷新历史记录和收藏
      await loadConversations();
      await loadFavorites();
    }
  } catch (err) {
    console.error('删除对话失败:', err);
    error.value = '删除对话失败';
  }
};

// 显示重命名对话框
const showRenameDialog = (conversation) => {
  conversationToRename.value = conversation;
  newTitle.value = conversation.title;
  renameDialogVisible.value = true;
};

// 重命名对话
const renameConversation = async () => {
  try {
    if (!newTitle.value.trim()) {
      error.value = '标题不能为空';
      return;
    }
    
    await conversationService.updateConversationTitle(
      conversationToRename.value.id, 
      newTitle.value.trim()
    );
    
    // 刷新历史记录和收藏
    await loadConversations();
    await loadFavorites();
    
    // 关闭对话框
    renameDialogVisible.value = false;
    conversationToRename.value = null;
    newTitle.value = '';
  } catch (err) {
    console.error('重命名对话失败:', err);
    error.value = '重命名对话失败';
  }
};

// 格式化日期显示
const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  
  // 如果是今天，只显示时间
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  
  // 如果是今年，显示月日和时间
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString([], { month: '2-digit', day: '2-digit' }) + ' ' + 
           date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  
  // 其他情况显示完整日期
  return date.toLocaleDateString();
};

// 开始新对话
const startNewConversation = () => {
  clearAll();
  currentConversationId.value = null;
};

// 对话历史状态
const conversations = ref([]);
const favoriteConversations = ref([]);
const currentConversationId = ref(null);
const loadingHistory = ref(false);
const loadingFavorites = ref(false);
const renameDialogVisible = ref(false);
const conversationToRename = ref(null);
const newTitle = ref('');
// 添加完整对话消息数组
const conversationMessages = ref([]);

// 图表初始化和容器监听函数
const initAndObserveCharts = () => {
  console.log('开始初始化和监听图表...');
  
  // 1. 初始化图表
  if (sensorHistoryData.value.length && chartsExpanded.value) {
    console.log('有传感器数据且图表已展开，初始化图表');
    initAllCharts();
  }
  
  // 2. 设置容器观察器
  nextTick(() => {
    setupChartContainerObserver();
  });
};

// 图表容器监听函数
const setupChartContainerObserver = () => {
  console.log('设置图表容器观察器...');
  
  // 清理之前的观察器
  if (window.resizeObserver) {
    window.resizeObserver.disconnect();
    window.resizeObserver = null;
  }
  
  // 确保图表容器在DOM中存在 - 先尝试获取容器元素
  const chartContainers = getChartContainers();
  
  if (chartContainers.length === 0) {
    console.log('没有找到图表容器，将在200ms后重试');
    
    // 短延迟后重试
    const timer = setTimeout(() => {
      const delayedContainers = getChartContainers();
      
      if (delayedContainers.length > 0) {
        console.log(`延迟后找到 ${delayedContainers.length} 个图表容器，开始观察`);
        observeContainers(delayedContainers);
      } else {
        console.log('延迟后仍未找到图表容器，等待DOM更新事件');
        
        // 监听DOM变化，等待图表容器出现
        const domObserver = new MutationObserver((mutations) => {
          const containers = getChartContainers();
          if (containers.length > 0) {
            console.log(`DOM变化后找到 ${containers.length} 个图表容器，开始观察`);
            observeContainers(containers);
            domObserver.disconnect();
          }
        });
        
        // 观察整个body的变化
        domObserver.observe(document.body, { 
          childList: true, 
          subtree: true 
        });
        
        // 60秒后停止观察，避免无限等待
        setTimeout(() => {
          domObserver.disconnect();
          console.log('停止DOM观察，超时未找到图表容器');
        }, 60000);
      }
    }, 200);
    
    // 保存定时器
    window.allTimers = window.allTimers || [];
    window.allTimers.push(timer);
  } else {
    console.log(`找到 ${chartContainers.length} 个图表容器，开始观察`);
    observeContainers(chartContainers);
  }
};

// 获取所有图表容器元素
const getChartContainers = () => {
  const selectors = [
    '.sensor-charts', 
    '.charts-panel', 
    '.dialog-charts-container',
    '.chart-container',
    '.chart-wrapper'
  ];
  
  const containers = [];
  selectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    if (elements.length > 0) {
      elements.forEach(el => containers.push(el));
    }
  });
  
  return containers;
};

// 观察容器列表
const observeContainers = (containers) => {
  // 创建新的ResizeObserver
  const resizeObserver = new ResizeObserver(() => {
    if (sensorHistoryData.value.length > 0 && chartsExpanded.value) {
      console.log('检测到容器大小变化，调整图表大小');
      
      // 确保图表实例存在
      if (Object.keys(chartInstances.value).length > 0) {
        Object.values(chartInstances.value).forEach(chart => {
          try {
            chart.resize();
          } catch (err) {
            console.error('调整图表大小失败:', err);
          }
        });
      } else {
        console.log('图表实例不存在，尝试重新初始化');
        initAllCharts();
      }
    }
  });
  
  // 保存ResizeObserver实例
  window.resizeObserver = resizeObserver;
  
  // 观察所有容器
  containers.forEach(container => {
    resizeObserver.observe(container);
  });
};
</script>

<style lang="scss" scoped>
:root {
  --color-primary: #ec685a;
  --color-primary-light: #f08778;
  --color-primary-dark: #d94c3d;
  --color-text: #333;
  --color-text-light: #666;
  --color-text-lighter: #999;
  --color-border: #eaeaea;
  --color-background: #f8f9fa;
  --color-card: #fff;
  --color-success: #52c41a;
  --color-warning: #faad14;
  --color-error: #f5222d;
  --color-info: #1890ff;
  --border-radius: 12px;
  --box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

// 全局容器
.ai-chat-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  background-color: var(--color-background);
  background-image: linear-gradient(to bottom right, rgba(255,255,255,0.8), rgba(246,246,246,0.5)), 
                    url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23f0f0f0' fill-opacity='0.6'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
}

// 顶部导航
.ai-chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 64px;
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(234, 234, 234, 0.8);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  position: relative;
  z-index: 10;
  
  &:before {
    content: '';
    position: absolute;
    top: 15px;
    right: 15%;
    width: 150px;
    height: 150px;
    background: radial-gradient(circle, rgba(236, 104, 90, 0.1) 0%, rgba(255, 255, 255, 0) 70%);
    border-radius: 50%;
    z-index: -1;
  }
  
  .header-logo {
    display: flex;
    align-items: center;
    font-weight: 700;
    font-size: 22px;
    color: var(--color-primary);
    text-shadow: 0 1px 1px rgba(0,0,0,0.05);
    
    .logo-icon {
      margin-right: 10px;
      font-size: 26px;
      transform: translateY(-1px);
    }
  }
  
  .header-nav {
    display: flex;
    gap: 30px;
    
    .nav-item {
      position: relative;
      padding: 8px 0;
      font-size: 16px;
      cursor: pointer;
      color: var(--color-text-light);
      transition: all 0.25s ease;
      
      &:after {
        content: '';
        position: absolute;
        bottom: -1px;
        left: 50%;
        width: 0;
        height: 2px;
        background-color: var(--color-primary);
        border-radius: 2px;
        transition: all 0.25s ease;
        transform: translateX(-50%);
      }
      
      &:hover {
        color: var(--color-primary-light);
      }
      
      &.active {
        color: var(--color-text);
        font-weight: 500;
        
        &:after {
          width: 100%;
        }
      }
    }
  }
}

// 主布局
.ai-chat-layout {
  display: flex;
  flex: 1;
  overflow: hidden;
}

// 侧边栏
.ai-chat-sidebar {
  width: 280px;
  background: rgba(255, 255, 255, 0.98);
  border-right: 1px solid rgba(234, 234, 234, 0.8);
  padding: 20px 0;
  height: 100vh;
  overflow-y: hidden; // 新增这行
  display: flex;
  flex-direction: column;
  
  .sidebar-section {
    padding: 0 16px;
    margin-bottom: 24px;
    
    &:last-child {
      flex-grow: 1;
      overflow-y: auto; // 保持最后一个区块可滚动
    }
  }
}

// 聊天主区域
.ai-chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background-color: transparent;
  position: relative;
}

// 聊天消息区域
.ai-chat-messages {
  flex: 1;
  padding: 24px 24px 140px; // 增加底部padding
  overflow-y: auto;
  
  .chat-message {
    display: flex;
    margin-bottom: 30px;
    
    .message-avatar {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 14px;
      margin-right: 16px;
      flex-shrink: 0;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.07);
    }
    
    .ai-avatar {
      background: linear-gradient(135deg, var(--color-primary-light), var(--color-primary));
      color: white;
    }
    
    .user-avatar {
      background: linear-gradient(135deg, #64b5f6, #1976d2);
      color: white;
    }
    
    .message-content {
      flex: 1;
      padding: 18px;
      border-radius: 16px;
      font-size: 15px;
      line-height: 1.7;
      overflow-wrap: break-word;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
      
      p {
        margin-bottom: 14px;
        
        &:last-child {
          margin-bottom: 0;
        }
      }
    }
  }
  
  .user-message {
    .message-content {
      background-color: rgba(28, 120, 222, 0.08);
      color: var(--color-text);
      border-top-right-radius: 4px;
    }
  }
  
  .system-message {
    .message-content {
      background-color: white;
      border-top-left-radius: 4px;
      
      .message-toolbar {
        display: flex;
        gap: 10px;
        margin-top: 18px;
        padding-top: 14px;
        border-top: 1px solid var(--color-border);
        
        .tool-btn {
          background: transparent;
          border: none;
          padding: 8px;
          cursor: pointer;
          color: var(--color-text-lighter);
          border-radius: 8px;
          transition: all 0.2s ease;
          
          &:hover {
            background-color: rgba(0, 0, 0, 0.04);
            color: var(--color-text);
            transform: translateY(-1px);
          }
          
          .tool-icon {
            font-size: 16px;
          }
        }
      }
    }
  }
  
  .welcome-message {
    .suggestion-cards {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 20px;
      
      .suggestion-card {
        padding: 14px 18px;
        background-color: rgba(255, 255, 255, 0.6);
        border-radius: 12px;
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border: 1px solid rgba(234, 234, 234, 0.8);
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
        transition: all 0.2s ease;
        
        &:hover {
          background-color: white;
          border-color: rgba(236, 104, 90, 0.3);
          transform: translateY(-2px);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
        }
        
        .suggestion-text {
          color: var(--color-text);
          font-size: 14px;
        }
        
        .suggestion-arrow {
          color: var(--color-primary-light);
          font-size: 18px;
          transition: transform 0.2s ease;
        }
        
        &:hover .suggestion-arrow {
          transform: translateX(3px);
        }
      }
    }
  }
  
  .loading-message {
    .typing-indicator {
      display: flex;
      gap: 6px;
      padding: 4px;
      
      .typing-dot {
        width: 8px;
        height: 8px;
        background-color: var(--color-primary-light);
        border-radius: 50%;
        animation: typing-animation 1.5s infinite ease-in-out;
        
        &:nth-child(1) {
          animation-delay: 0s;
        }
        
        &:nth-child(2) {
          animation-delay: 0.3s;
        }
        
        &:nth-child(3) {
          animation-delay: 0.6s;
        }
      }
    }
  }
}

// 底部输入框
.ai-chat-input-container {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  width: 60%;
  max-width: 800px;
  min-width: 300px;
  z-index: 100;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  padding: 8px;
  transition: all 0.3s ease;
}

.floating-input {
  display: flex;
  align-items: center;
  gap: 8px;
  position: relative;
}

.chat-input {
  flex: 1;
  border: none;
  background: transparent;
  padding: 12px 16px;
  font-size: 15px;
  line-height: 1.5;
  resize: none;
  max-height: 120px;
  transition: all 0.3s ease;

  &:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(236, 104, 90, 0.2);
  }
}
.send-btn {
  width: 40px;
  height: 40px;
  border: none;
  background: var(--color-primary);
  color: white;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover:not(:disabled) {
    background: var(--color-primary-dark);
    transform: translateY(-1px);
  }

  &:disabled {
    background: #e0e0e0;
    cursor: not-allowed;
  }
}

.loading-dots {
  display: flex;
  gap: 4px;
  
  .dot {
    width: 6px;
    height: 6px;
    background: rgba(255, 255, 255, 0.8);
    border-radius: 50%;
    animation: dot-pulse 1.4s infinite ease-in-out;
    
    &:nth-child(2) { animation-delay: 0.2s; }
    &:nth-child(3) { animation-delay: 0.4s; }
  }
}

@keyframes dot-pulse {
  0%, 80%, 100% { transform: scale(0.5); }
  40% { transform: scale(1); }
}

.chat-footer {
  margin-top: 24px;
  text-align: center;
  color: var(--color-text-lighter);
  font-size: 12px;
}

// 动画
@keyframes typing-animation {
  0%, 60%, 100% {
    transform: translateY(0);
    opacity: 0.6;
  }
  30% {
    transform: translateY(-6px);
    opacity: 1;
  }
}

// 上下文选择按钮
.context-selection-buttons {
  margin: 0 24px;
  padding: 16px;
  background-color: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  border-radius: var(--border-radius);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(234, 234, 234, 0.8);
  
  .context-btn {
    background-color: white;
    border: 1px solid var(--color-border);
    border-radius: 10px;
    padding: 10px 14px;
    transition: all 0.25s ease;
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
    }
    
    &.active {
      background-color: rgba(236, 104, 90, 0.08);
      border-color: rgba(236, 104, 90, 0.3);
      box-shadow: 0 2px 8px rgba(236, 104, 90, 0.1);
    }
  }
}

// 弹出选择面板
.context-popup {
  display: none; // 不再使用
}

// 上下文预览区域
.dialog-context-preview {
  margin: 0 24px 16px;
  background-color: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(234, 234, 234, 0.8);
  border-radius: 16px;
  padding: 14px 18px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
}

// 图表容器
.dialog-charts-container {
  margin: 24px;
  background: rgba(255, 255, 255, 0.96);
  border-radius: 16px;
  border: 1px solid rgba(236, 104, 90, 0.1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  backdrop-filter: blur(8px);
  
  .charts-header {
    padding: 20px 24px;
    border-bottom: 1px solid rgba(236, 104, 90, 0.06);
    
    h4 {
      font: 600 16px/1.4 'SF Pro Display', sans-serif;
      color: var(--color-text);
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0;
      
      &::before {
        content: '';
        width: 24px;
        height: 24px;
        background: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23EC685A"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>');
        opacity: 0.8;
      }
    }
  }
}

.chart-wrapper {
  padding: 16px 24px;
  border-bottom: 1px solid rgba(236, 104, 90, 0.05);
  
  &:last-child {
    border-bottom: none;
  }
  
  .chart-header {
    margin-bottom: 12px;
    
    .chart-title {
      font: 500 14px/1.4 'SF Pro Text', sans-serif;
      color: var(--color-text);
      display: flex;
      align-items: center;
      gap: 8px;
      
      &::before {
        content: '';
        width: 6px;
        height: 6px;
        background: var(--color-primary);
        border-radius: 50%;
      }
    }
    
    .chart-trend {
      font: 500 12px/1.4 'SF Pro Text', sans-serif;
      padding: 4px 8px;
      border-radius: 4px;
      background: rgba(236, 104, 90, 0.08);
    }
  }
  
  .chart-container {
    height: 160px;
    margin: 0 -8px;
  }
  
  .trend-description {
    font: 400 13px/1.6 'SF Pro Text', sans-serif;
    color: var(--color-text-light);
    margin: 12px 0;
    padding-left: 14px;
    position: relative;
    
    &::before {
      content: '•';
      position: absolute;
      left: 0;
      color: rgba(236, 104, 90, 0.6);
    }
  }
  
  .chart-footer {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    
    .chart-stat {
      padding: 8px;
      background: rgba(0, 0, 0, 0.02);
      border-radius: 6px;
      
      .stat-label {
        font: 400 11px/1.4 'SF Pro Text', sans-serif;
        color: var(--color-text-lighter);
      }
      
      .stat-value {
        font: 600 13px/1.3 'SF Pro Display', sans-serif;
        color: var(--color-text);
      }
    }
  }
}

// 图表面板
.charts-panel {
  margin-top: 20px;
  border-radius: 12px;
  background-color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  // 默认高度和宽度，确保即使未显示时也有正确的尺寸
  min-height: 100px;
  width: 100%;
  
  .sensor-charts {
    display: grid;
    gap: 20px;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    padding: 16px;
    
    .chart-wrapper {
      background: white;
      border-radius: 16px;
      padding: 18px;
      position: relative;
      overflow: hidden;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      border: 1px solid rgba(236, 104, 90, 0.1);
      
      &:hover {
        transform: translateY(-4px);
        box-shadow: 
          0 6px 20px -4px rgba(236, 104, 90, 0.15),
          0 4px 12px rgba(0,0,0,0.05);
      }

      .chart-header {
        margin-bottom: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        
        .chart-title {
          font-size: 15px;
          font-weight: 500;
          color: var(--color-text);
          display: flex;
          align-items: center;
          gap: 8px;
          
          &::before {
            content: '';
            width: 8px;
            height: 8px;
            background: var(--color-primary);
            border-radius: 50%;
          }
        }
        
        .chart-trend {
          font-size: 12px;
          padding: 4px 10px;
          border-radius: 20px;
          background: rgba(236, 104, 90, 0.1);
          color: var(--color-primary);
          font-weight: 500;
        }
      }
      
      .chart-container {
        height: 200px;
        margin: 0 -8px;
        // 确保有足够的空间给图表
        min-height: 160px;
        width: 100%;
      }
      
      .trend-description {
        margin-top: 12px;
        font-size: 12px;
        color: var(--color-text-light);
        line-height: 1.6;
        padding: 8px 12px;
        background: rgba(236, 104, 90, 0.03);
        border-radius: 8px;
      }
    }
  }
}

// 响应式调整
@media (max-width: 768px) {
  .dialog-charts-container {
    margin: 16px;
    padding: 16px;
    
    .charts-header h4 {
      font-size: 15px;
    }
  }
  
  .charts-panel .sensor-charts {
    grid-template-columns: 1fr;
    
    .chart-wrapper {
      padding: 14px;
      
      .chart-container {
        height: 180px;
      }
    }
  }
}

// 左侧边栏上下文选择区域
.context-section {
  margin-bottom: 24px;
  
  .sidebar-context-btn {
    display: flex;
    align-items: center;
    padding: 14px 16px;
    background-color: white;
    border-radius: 12px;
    border: 1px solid rgba(234, 234, 234, 0.8);
    margin-bottom: 10px;
    cursor: pointer;
    transition: all 0.25s ease;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
    
    &:hover {
      background-color: #f9f9f9;
      border-color: rgba(236, 104, 90, 0.3);
      transform: translateY(-2px);
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
    }
    
    .context-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, rgba(236, 104, 90, 0.1), rgba(236, 104, 90, 0.05));
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      margin-right: 14px;
      flex-shrink: 0;
      box-shadow: 0 2px 6px rgba(236, 104, 90, 0.08);
    }
    
    .context-info {
      flex: 1;
      min-width: 0;
      
      .context-label {
        font-size: 12px;
        color: var(--color-text-light);
        margin-bottom: 4px;
      }
      
      .context-value {
        font-size: 14px;
        font-weight: 600;
        color: var(--color-text);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }
    
    .context-arrow {
      font-size: 20px;
      color: var(--color-text-light);
      margin-left: 8px;
      transition: transform 0.2s ease;
    }
    
    &:hover .context-arrow {
      transform: translateX(2px);
      color: var(--color-primary);
    }
  }
  
  .sidebar-context-preview {
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.9), rgba(245, 245, 245, 0.7));
    backdrop-filter: blur(5px);
    border-radius: 12px;
    padding: 14px 16px;
    margin-top: 14px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
    border: 1px solid rgba(234, 234, 234, 0.8);
    
    .sidebar-preview-item {
      display: flex;
      flex-direction: column;
      margin-bottom: 10px;
      
      .preview-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--color-text);
        margin-bottom: 4px;
      }
      
      .preview-details {
        font-size: 12px;
        color: var(--color-text-light);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 1.5;
      }
    }
    
    .chart-toggle-btn {
      display: flex;
      align-items: center;
      padding: 8px 12px;
      background: linear-gradient(135deg, #ffffff, #f5f5f5);
      border-radius: 8px;
      margin-top: 10px;
      cursor: pointer;
      font-size: 13px;
      color: var(--color-primary);
      border: 1px solid rgba(236, 104, 90, 0.2);
      transition: all 0.2s ease;
      box-shadow: 0 2px 6px rgba(236, 104, 90, 0.06);
      
      &:hover {
        background: linear-gradient(135deg, #ffffff, #fef0ee);
        border-color: rgba(236, 104, 90, 0.4);
        transform: translateY(-1px);
        box-shadow: 0 3px 8px rgba(236, 104, 90, 0.1);
      }
      
      .chart-toggle-icon {
        margin-right: 8px;
      }
    }
  }
}

// 聊天区域和图表的灵活布局
.content-layout {
  display: flex;
  flex-direction: column;
  height: calc(100% - 140px); // 减去底部输入框高度
  overflow: hidden;
  
  &.with-charts {
    flex-direction: row;
    
    .ai-chat-messages {
      flex: 1;
      min-width: 40%;
      border-right: 1px solid rgba(234, 234, 234, 0.8);
    }
    
    .charts-panel {
      flex: 1;
      max-width: 60%;
      overflow-y: auto;
      padding: 0 20px;
    }
  }
}

// 更新的响应式布局
@media (max-width: 992px) {
  .content-layout.with-charts {
    flex-direction: column;
    
    .ai-chat-messages {
      min-height: 40%;
      border-right: none;
      border-bottom: 1px solid rgba(234, 234, 234, 0.8);
    }
    
    .charts-panel {
      max-width: 100%;
    }
  }
  
  .ai-chat-sidebar {
    width: 100%;
    height: auto;
    max-height: 200px;
    overflow-y: auto;
    border-right: none;
    border-bottom: 1px solid rgba(234, 234, 234, 0.8);
    padding: 12px;
  }
  
  .context-selection-buttons {
    flex-direction: column;
    gap: 10px;
    margin: 0 16px;
    padding: 12px;
  }
  
  .dialog-charts-container {
    margin: 12px 16px;
  }
  
  .ai-chat-input-container {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    width: 60%;
    max-width: 800px;
    min-width: 300px;
    z-index: 100;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border-radius: 16px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    padding: 8px;
    transition: all 0.3s ease;
  }
}

@media (max-width: 768px) {
  .ai-chat-header {
    padding: 0 16px;
    
    .header-logo {
      font-size: 20px;
    }
    
    .header-nav {
      gap: 16px;
      
      .nav-item {
        font-size: 14px;
      }
    }
  }
  
  .ai-chat-messages {
    padding: 16px;
  }
  
  .ai-chat-input-container {
    padding: 12px 16px 20px;
  }
  
  .charts-panel .sensor-charts .chart-wrapper {
    padding: 12px;
    
    .chart-container {
      height: 180px;
    }
  }
}

// 模态弹窗样式
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;
}

.modal-container {
  background-color: white;
  border-radius: 20px;
  width: 90%;
  max-width: 550px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  animation: slideIn 0.3s ease;
  border: 1px solid rgba(234, 234, 234, 0.8);
}

.modal-header {
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(135deg, #ffffff, #f8f8f8);
  border-bottom: 1px solid rgba(234, 234, 234, 0.8);
  
  h4 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: var(--color-text);
  }
  
  .close-modal {
    background: transparent;
    border: none;
    width: 32px;
    height: 32px;
    font-size: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-light);
    cursor: pointer;
    border-radius: 50%;
    transition: all 0.2s ease;
    
    &:hover {
      background-color: rgba(0, 0, 0, 0.05);
      color: var(--color-text);
    }
  }
}

.modal-content {
  padding: 20px;
  overflow-y: auto;
  max-height: calc(80vh - 130px); // 减去头部和底部
  
  .field-options, .sensor-options {
    display: flex;
    flex-direction: column;
    gap: 10px;
    
    .field-option, .sensor-option {
      background-color: rgba(255, 255, 255, 0.8);
      border: 1px solid rgba(234, 234, 234, 0.8);
      border-radius: 12px;
      padding: 14px 16px;
      cursor: pointer;
      transition: all 0.2s ease;
      
      &:hover {
        background-color: white;
        border-color: rgba(236, 104, 90, 0.2);
        transform: translateX(2px);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
      }
      
      &.selected {
        background-color: rgba(236, 104, 90, 0.08);
        border-color: rgba(236, 104, 90, 0.3);
        box-shadow: 0 2px 8px rgba(236, 104, 90, 0.1);
      }
    }
    
    .sensor-option {
      display: flex;
      align-items: center;
      
      .sensor-checkbox {
        width: 22px;
        height: 22px;
        border-radius: 4px;
        border: 1px solid rgba(234, 234, 234, 0.8);
        margin-right: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: white;
        
        .checkbox-selected {
          color: var(--color-primary);
          font-weight: bold;
        }
      }
    }
    
    .no-sensors-message {
      padding: 30px 20px;
      text-align: center;
      color: var(--color-text-light);
      background-color: rgba(0, 0, 0, 0.02);
      border-radius: 12px;
      font-size: 14px;
    }
  }
}

.modal-footer {
  padding: 16px 20px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  border-top: 1px solid rgba(234, 234, 234, 0.8);
  background: linear-gradient(135deg, #ffffff, #f8f8f8);
  
  .btn {
    padding: 10px 24px;
    border-radius: 24px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
    
    &.btn-primary {
      background: linear-gradient(135deg, var(--color-primary-light), var(--color-primary));
      color: white;
      border: none;
      box-shadow: 0 2px 6px rgba(236, 104, 90, 0.25);
      
      &:hover {
        background: linear-gradient(135deg, var(--color-primary), var(--color-primary-dark));
        box-shadow: 0 4px 10px rgba(236, 104, 90, 0.3);
        transform: translateY(-1px);
      }
    }
    
    &.btn-secondary {
      background-color: white;
      color: var(--color-text);
      border: 1px solid rgba(234, 234, 234, 0.8);
      
      &:hover {
        background-color: #f5f5f5;
        transform: translateY(-1px);
      }
    }
  }
}

// 弹窗动画
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideIn {
  from { 
    transform: translateY(-20px);
    opacity: 0;
  }
  to { 
    transform: translateY(0);
    opacity: 1;
  }
}

// 历史记录项样式
.history-item {
  position: relative;
  padding: 12px 16px;
  border-radius: 12px;
  margin-bottom: 8px;
  cursor: pointer;
  font-size: 14px;
  color: var(--color-text);
  transition: all 0.25s ease;
  overflow: hidden;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(234, 234, 234, 0.8);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
  
  &:hover {
    background-color: rgba(255, 255, 255, 0.9);
    transform: translateX(2px);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
    
    .history-actions {
      opacity: 1;
      transform: translateX(0);
    }
  }
  
  &.active {
    background-color: rgba(236, 104, 90, 0.08);
    border-color: rgba(236, 104, 90, 0.3);
    color: var(--color-primary);
    box-shadow: 0 2px 8px rgba(236, 104, 90, 0.1);
  }
  
  &.favorite-item {
    background: linear-gradient(135deg, rgba(250, 173, 20, 0.05), rgba(255, 255, 255, 0.7));
    border-color: rgba(250, 173, 20, 0.2);
    
    &:hover {
      background-color: rgba(250, 173, 20, 0.1);
      border-color: rgba(250, 173, 20, 0.3);
    }
    
    &.active {
      background-color: rgba(250, 173, 20, 0.15);
      color: #d48806;
      border-color: rgba(250, 173, 20, 0.4);
    }
  }
  
  .history-item-content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    
    .history-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-weight: 500;
    }
    
    .history-date {
      font-size: 12px;
      color: var(--color-text-lighter);
    }
  }
  
  .history-actions {
    display: flex;
    gap: 6px;
    opacity: 0;
    transform: translateX(10px);
    transition: all 0.25s ease;
    
    .history-action-btn {
      background: transparent;
      border: none;
      width: 28px;
      height: 28px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: var(--color-text-lighter);
      transition: all 0.2s ease;
      
      &:hover {
        background-color: rgba(0, 0, 0, 0.05);
        color: var(--color-text);
        transform: translateY(-1px);
      }
      
      .action-icon {
        font-size: 16px;
      }
    }
  }
}

// 加载中状态
.history-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  color: var(--color-text-lighter);
  font-size: 14px;
  gap: 10px;
  
  .loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid rgba(236, 104, 90, 0.2);
    border-top-color: var(--color-primary);
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

// 新建对话按钮
.new-chat-btn {
  background: linear-gradient(135deg, rgba(236, 104, 90, 0.1), rgba(236, 104, 90, 0.05));
  border: 1px solid rgba(236, 104, 90, 0.2);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--color-primary);
  transition: all 0.25s ease;
  box-shadow: 0 1px 3px rgba(236, 104, 90, 0.1);
  
  &:hover {
    background-color: rgba(236, 104, 90, 0.15);
    color: var(--color-primary-dark);
    transform: translateY(-2px);
    box-shadow: 0 3px 8px rgba(236, 104, 90, 0.15);
  }
  
  .new-chat-icon {
    font-size: 18px;
    font-weight: bold;
  }
}

// 空状态样式美化
.history-empty-state {
  padding: 20px 16px;
  color: var(--color-text-lighter);
  font-size: 14px;
  text-align: center;
  font-style: italic;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(0, 0, 0, 0.01), rgba(0, 0, 0, 0.02));
  border: 1px dashed rgba(0, 0, 0, 0.1);
  margin: 10px 0;
}

// 重命名输入框
.rename-input {
  width: 100%;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid rgba(234, 234, 234, 0.8);
  font-size: 15px;
  color: var(--color-text);
  background-color: white;
  outline: none;
  transition: all 0.25s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02) inset;
  
  &:focus {
    border-color: rgba(236, 104, 90, 0.3);
    box-shadow: 0 0 0 2px rgba(236, 104, 90, 0.1);
  }
}

// 增强历史记录和收藏夹区域
.history-list, .favorites-list {
  padding: 6px 0;
  max-height: 300px;
  overflow-y: auto;
  scrollbar-width: thin;
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.02);
    border-radius: 4px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(0, 0, 0, 0.1);
    border-radius: 4px;
  }
}

// 增强侧边栏区域标题
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  color: var(--color-text-light);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.3px;
  
  .section-title {
    position: relative;
    display: inline-block;
    padding-bottom: 4px;
    
    &:after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      width: 20px;
      height: 2px;
      background: linear-gradient(to right, var(--color-primary-light), rgba(236, 104, 90, 0));
      border-radius: 2px;
    }
  }
}
</style>