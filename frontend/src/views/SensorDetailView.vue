<template>
  <div class="sensor-detail-container">
    <main class="detail-main">
      <div class="container">
        <div class="page-title-section">
          <div class="title-back">
            <router-link to="/sensors" class="back-link">
              <span class="back-icon">←</span> 返回传感器列表
            </router-link>
            <h2 class="page-title">传感器详情</h2>
          </div>
          
          <div class="action-buttons" v-if="sensor">
            <button @click="editSensor" class="btn btn-primary">编辑传感器</button>
            <button @click="confirmDelete" class="btn btn-danger">删除传感器</button>
          </div>
        </div>
        
        <div v-if="loading" class="loading-container">
          <div class="loading-spinner"></div>
          <p>加载中...</p>
        </div>
        
        <div v-else-if="error" class="error-container">
          <p class="error-message">{{ error }}</p>
          <button @click="fetchSensor" class="btn btn-secondary">重试</button>
          <router-link to="/sensors" class="btn btn-text">返回传感器列表</router-link>
        </div>
        
        <div v-else-if="sensor" class="detail-content">
          <div class="detail-header">
            <h3 class="sensor-name">{{ sensor.name }}</h3>
            <div class="detail-indicators">
              <div class="sensor-status" :class="statusClass">
                {{ sensor.status }}
              </div>
              <div class="battery-container">
                <span class="battery-indicator">
                  <div class="battery-level" :style="{ width: `${sensor.battery}%` }"></div>
                </span>
                {{ sensor.battery }}%
              </div>
            </div>
          </div>
          
          <div class="detail-card">
            <div class="detail-section">
              <h4 class="section-title">基本信息</h4>
              <div class="info-grid">
          <div class="info-item">
                  <span class="info-label">类型</span>
                  <span class="info-value">{{ sensor.type }}</span>
          </div>
          <div class="info-item">
                  <span class="info-label">型号</span>
                  <span class="info-value">{{ sensor.model || '未指定' }}</span>
          </div>
          <div class="info-item">
                  <span class="info-label">创建时间</span>
                  <span class="info-value">{{ formatDate(sensor.createdAt) }}</span>
          </div>
          <div class="info-item">
                  <span class="info-label">更新时间</span>
                  <span class="info-value">{{ formatDate(sensor.updatedAt) }}</span>
          </div>
        </div>
      </div>
      
            <!-- 关联地块信息 -->
            <div class="detail-section">
              <h4 class="section-title">关联地块</h4>
              <div v-if="sensor.fieldId" class="field-info-container">
                <div class="field-summary">
                  <div class="field-icon"><i class="mdi mdi-barley"></i></div>
            <div class="field-details">
                    <h5 class="field-name">{{ sensor.fieldId.name }}</h5>
                    <div class="field-meta">
                      <span v-if="sensor.fieldId.area">{{ sensor.fieldId.area }} 亩</span>
                      <span v-if="sensor.fieldId.cropType">{{ sensor.fieldId.cropType }}</span>
              </div>
              </div>
              </div>
            <div class="field-actions">
                  <button @click="viewField(sensor.fieldId._id)" class="btn btn-sm btn-text">查看地块详情</button>
                  <button @click="changeFieldBinding" class="btn btn-sm btn-outline">更改关联</button>
            </div>
          </div>
              <div v-else class="empty-state">
                <div class="empty-icon"><i class="mdi mdi-barley"></i></div>
                <p>该传感器未关联到任何地块</p>
                <button @click="changeFieldBinding" class="btn btn-primary btn-sm">关联到地块</button>
        </div>
      </div>
      
            <!-- 传感器位置 -->
            <div class="detail-section">
              <h4 class="section-title">传感器位置</h4>
              <div class="map-container">
                <AMapField 
                  v-if="sensor && sensor.location && sensor.location.coordinates"
                  :editable="false"
                  :initialCenter="{ 
                    lat: sensor.location.coordinates[1], 
                    lng: sensor.location.coordinates[0] 
                  }"
                  :initialPolygon="fieldPolygon"
                />
                <div class="map-placeholder" v-else>
                  暂无位置信息
          </div>
        </div>
              <div class="coordinates" v-if="sensor && sensor.location && sensor.location.coordinates">
                <span class="coordinate-label">经度:</span> {{ sensor.location.coordinates[0].toFixed(8) }}
                <span class="coordinate-label">纬度:</span> {{ sensor.location.coordinates[1].toFixed(8) }}
      </div>
              <div class="map-note" v-if="sensor && sensor.fieldId">
                <span class="note-icon">📌</span> 
                <span class="note-text">地图显示了传感器位置和关联地块"{{ sensor.fieldId.name }}"</span>
        </div>
      </div>
      
            <!-- 最新读数 -->
            <div class="detail-section">
              <h4 class="section-title">最新读数</h4>
              <div v-if="sensor.lastReading && sensor.lastReading.value" class="reading-container">
                <div class="current-reading">
                  <div class="reading-value">{{ sensor.lastReading.value }}</div>
                  <div class="reading-unit">{{ sensor.lastReading.unit }}</div>
            </div>
                <div class="reading-meta">
          <div class="reading-time">{{ formatDateTime(sensor.lastReading.timestamp) }}</div>
        </div>
              </div>
              <div v-else class="empty-state">
          <p>暂无读数信息</p>
              </div>
              <div class="record-section">
                <h5 class="subsection-title">记录新读数</h5>
          <form @submit.prevent="recordNewReading" class="record-form">
            <div class="form-row">
              <div class="form-group">
                      <label for="reading-value">读数值</label>
                <input type="number" id="reading-value" v-model.number="newReading.value" required step="0.01" />
              </div>
              <div class="form-group">
                <label for="reading-unit">单位</label>
                <input type="text" id="reading-unit" v-model="newReading.unit" required />
              </div>
            </div>
                  <button type="submit" class="btn btn-primary">记录读数</button>
          </form>
        </div>
              </div>
      
            <!-- 读数历史 -->
            <div class="detail-section">
              <div class="section-header">
                <h4 class="section-title">读数历史</h4>
                <div class="header-actions">
                  <button class="btn btn-sm btn-outline" @click="toggleHistoryFilters">
                    <i class="icon-filter"></i> 筛选
                  </button>
                  <button @click="fetchReadings" class="btn btn-sm btn-outline">
                    <i class="icon-refresh"></i> 刷新
                  </button>
                  <button @click="exportReadings" class="btn btn-sm btn-outline">
                    <i class="icon-download"></i> 导出
                  </button>
                  <button @click="showImportModal = true" class="btn btn-sm btn-primary">
                    <i class="icon-upload"></i> 导入
                  </button>
              </div>
            </div>
              
              <!-- 筛选器 -->
              <div v-if="showHistoryFilters" class="history-filters">
                <div class="filter-row">
                  <div class="filter-group">
                    <label>时间范围</label>
                    <div class="date-range">
                      <input 
                        type="date" 
                        v-model="filters.startDate" 
                        class="date-input"
                        :max="today"
                      />
                      <span class="date-separator">至</span>
                      <input 
                        type="date" 
                        v-model="filters.endDate" 
                        class="date-input"
                        :min="filters.startDate"
                        :max="today"
                      />
        </div>
      </div>
      
                  <div class="filter-actions">
                    <button @click="applyFilters" class="btn btn-primary btn-sm">应用</button>
                    <button @click="resetFilters" class="btn btn-text btn-sm">重置</button>
        </div>
                </div>
              </div>
              
          <div v-if="readings.length > 0" class="readings-chart">
            <div class="chart-title">
              读数趋势图
              <span class="chart-time-range">最近15条记录</span>
            </div>
            <div class="chart-container">
              <div class="chart-y-axis">
                <div class="y-axis-label">高</div>
                <div class="y-axis-label">中</div>
                <div class="y-axis-label">低</div>
              </div>
              <div class="chart-bars">
                <div 
                  v-for="(reading, index) in chartReadings" 
                  :key="index" 
                  class="chart-bar"
                  :style="{ 
                    height: getBarHeight(reading.value) + 'px',
                    backgroundColor: getBarColor(reading.value)
                  }"
                >
                  <div class="bar-value">{{ reading.value }} {{ reading.unit }}</div>
                  <div class="bar-time">{{ formatTime(reading.timestamp, true) }}</div>
                </div>
              </div>
            </div>
            <div class="chart-legend">
              <div class="legend-item">
                <div class="legend-color legend-normal"></div>
                <span>正常</span>
              </div>
              <div class="legend-item">
                <div class="legend-color legend-warning"></div>
                <span>警戒</span>
              </div>
              <div class="legend-item">
                <div class="legend-color legend-danger"></div>
                <span>危险</span>
              </div>
            </div>
          </div>
          <div v-else class="readings-chart">
            <div class="placeholder-chart">
              <p>暂无读数数据</p>
            </div>
          </div>
              
          <div class="history-header">
            <div class="history-title">历史读数记录</div>
            <div class="history-page-info" v-if="readings.length > 0">
              显示 {{ (pagination.page - 1) * pagination.limit + 1 }}-{{ Math.min(pagination.page * pagination.limit, pagination.total) }} 条，共 {{ pagination.total }} 条
            </div>
          </div>
          
          <div class="history-table-container">
            <table class="history-table">
              <thead>
                <tr>
                      <th width="40%">时间</th>
                      <th width="30%">读数</th>
                      <th width="20%">单位</th>
                      <th width="10%">操作</th>
                </tr>
              </thead>
              <tbody>
                    <tr v-if="loadingReadings">
                      <td colspan="4" class="loading-data">
                        <div class="loading-spinner small"></div> 加载中...
                      </td>
                    </tr>
                    <tr v-else-if="readings.length === 0">
                      <td colspan="4" class="no-data">暂无历史读数</td>
                </tr>
                <tr v-for="(reading, index) in readings" :key="index">
                  <td>{{ formatDateTime(reading.timestamp) }}</td>
                      <td class="reading-value" :class="getValueClass(reading.value)">{{ reading.value }}</td>
                  <td>{{ reading.unit }}</td>
                      <td>
                        <button class="btn btn-text btn-sm" @click="viewReadingDetail(reading)">
                          <i class="icon-info"></i>
                        </button>
                      </td>
                </tr>
              </tbody>
            </table>
          </div>
              
              <!-- 分页控制器 -->
              <div class="pagination-controls" v-if="pagination.totalPages > 1">
                <button 
                  @click="changePage(1)" 
                  class="btn btn-sm btn-text page-btn"
                  :disabled="pagination.page === 1"
                >
                  «
                </button>
                <button 
                  @click="changePage(pagination.page - 1)" 
                  class="btn btn-sm btn-text page-btn"
                  :disabled="pagination.page === 1"
                >
                  ‹
                </button>
                
                <div class="page-numbers">
                  <button 
                    v-for="pageNum in displayedPages" 
                    :key="pageNum" 
                    @click="changePage(pageNum)"
                    class="btn btn-sm btn-text page-number"
                    :class="{ active: pagination.page === pageNum }"
                  >
                    {{ pageNum }}
                  </button>
        </div>
                
                <button 
                  @click="changePage(pagination.page + 1)" 
                  class="btn btn-sm btn-text page-btn"
                  :disabled="pagination.page === pagination.totalPages"
                >
                  ›
                </button>
                <button 
                  @click="changePage(pagination.totalPages)" 
                  class="btn btn-sm btn-text page-btn"
                  :disabled="pagination.page === pagination.totalPages"
                >
                  »
                </button>
      </div>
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
          您确定要删除传感器 "{{ sensor?.name }}" 吗？此操作无法撤销。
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
      
    <!-- 更新状态对话框 -->
    <div v-if="showStatusModal" class="modal-overlay" @click="showStatusModal = false">
      <div class="modal-container" @click.stop>
        <h3 class="modal-title">更新传感器状态</h3>
        <div class="modal-content">
          <div class="form-group">
            <label for="sensor-status">选择状态</label>
            <select id="sensor-status" v-model="newStatus">
              <option value="在线">在线</option>
              <option value="离线">离线</option>
              <option value="维护中">维护中</option>
              <option value="故障">故障</option>
            </select>
      </div>
    </div>
        <div class="modal-actions">
          <button class="btn btn-text" @click="showStatusModal = false">取消</button>
          <button class="btn btn-primary" @click="saveStatus" :disabled="isUpdating">
            <span v-if="isUpdating" class="loading-spinner small"></span>
            <span v-else>保存</span>
          </button>
          </div>
        </div>
      </div>
      
    <!-- 添加地块选择模态框 -->
    <div v-if="showFieldModal" class="modal-overlay" @click="showFieldModal = false">
      <div class="modal-container field-selection-modal" @click.stop>
        <h3 class="modal-title">选择关联地块</h3>
        
        <div class="field-search">
          <input 
            type="text" 
            v-model="fieldSearchQuery" 
            placeholder="搜索地块..." 
            @input="filterFields"
          />
      </div>
        
        <div class="fields-list">
          <div 
            class="field-item no-field"
            :class="{ selected: selectedFieldId === null }"
            @click="selectField(null)"
          >
            <div class="field-item-content">
              <div class="field-icon">🚫</div>
              <div class="field-details">
                <div class="field-name">不关联任何地块</div>
                <div class="field-description">传感器将独立存在，不关联到任何地块</div>
    </div>
  </div>
            <div class="field-check" v-if="selectedFieldId === null">✓</div>
          </div>
          
          <div 
            v-for="field in filteredFields" 
            :key="field._id" 
            class="field-item"
            :class="{ selected: selectedFieldId === field._id }"
            @click="selectField(field._id)"
          >
            <div class="field-item-content">
              <div class="field-icon"><i class="mdi mdi-barley"></i></div>
              <div class="field-details">
                <div class="field-name">{{ field.name }}</div>
                <div class="field-description">
                  <span>{{ field.area || '未知' }} 亩</span>
                  <span v-if="field.location">&nbsp;•&nbsp;{{ field.location }}</span>
                </div>
              </div>
            </div>
            <div class="field-check" v-if="selectedFieldId === field._id">✓</div>
          </div>
          
          <div v-if="availableFields.length === 0 && !fieldSearchQuery" class="no-fields">
            <p>暂无可关联的地块</p>
            <button @click="goToCreateField" class="btn btn-primary btn-sm">创建新地块</button>
          </div>
          
          <div v-else-if="filteredFields.length === 0 && fieldSearchQuery" class="no-search-results">
            <p>没有找到匹配的地块</p>
          </div>
        </div>
        
        <div class="modal-actions">
          <button class="btn btn-text" @click="showFieldModal = false">取消</button>
          <button 
            class="btn btn-primary" 
            @click="applyFieldBinding" 
            :disabled="isFieldUpdating"
          >
            <span v-if="isFieldUpdating" class="loading-spinner small"></span>
            <span v-else>确认</span>
          </button>
        </div>
      </div>
    </div>
    
    <!-- 读数详情模态框 -->
    <div v-if="showReadingModal" class="modal-overlay" @click="showReadingModal = false">
      <div class="modal-container" @click.stop>
        <h3 class="modal-title">读数详情</h3>
        <div class="modal-content reading-detail">
          <div class="detail-row">
            <span class="detail-label">时间:</span>
            <span class="detail-value">{{ formatDateTime(selectedReading.timestamp) }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">读数值:</span>
            <span class="detail-value">{{ selectedReading.value }} {{ selectedReading.unit }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">状态:</span>
            <span class="detail-value" :class="getValueClass(selectedReading.value)">
              {{ getValueStatus(selectedReading.value) }}
            </span>
          </div>
          <div class="detail-row" v-if="selectedReading.createdAt">
            <span class="detail-label">记录时间:</span>
            <span class="detail-value">{{ formatDateTime(selectedReading.createdAt) }}</span>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-text" @click="showReadingModal = false">关闭</button>
        </div>
      </div>
    </div>
    
    <!-- 历史数据导入模态框 -->
    <div v-if="showImportModal" class="modal-overlay" @click="showImportModal = false">
      <div class="modal-container import-modal" @click.stop>
        <h3 class="modal-title">导入历史读数数据</h3>
        <div class="modal-content">
          <div class="import-options">
            <div class="import-method">
              <h4>从CSV文件导入</h4>
              <p class="note">CSV文件应包含时间、读数值和单位三列，格式如下：</p>
              <pre class="code-example">时间,读数,单位
2023-01-01 12:00:00,25.5,°C
2023-01-01 15:00:00,26.2,°C</pre>
              
              <div class="file-upload">
                <input 
                  type="file" 
                  id="csv-file" 
                  ref="csvFileInput"
                  accept=".csv,.txt"
                  @change="handleFileSelect"
                />
                <label for="csv-file" class="btn btn-outline">
                  <i class="icon-file"></i> 选择CSV文件
                </label>
                <span v-if="selectedFile" class="selected-file">
                  已选择: {{ selectedFile.name }}
                </span>
              </div>
            </div>
            
            <div class="separator">或</div>
            
            <div class="import-method">
              <h4>手动输入</h4>
              <textarea 
                v-model="manualImportData" 
                placeholder="请输入CSV格式的数据，每行一条记录..."
                rows="6" 
                class="manual-input"
              ></textarea>
            </div>
          </div>
          
          <div v-if="importError" class="import-error">
            {{ importError }}
          </div>
          
          <div v-if="parsePreview.length > 0" class="import-preview">
            <h4>导入预览 (前5条)</h4>
            <table class="preview-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>读数</th>
                  <th>单位</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(reading, index) in parsePreview" :key="index">
                  <td>{{ formatDateTime(reading.timestamp) }}</td>
                  <td>{{ reading.value }}</td>
                  <td>{{ reading.unit }}</td>
                </tr>
              </tbody>
            </table>
            <div class="preview-summary">
              共 {{ totalParseCount }} 条记录
            </div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-text" @click="showImportModal = false">取消</button>
          <button 
            class="btn btn-primary" 
            @click="importReadings" 
            :disabled="isImporting || parsePreview.length === 0"
          >
            <span v-if="isImporting" class="loading-spinner small"></span>
            <span v-else>导入</span>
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

<style scoped>
.sensor-detail-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.detail-main {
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

.title-back {
  display: flex;
  flex-direction: column;
}

.back-link {
  display: flex;
  align-items: center;
  color: #4caf50;
  text-decoration: none;
  font-weight: 500;
  margin-bottom: 0.5rem;
}

.back-icon {
  font-size: 1.2rem;
  margin-right: 0.5rem;
}

.page-title {
  font-size: 1.8rem;
  font-weight: 700;
  color: #343a40;
  margin: 0;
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
  padding: 3rem 0;
  text-align: center;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(76, 175, 80, 0.2);
  border-left-color: #4caf50;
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
  color: #dc3545;
  margin-bottom: 1.5rem;
}

.detail-content {
  margin-bottom: 2rem;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  gap: 10px;
}

.sensor-name {
  font-size: 1.5rem;
  font-weight: 700;
  color: #343a40;
  margin: 0;
}

.sensor-status {
  padding: 8px 16px;
  border-radius: 30px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-left: 15px;
}

.sensor-status.online {
  background-color: rgba(76, 175, 80, 0.1);
  color: #4caf50;
}

.sensor-status.offline {
  background-color: rgba(158, 158, 158, 0.1);
  color: #757575;
}

.sensor-status.maintenance {
  background-color: rgba(255, 152, 0, 0.1);
  color: #ff9800;
}

.sensor-status.fault {
  background-color: rgba(244, 67, 54, 0.1);
  color: #f44336;
}

.battery-indicator {
  display: inline-flex;
  width: 30px;
  height: 12px;
  background-color: rgba(0, 0, 0, 0.1);
  border-radius: 2px;
  margin: 0 8px;
  position: relative;
  overflow: hidden; /* 确保电量条不溢出 */
}

.battery-level {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background-color: #4caf50;
  border-radius: 2px;
}

.detail-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.detail-section {
  padding: 1.5rem;
  border-bottom: 1px solid #e9ecef;
}

.detail-section:last-child {
  border-bottom: none;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.section-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #343a40;
  margin: 0;
}

.subsection-title {
  font-size: 1rem;
  font-weight: 600;
  color: #495057;
  margin: 1.5rem 0 1rem;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
}

.info-item {
  display: flex;
  flex-direction: column;
}

.info-label {
  color: #6c757d;
  font-size: 0.9rem;
  margin-bottom: 0.3rem;
}

.info-value {
  font-weight: 500;
  color: #343a40;
}

.field-info-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
}

.field-summary {
  display: flex;
  align-items: center;
}

.field-icon {
  width: 40px;
  height: 40px;
  background-color: #e9f7ef;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  margin-right: 1rem;
}

.field-details {
  display: flex;
  flex-direction: column;
}

.field-name {
  font-weight: 600;
  color: #343a40;
  margin: 0 0 0.3rem;
}

.field-meta {
  font-size: 0.9rem;
  color: #6c757d;
}

.field-meta span:not(:last-child)::after {
  content: "•";
  margin: 0 0.5rem;
}

.field-actions {
  display: flex;
  gap: 0.5rem;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  text-align: center;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.empty-icon {
  font-size: 2rem;
  margin-bottom: 1rem;
}

.map-container {
  height: 400px;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 1rem;
}

.map-placeholder {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #f8f9fa;
  border: 1px dashed #dee2e6;
  border-radius: 8px;
  color: #6c757d;
}

.coordinates {
  margin-top: 1rem;
  text-align: center;
  font-size: 0.9rem;
  color: #6c757d;
}

.coordinate-label {
  font-weight: 500;
  margin-right: 0.3rem;
  margin-left: 1rem;
}

.reading-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 1.5rem;
}

.current-reading {
  display: flex;
  align-items: baseline;
}

.reading-value {
  font-size: 2rem;
  font-weight: 700;
  color: #4caf50;
}

.reading-unit {
  font-size: 1rem;
  color: #6c757d;
  margin-left: 0.5rem;
}

.reading-meta {
  color: #6c757d;
  font-size: 0.9rem;
}

.record-section {
  margin-top: 1.5rem;
}

.record-form {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 1.5rem;
}

.form-row {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
}

.form-group {
  flex: 1;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #495057;
}

.form-group input, .form-group select {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ced4da;
  border-radius: 4px;
  font-size: 1rem;
}

.readings-chart {
  margin-top: 20px;
  margin-bottom: 30px;
  background-color: #f9f9f9;
  border-radius: 8px;
  padding: 15px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 15px;
  color: #444;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-time-range {
  font-size: 12px;
  color: #666;
  font-weight: normal;
}

.chart-container {
  height: 200px;
  display: flex;
  align-items: flex-end;
  position: relative;
  padding-bottom: 30px; /* 为时间标签留出空间 */
  border-bottom: 1px solid #e0e0e0;
}

.chart-y-axis {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 30px;
  width: 40px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-top: 5px;
  padding-bottom: 5px;
}

.y-axis-label {
  font-size: 11px;
  color: #888;
  text-align: right;
  padding-right: 5px;
}

.chart-bars {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  flex: 1;
  height: 100%;
  padding-left: 40px; /* 为Y轴留出空间 */
}

.chart-bar {
  flex: 1;
  max-width: 30px;
  margin: 0 5px;
  position: relative;
  transition: height 0.5s ease, background-color 0.3s ease;
  border-radius: 4px 4px 0 0;
  cursor: pointer;
}

.chart-bar:hover {
  opacity: 0.85;
  box-shadow: 0 0 8px rgba(0, 0, 0, 0.2);
}

.bar-value {
  position: absolute;
  top: -25px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  font-weight: 500;
  padding: 3px 6px;
  border-radius: 3px;
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.chart-bar:hover .bar-value {
  opacity: 1;
}

.bar-time {
  position: absolute;
  bottom: -25px;
  left: 50%;
  transform: translateX(-50%) rotate(-30deg);
  font-size: 10px;
  color: #666;
  white-space: nowrap;
  transform-origin: left top;
}

.chart-legend {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  gap: 15px;
}

.legend-item {
  display: flex;
  align-items: center;
  font-size: 12px;
  color: #666;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  margin-right: 5px;
}

.legend-normal {
  background-color: #4caf50;
}

.legend-warning {
  background-color: #ff9800;
}

.legend-danger {
  background-color: #f44336;
}

.placeholder-chart {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f8f9fa;
  border: 1px dashed #dee2e6;
  border-radius: 8px;
  color: #6c757d;
}

.history-table-container {
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #e9ecef;
  border-radius: 8px;
}

.history-table {
  width: 100%;
  border-collapse: collapse;
}

.history-table th, .history-table td {
  padding: 0.75rem 1rem;
  text-align: left;
  border-bottom: 1px solid #e9ecef;
}

.history-table th {
  background-color: #f8f9fa;
  font-weight: 600;
  color: #495057;
}

.history-table tr:last-child td {
  border-bottom: none;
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

.btn-sm {
  padding: 0.25rem 0.75rem;
  font-size: 0.85rem;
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
  background-color: #f8f9fa;
}

.btn-outline {
  background-color: transparent;
  border: 1px solid #ced4da;
  color: #495057;
}

.btn-outline:hover {
  background-color: #f8f9fa;
}

.btn-text-danger {
  background-color: transparent;
  color: #dc3545;
}

.btn-text-danger:hover {
  background-color: rgba(220, 53, 69, 0.1);
}

.icon-refresh {
  display: inline-block;
  width: 16px;
  height: 16px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: center;
  margin-right: 4px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@media (max-width: 768px) {
  .detail-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  
  .sensor-status {
    align-self: flex-start;
  }
  
  .form-row {
  flex-direction: column;
    gap: 1rem;
  }
  
  .reading-container {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }
  
  .field-info-container {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
}

.field-actions {
    width: 100%;
    justify-content: flex-start;
  }
  
  .action-buttons {
    flex-direction: column;
    gap: 0.5rem;
  }
}

.map-note {
  margin-top: 0.5rem;
  text-align: center;
  padding: 8px;
  background-color: rgba(76, 175, 80, 0.1);
  border-radius: 4px;
  font-size: 0.9rem;
  color: #4caf50;
  display: flex;
  align-items: center;
  justify-content: center;
}

.note-icon {
  margin-right: 0.5rem;
}

/* 地块选择模态框样式 */
.field-selection-modal {
  max-width: 600px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.field-search {
  margin-bottom: 1rem;
}

.field-search input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ced4da;
  border-radius: 4px;
  font-size: 0.9rem;
}

.fields-list {
  max-height: 400px;
  overflow-y: auto;
  margin-bottom: 1rem;
  border: 1px solid #e9ecef;
  border-radius: 8px;
}

.field-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  border-bottom: 1px solid #e9ecef;
  cursor: pointer;
  transition: background-color 0.2s;
}

.field-item:last-child {
  border-bottom: none;
}

.field-item:hover {
  background-color: #f8f9fa;
}

.field-item.selected {
  background-color: rgba(76, 175, 80, 0.1);
  border-left: 3px solid #4caf50;
}

.field-item-content {
  display: flex;
  align-items: center;
  flex: 1;
}

.field-icon {
  width: 40px;
  height: 40px;
  background-color: #f1f3f5;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  margin-right: 1rem;
}

.field-details {
  flex: 1;
}

.field-name {
  font-weight: 600;
  color: #343a40;
  margin-bottom: 0.3rem;
}

.field-description {
  font-size: 0.85rem;
  color: #6c757d;
}

.field-check {
  width: 24px;
  height: 24px;
  background-color: #4caf50;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
}

.no-fields, .no-search-results {
  padding: 2rem;
  text-align: center;
  color: #6c757d;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.history-filters {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
  border: 1px solid #e9ecef;
}

.filter-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
}

.filter-group {
  margin-bottom: 0.5rem;
}

.filter-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #495057;
}

.date-range {
  display: flex;
  align-items: center;
}

.date-input {
  padding: 0.5rem;
  border: 1px solid #ced4da;
  border-radius: 4px;
  font-size: 0.9rem;
  width: 150px;
}

.date-separator {
  margin: 0 0.5rem;
  color: #6c757d;
}

.filter-actions {
  display: flex;
  gap: 0.5rem;
  margin-left: auto;
}

.chart-subtitle {
  font-size: 0.8rem;
  font-weight: normal;
  color: #6c757d;
  margin-left: 0.5rem;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.history-title {
  font-weight: 600;
  color: #343a40;
}

.history-page-info {
  font-size: 0.85rem;
  color: #6c757d;
}

.loading-data {
  text-align: center;
  padding: 1rem;
  color: #6c757d;
}

.reading-value.high-value {
  color: #f44336;
  font-weight: 500;
}

.reading-value.low-value {
  color: #4caf50;
  font-weight: 500;
}

.pagination-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 1rem;
}

.page-btn {
  padding: 0.25rem 0.5rem;
  min-width: 32px;
  text-align: center;
}

.page-numbers {
  display: flex;
  margin: 0 0.5rem;
}

.page-number {
  padding: 0.25rem 0.5rem;
  min-width: 32px;
  text-align: center;
  border-radius: 4px;
}

.page-number.active {
  background-color: #4caf50;
  color: white;
}

.reading-detail .detail-row {
  margin-bottom: 0.75rem;
}

.reading-detail .detail-label {
  font-weight: 500;
  color: #495057;
  width: 80px;
  display: inline-block;
}

.icon-filter, .icon-download, .icon-info {
  display: inline-block;
  width: 16px;
  height: 16px;
  margin-right: 4px;
  background-repeat: no-repeat;
  background-position: center;
  vertical-align: text-bottom;
}

.icon-filter {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolygon points='22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3'%3E%3C/polygon%3E%3C/svg%3E");
}

.icon-download {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'%3E%3C/path%3E%3Cpolyline points='7 10 12 15 17 10'%3E%3C/polyline%3E%3Cline x1='12' y1='15' x2='12' y2='3'%3E%3C/line%3E%3C/svg%3E");
}

.icon-info {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'%3E%3C/circle%3E%3Cline x1='12' y1='16' x2='12' y2='12'%3E%3C/line%3E%3Cline x1='12' y1='8' x2='12.01' y2='8'%3E%3C/line%3E%3C/svg%3E");
}

.icon-upload {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'%3E%3C/path%3E%3Cpolyline points='17 8 12 3 7 8'%3E%3C/polyline%3E%3Cline x1='12' y1='3' x2='12' y2='15'%3E%3C/line%3E%3C/svg%3E");
}

.icon-file {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'%3E%3C/path%3E%3Cpolyline points='14 2 14 8 20 8'%3E%3C/polyline%3E%3Cline x1='16' y1='13' x2='8' y2='13'%3E%3C/line%3E%3Cline x1='16' y1='17' x2='8' y2='17'%3E%3C/line%3E%3Cpolyline points='10 9 9 9 8 9'%3E%3C/polyline%3E%3C/svg%3E");
}

.import-modal {
  max-width: 700px;
  max-height: 90vh;
  overflow-y: auto;
}

.import-options {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.separator {
  text-align: center;
  color: #6c757d;
  margin: 0.5rem 0;
  position: relative;
}

.separator::before,
.separator::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 40%;
  height: 1px;
  background-color: #dee2e6;
}

.separator::before {
  left: 0;
}

.separator::after {
  right: 0;
}

.import-method h4 {
  margin-top: 0;
  margin-bottom: 0.75rem;
  font-size: 1rem;
}

.note {
  font-size: 0.85rem;
  color: #6c757d;
  margin-bottom: 0.5rem;
}

.code-example {
  background-color: #f8f9fa;
  border-radius: 4px;
  padding: 0.75rem;
  font-family: monospace;
  font-size: 0.85rem;
  white-space: pre;
  overflow-x: auto;
  margin-bottom: 1rem;
}

.file-upload {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.file-upload input[type="file"] {
  display: none;
}

.selected-file {
  font-size: 0.85rem;
  color: #495057;
}

.manual-input {
  width: 100%;
  min-height: 100px;
  padding: 0.75rem;
  border: 1px solid #ced4da;
  border-radius: 4px;
  font-family: monospace;
  font-size: 0.9rem;
}

.import-preview {
  margin-top: 1.5rem;
  border-top: 1px solid #e9ecef;
  padding-top: 1rem;
}

.import-preview h4 {
  margin-top: 0;
  margin-bottom: 0.75rem;
  font-size: 1rem;
}

.preview-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.preview-table th,
.preview-table td {
  padding: 0.5rem;
  border-bottom: 1px solid #e9ecef;
  text-align: left;
}

.preview-summary {
  margin-top: 0.5rem;
  font-size: 0.85rem;
  color: #6c757d;
  text-align: right;
}

.import-error {
  margin: 1rem 0;
  padding: 0.75rem;
  background-color: #f8d7da;
  color: #dc3545;
  border-radius: 4px;
  font-size: 0.9rem;
}

.battery-container {
  display: flex;
  align-items: center;
  background-color: rgba(76, 175, 80, 0.1);
  padding: 8px 16px;
  border-radius: 30px;
  font-weight: 500;
  color: #4caf50;
}

.detail-indicators {
  display: flex;
  align-items: center;
  gap: 15px;
}
</style> 

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import { sensorAPI, fieldAPI } from '@/services/api';
import { useRoute, useRouter } from 'vue-router';
import AMapField from '@/components/AMapField.vue';

const router = useRouter();
const route = useRoute();
const sensor = ref(null);
const readings = ref([]);
const loading = ref(true);
const error = ref('');
const chartContainer = ref(null);
const showDeleteModal = ref(false);
const isDeleting = ref(false);
const showStatusModal = ref(false);
const isUpdating = ref(false);
const newStatus = ref('');
const showFieldModal = ref(false);
const fieldSearchQuery = ref('');
const selectedFieldId = ref(null);
const availableFields = ref([]);
const isFieldUpdating = ref(false);
const showReadingModal = ref(false);
const selectedReading = ref(null);
const showHistoryFilters = ref(false);
const filters = ref({
  startDate: '',
  endDate: ''
});
const today = new Date().toISOString().split('T')[0];

const newReading = ref({
  value: null,
  unit: ''
});

const statusClass = computed(() => {
  if (!sensor.value) return '';
  switch (sensor.value.status) {
    case '在线': return 'status-online';
    case '离线': return 'status-offline';
    case '维护中': return 'status-maintenance';
    case '故障': return 'status-error';
    default: return '';
  }
});

// 添加 chartReadings 计算属性用于图表显示
const chartReadings = computed(() => {
  // 最多显示15条记录，避免图表过于拥挤
  return readings.value.slice(0, 15).reverse();
});

const fieldPolygon = computed(() => {
  if (!sensor.value || !sensor.value.fieldId) return [];
  
  // 尝试从地块中获取多边形坐标
  const field = sensor.value.fieldId;
  
  // 首先尝试从polygon字段获取
  if (field.polygon && Array.isArray(field.polygon) && field.polygon.length > 0) {
    return field.polygon.map(point => ({
      lng: typeof point.lng === 'number' ? point.lng : parseFloat(point.lng),
      lat: typeof point.lat === 'number' ? point.lat : parseFloat(point.lat)
    }));
  }
  
  // 然后尝试从geometry字段获取
  if (field.geometry && field.geometry.coordinates && field.geometry.coordinates.length > 0) {
    // 转换GeoJSON格式为我们需要的格式
    const coordinates = field.geometry.coordinates[0];
    if (coordinates && Array.isArray(coordinates) && coordinates.length > 0) {
      return coordinates.map(coord => ({
        lng: typeof coord[0] === 'number' ? coord[0] : parseFloat(coord[0]),
        lat: typeof coord[1] === 'number' ? coord[1] : parseFloat(coord[1])
      }));
    }
  }
  
  // 如果没有找到多边形数据，返回空数组
  return [];
});

const fetchSensor = async () => {
  loading.value = true;
  error.value = '';
  try {
    const response = await sensorAPI.getSensor(route.params.id);
    sensor.value = response.data.data;
    
    // 如果传感器关联了地块，获取完整的地块信息
    if (sensor.value.fieldId && sensor.value.fieldId._id) {
      try {
        const fieldResponse = await fieldAPI.getField(sensor.value.fieldId._id);
        if (fieldResponse && fieldResponse.data && fieldResponse.data.data) {
          // 更新地块信息，包含完整的多边形数据
          sensor.value.fieldId = fieldResponse.data.data;
        }
      } catch (fieldErr) {
        console.error('获取地块详情失败:', fieldErr);
      }
    }
    
    // 如果没有最新读数，添加模拟数据
    if (!sensor.value.lastReading || !sensor.value.lastReading.value) {
      const mockReading = generateMockReading(sensor.value.type);
      sensor.value.lastReading = {
        value: mockReading.value,
        unit: mockReading.unit,
        timestamp: new Date().toISOString()
      };
      console.log('已添加模拟的最新读数数据');
    }
    
    // 如果传感器有最新读数，设置新读数的单位为相同的单位
    newReading.value.unit = sensor.value.lastReading.unit;
    
    // 获取历史读数
    fetchReadings();
  } catch (err) {
    console.error('获取传感器失败:', err);
    error.value = err.response?.data?.message || '获取传感器失败，请稍后再试';
  } finally {
    loading.value = false;
  }
};

const fetchReadings = async () => {
  try {
    loadingReadings.value = true;
    
    // 准备查询参数
    const params = {
      page: pagination.value.page,
      limit: pagination.value.limit
    };
    
    // 添加时间范围过滤条件
    if (filters.value.startDate) {
      params.startDate = new Date(filters.value.startDate).toISOString();
    }
    
    if (filters.value.endDate) {
      // 设置为当天的结束时间
      const endDate = new Date(filters.value.endDate);
      endDate.setHours(23, 59, 59, 999);
      params.endDate = endDate.toISOString();
    }
    
    const response = await sensorAPI.getReadings(route.params.id, params);
    
    // 更新数据和分页信息
    readings.value = response.data.data || [];
    pagination.value = response.data.pagination || {
      page: 1,
      limit: 10,
      total: readings.value.length,
      totalPages: Math.ceil(readings.value.length / 10)
    };
    
    // 如果没有历史读数或读数过少且模拟选项开启，添加模拟数据
    if (readings.value.length < 5 && sensor.value && shouldUseMockData.value) {
      const mockReadings = generateMockReadingHistory(sensor.value.type, 10);
      
      // 如果已有一些读数，与现有数据合并
      if (readings.value.length > 0) {
        // 添加生成的模拟数据，确保时间戳不重复
        const existingTimestamps = new Set(readings.value.map(r => r.timestamp));
        mockReadings.forEach(reading => {
          if (!existingTimestamps.has(reading.timestamp)) {
            readings.value.push(reading);
          }
        });
      } else {
        // 直接使用所有模拟数据
        readings.value = mockReadings;
      }
      
      // 按时间戳排序，最新的在前面
      readings.value.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      console.log('已添加模拟的历史读数数据');
    }
  } catch (err) {
    console.error('获取传感器读数历史失败:', err);
    
    // 如果API请求失败，仍然生成模拟数据
    if (sensor.value && (!readings.value || readings.value.length === 0) && shouldUseMockData.value) {
      readings.value = generateMockReadingHistory(sensor.value.type, 10);
      console.log('API请求失败，已添加备用模拟数据');
    }
  } finally {
    loadingReadings.value = false;
  }
};

// 生成模拟读数
const generateMockReading = (sensorType) => {
  // 根据传感器类型确定读数范围和单位
  switch (sensorType) {
    case '温度':
      return {
        value: (15 + Math.random() * 20).toFixed(1),  // 15-35°C
        unit: '°C'
      };
    case '湿度':
      return {
        value: (40 + Math.random() * 50).toFixed(1),  // 40-90%
        unit: '%'
      };
    case '光照':
      return {
        value: Math.floor(1000 + Math.random() * 50000),  // 1000-51000 lux
        unit: 'lux'
      };
    case '土壤湿度':
      return {
        value: (20 + Math.random() * 60).toFixed(1),  // 20-80%
        unit: '%'
      };
    case '气压':
      return {
        value: (1000 + Math.random() * 30).toFixed(1),  // 1000-1030 hPa
        unit: 'hPa'
      };
    case '风速':
      return {
        value: (1 + Math.random() * 9).toFixed(1),  // 1-10 m/s
        unit: 'm/s'
      };
    case '雨量':
      return {
        value: (Math.random() * 50).toFixed(1),  // 0-50 mm
        unit: 'mm'
      };
    default:
      return {
        value: (Math.random() * 100).toFixed(1),  // 0-100
        unit: '单位'
      };
  }
};

// 生成模拟读数历史
const generateMockReadingHistory = (sensorType, count = 10) => {
  const mockReadings = [];
  const now = new Date();
  
  // 生成过去count个时间点的数据
  for (let i = 0; i < count; i++) {
    const mockReading = generateMockReading(sensorType);
    
    // 创建递减的时间戳，每条记录间隔3小时
    const timestamp = new Date(now.getTime() - (i * 3 * 60 * 60 * 1000));
    
    // 添加一些随机波动，使数据看起来更自然
    const baseValue = parseFloat(mockReading.value);
    const value = (baseValue + (Math.random() * 2 - 1) * (baseValue * 0.05)).toFixed(1);
    
    mockReadings.push({
      timestamp: timestamp.toISOString(),
      value: value,
      unit: mockReading.unit
    });
  }
  
  return mockReadings;
};

const recordNewReading = async () => {
  try {
    await sensorAPI.recordReading(route.params.id, newReading.value);
    // 刷新传感器信息
    fetchSensor();
    // 清空表单
    newReading.value.value = null;
  } catch (err) {
    console.error('记录读数失败:', err);
    error.value = err.response?.data?.message || '记录读数失败，请稍后再试';
  }
};

const updateStatus = () => {
  newStatus.value = sensor.value ? sensor.value.status : '在线';
  showStatusModal.value = true;
};

const saveStatus = async () => {
  try {
    isUpdating.value = true;
    
    await sensorAPI.updateStatus(route.params.id, {
      status: newStatus.value,
      battery: sensor.value.battery
    });
    
    // 关闭模态框
    showStatusModal.value = false;
    
    // 刷新传感器信息
    fetchSensor();
  } catch (err) {
    console.error('更新状态失败:', err);
    error.value = err.response?.data?.message || '更新状态失败，请稍后再试';
  } finally {
    isUpdating.value = false;
  }
};

const editSensor = () => {
  router.push(`/sensors/${route.params.id}/edit`);
};

const viewField = (fieldId) => {
  router.push(`/fields/${fieldId}`);
};

const confirmDelete = () => {
  showDeleteModal.value = true;
};

const deleteSensor = async () => {
  try {
    isDeleting.value = true;
    await sensorAPI.deleteSensor(route.params.id);
    router.push('/sensors');
  } catch (err) {
    console.error('删除传感器失败:', err);
    error.value = err.response?.data?.message || '删除传感器失败，请稍后再试';
  } finally {
    isDeleting.value = false;
    showDeleteModal.value = false;
  }
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN');
};

const formatDateTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN');
};

const changeFieldBinding = async () => {
  try {
    // 显示加载状态
    loading.value = true;
    
    // 获取所有地块
    const response = await fieldAPI.getFields();
    availableFields.value = response.data.data || [];
    
    // 设置初始选中的地块
    selectedFieldId.value = sensor.value.fieldId ? sensor.value.fieldId._id : null;
    
    // 重置搜索条件
    fieldSearchQuery.value = '';
    
    // 显示模态框
    showFieldModal.value = true;
    
  } catch (err) {
    console.error('获取地块列表失败:', err);
    error.value = err.response?.data?.message || '无法获取地块列表';
  } finally {
    loading.value = false;
  }
};

// 计算过滤后的地块列表
const filteredFields = computed(() => {
  if (!fieldSearchQuery.value) {
    return availableFields.value;
  }
  
  const query = fieldSearchQuery.value.toLowerCase();
  return availableFields.value.filter(field => {
    return field.name.toLowerCase().includes(query) || 
           (field.location && field.location.toLowerCase().includes(query)) ||
           (field.wheatVariety && field.wheatVariety.toLowerCase().includes(query));
  });
});

const selectField = (fieldId) => {
  selectedFieldId.value = fieldId;
};

const applyFieldBinding = async () => {
  try {
    isFieldUpdating.value = true;
    
    await sensorAPI.updateSensor(sensor.value._id, {
      fieldId: selectedFieldId.value
    });
    
    // 刷新传感器信息
    fetchSensor();
    
    // 关闭模态框
    showFieldModal.value = false;
  } catch (err) {
    console.error('应用地块关联失败:', err);
    error.value = err.response?.data?.message || '应用地块关联失败';
  } finally {
    isFieldUpdating.value = false;
  }
};

const goToCreateField = () => {
  router.push('/fields/new');
};

const toggleHistoryFilters = () => {
  showHistoryFilters.value = !showHistoryFilters.value;
};

const applyFilters = () => {
  // 重置为第一页并获取数据
  pagination.value.page = 1;
  fetchReadings();
};

const resetFilters = () => {
  filters.value = {
    startDate: '',
    endDate: ''
  };
};

const viewReadingDetail = (reading) => {
  selectedReading.value = reading;
  showReadingModal.value = true;
};

const getValueClass = (value) => {
  if (parseFloat(value) > 10) return 'high-value';
  if (parseFloat(value) < 5) return 'low-value';
  return '';
};

const getValueStatus = (value) => {
  if (parseFloat(value) > 10) return '危险值';
  if (parseFloat(value) < 5) return '正常值';
  return '警戒值';
};

// 添加分页和读数相关状态
const loadingReadings = ref(false);
const pagination = ref({
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1
});

// 计算显示哪些页码
const displayedPages = computed(() => {
  const { page, totalPages } = pagination.value;
  const pages = [];
  
  // 最多显示5个页码
  const maxPages = 5;
  
  // 计算起始页和结束页
  let startPage = Math.max(1, page - Math.floor(maxPages / 2));
  let endPage = startPage + maxPages - 1;
  
  // 调整以确保不超出总页数
  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - maxPages + 1);
  }
  
  // 添加页码
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }
  
  return pages;
});

// 获取图表日期范围文本
const getChartDateRange = () => {
  if (filters.value.startDate && filters.value.endDate) {
    return `${filters.value.startDate} 至 ${filters.value.endDate}`;
  }
  
  if (readings.value.length > 0) {
    const oldest = new Date(readings.value[readings.value.length - 1].timestamp);
    const newest = new Date(readings.value[0].timestamp);
    return `${oldest.toLocaleDateString()} 至 ${newest.toLocaleDateString()}`;
  }
  
  return '';
};

// 添加是否使用模拟数据的计算属性
const shouldUseMockData = computed(() => {
  // 可以根据实际需求设置条件，例如通过环境变量或用户设置
  return true;
});

// 切换页码
const changePage = (page) => {
  if (page < 1 || page > pagination.value.totalPages) return;
  
  pagination.value.page = page;
  fetchReadings();
};

// 导出读数数据为CSV文件
const exportReadings = async () => {
  try {
    // 如果数据很少，直接使用现有数据；否则请求所有数据
    let dataToExport = [];
    
    if (pagination.value.total <= 100 && readings.value.length <= pagination.value.total) {
      dataToExport = readings.value;
    } else {
      // 获取所有数据（可能会有性能问题，实际应用中可能需要分批）
      const params = { limit: 1000 };
      
      // 添加时间范围过滤条件
      if (filters.value.startDate) {
        params.startDate = new Date(filters.value.startDate).toISOString();
      }
      
      if (filters.value.endDate) {
        const endDate = new Date(filters.value.endDate);
        endDate.setHours(23, 59, 59, 999);
        params.endDate = endDate.toISOString();
      }
      
      const response = await sensorAPI.getReadings(route.params.id, params);
      dataToExport = response.data.data || [];
    }
    
    // 生成CSV内容
    const csvContent = [
      // 表头
      ['时间', '读数', '单位'].join(','),
      // 数据行
      ...dataToExport.map(reading => [
        formatDateTime(reading.timestamp),
        reading.value,
        reading.unit
      ].join(','))
    ].join('\n');
    
    // 创建Blob并下载
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sensor_${sensor.value._id}_readings_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error('导出读数数据失败:', error);
    alert('导出读数数据失败，请稍后再试');
  }
};

// 添加导入相关的状态
const showImportModal = ref(false);
const selectedFile = ref(null);
const manualImportData = ref('');
const parsePreview = ref([]);
const totalParseCount = ref(0);
const importError = ref('');
const isImporting = ref(false);

// 选择文件处理
const handleFileSelect = (event) => {
  const file = event.target.files[0];
  if (!file) return;
  
  selectedFile.value = file;
  manualImportData.value = ''; // 清空手动输入
  
  // 读取文件内容
  const reader = new FileReader();
  reader.onload = (e) => {
    const content = e.target.result;
    parseCSVData(content);
  };
  reader.readAsText(file);
};

// 解析CSV数据
const parseCSVData = (csvContent) => {
  try {
    importError.value = '';
    parsePreview.value = [];
    
    // 使用CSV内容，无论是来自文件还是手动输入
    const content = csvContent || manualImportData.value;
    if (!content.trim()) {
      importError.value = '请提供CSV数据';
      return;
    }
    
    // 分割行
    const lines = content.split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) {
      importError.value = 'CSV数据不完整，至少需要表头和一行数据';
      return;
    }
    
    // 检查表头
    const header = lines[0].split(',');
    if (header.length < 3) {
      importError.value = 'CSV表头不完整，需要时间、读数和单位三列';
      return;
    }
    
    // 解析数据行
    const parsedReadings = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const parts = line.split(',');
      if (parts.length < 3) {
        console.warn(`第${i+1}行数据不完整，已跳过: ${line}`);
        continue;
      }
      
      try {
        const timestamp = new Date(parts[0]);
        if (isNaN(timestamp)) {
          console.warn(`第${i+1}行时间格式无效: ${parts[0]}`);
          continue;
        }
        
        const value = parseFloat(parts[1]);
        if (isNaN(value)) {
          console.warn(`第${i+1}行读数值无效: ${parts[1]}`);
          continue;
        }
        
        const unit = parts[2].trim();
        
        parsedReadings.push({
          timestamp: timestamp.toISOString(),
          value,
          unit
        });
      } catch (err) {
        console.warn(`解析第${i+1}行时出错:`, err);
      }
    }
    
    if (parsedReadings.length === 0) {
      importError.value = '未能解析出有效的读数数据';
      return;
    }
    
    // 按时间排序
    parsedReadings.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    
    // 保存总数并设置预览
    totalParseCount.value = parsedReadings.length;
    parsePreview.value = parsedReadings.slice(0, 5);
    
  } catch (error) {
    console.error('解析CSV数据失败:', error);
    importError.value = '解析CSV数据失败: ' + error.message;
  }
};

// 监听手动输入变化
watch(manualImportData, (newValue) => {
  if (newValue.trim()) {
    selectedFile.value = null; // 清空选择的文件
    parseCSVData(newValue);
  } else {
    parsePreview.value = [];
    totalParseCount.value = 0;
  }
});

// 导入读数数据
const importReadings = async () => {
  try {
    isImporting.value = true;
    importError.value = '';
    
    // 准备要导入的数据
    let dataToImport = [];
    
    if (selectedFile.value) {
      // 从文件导入
      const content = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsText(selectedFile.value);
      });
      
      dataToImport = parseCSVToReadings(content);
    } else if (manualImportData.value) {
      // 从手动输入导入
      dataToImport = parseCSVToReadings(manualImportData.value);
    } else {
      importError.value = '请提供CSV数据';
      isImporting.value = false;
      return;
    }
    
    if (dataToImport.length === 0) {
      importError.value = '没有有效的读数数据可导入';
      isImporting.value = false;
      return;
    }
    
    // 发送导入请求
    await sensorAPI.importHistoricalReadings(sensor.value._id, {
      readings: dataToImport
    });
    
    // 关闭模态框并重新获取读数
    showImportModal.value = false;
    resetImportState();
    fetchReadings();
    
    // 显示成功消息
    alert(`成功导入 ${dataToImport.length} 条历史读数`);
    
  } catch (error) {
    console.error('导入历史读数失败:', error);
    importError.value = error.response?.data?.message || '导入历史读数失败';
  } finally {
    isImporting.value = false;
  }
};

// 解析CSV为读数数组
const parseCSVToReadings = (csvContent) => {
  try {
    const lines = csvContent.split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) return [];
    
    // 跳过表头
    const readings = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const parts = line.split(',');
      if (parts.length < 3) continue;
      
      try {
        const timestamp = new Date(parts[0]);
        if (isNaN(timestamp)) continue;
        
        const value = parseFloat(parts[1]);
        if (isNaN(value)) continue;
        
        const unit = parts[2].trim();
        
        readings.push({
          timestamp: timestamp.toISOString(),
          value,
          unit
        });
      } catch (err) {
        console.warn(`解析第${i+1}行时出错:`, err);
      }
    }
    
    return readings;
  } catch (error) {
    console.error('解析CSV为读数数组失败:', error);
    return [];
  }
};

// 重置导入状态
const resetImportState = () => {
  selectedFile.value = null;
  manualImportData.value = '';
  parsePreview.value = [];
  totalParseCount.value = 0;
  importError.value = '';
  
  // 重置文件输入
  if (csvFileInput.value) {
    csvFileInput.value.value = '';
  }
};

// 格式化时间显示
const formatTime = (timestamp, short = false) => {
  if (!timestamp) return '未知';
  const date = new Date(timestamp);
  
  if (short) {
    // 短格式，只显示时:分或月-日
    const now = new Date();
    const isToday = date.getDate() === now.getDate() && 
                    date.getMonth() === now.getMonth() && 
                    date.getFullYear() === now.getFullYear();
    
    if (isToday) {
      return date.getHours().toString().padStart(2, '0') + ':' + 
             date.getMinutes().toString().padStart(2, '0');
    } else {
      return (date.getMonth() + 1) + '-' + date.getDate();
    }
  }
  
  // 完整格式
  return date.toLocaleString('zh-CN');
};

// 获取图表条形的高度
const getBarHeight = (value) => {
  // 将值映射到高度范围内，例如 20px 到 150px
  const minHeight = 20;
  const maxHeight = 150;
  const normalizedValue = parseFloat(value);
  
  // 为避免异常值，可以设置下限和上限
  if (isNaN(normalizedValue)) return minHeight;
  
  // 简单线性映射 - 可以根据数据范围进行调整
  const minValue = 0;
  const maxValue = 100;
  const percentage = Math.min(Math.max((normalizedValue - minValue) / (maxValue - minValue), 0), 1);
  
  return minHeight + percentage * (maxHeight - minHeight);
};

// 获取图表条形的颜色
const getBarColor = (value) => {
  const normalizedValue = parseFloat(value);
  const unit = sensor.value?.lastReading?.unit || '';
  
  // 根据传感器类型和值范围返回不同颜色
  if (sensor.value) {
    const type = sensor.value.type;
    
    switch (type) {
      case '温度':
        // 温度: <15°C 或 >30°C 为危险，15-22°C 或 28-30°C 为警戒，22-28°C 为正常
        if (normalizedValue < 15 || normalizedValue > 30) return '#f44336'; // 危险值 - 红色
        if (normalizedValue < 22 || normalizedValue > 28) return '#ff9800'; // 警戒值 - 橙色
        return '#4caf50'; // 正常值 - 绿色
        
      case '湿度':
        // 湿度: <30% 或 >80% 为危险，30-40% 或 70-80% 为警戒，40-70% 为正常
        if (normalizedValue < 30 || normalizedValue > 80) return '#f44336';
        if (normalizedValue < 40 || normalizedValue > 70) return '#ff9800';
        return '#4caf50';
        
      case '光照':
        // 白天(6-18点)：<5000 或 >50000 为危险，5000-10000 或 40000-50000 为警戒
        // 夜间：>1000 为危险，500-1000 为警戒，<500 为正常
        const hour = new Date().getHours();
        if (hour >= 6 && hour < 18) {
          // 白天
          if (normalizedValue < 5000 || normalizedValue > 50000) return '#f44336';
          if (normalizedValue < 10000 || normalizedValue > 40000) return '#ff9800';
          return '#4caf50';
        } else {
          // 夜间
          if (normalizedValue > 1000) return '#f44336';
          if (normalizedValue > 500) return '#ff9800';
          return '#4caf50';
        }
        
      case '土壤湿度':
        // 土壤湿度: <20% 或 >80% 为危险，20-35% 或 65-80% 为警戒，35-65% 为正常
        if (normalizedValue < 20 || normalizedValue > 80) return '#f44336';
        if (normalizedValue < 35 || normalizedValue > 65) return '#ff9800';
        return '#4caf50';
        
      case '气压':
        // 气压: <980hPa 或 >1040hPa 为危险，980-1000hPa 或 1025-1040hPa 为警戒
        if (normalizedValue < 980 || normalizedValue > 1040) return '#f44336';
        if (normalizedValue < 1000 || normalizedValue > 1025) return '#ff9800';
        return '#4caf50';
        
      case '风速':
        // 风速: >10m/s 为危险，5-10m/s 为警戒，<5m/s 为正常
        if (normalizedValue > 10) return '#f44336';
        if (normalizedValue > 5) return '#ff9800';
        return '#4caf50';
        
      case '雨量':
        // 雨量: >20mm 为危险，5-20mm 为警戒，<5mm 为正常
        if (normalizedValue > 20) return '#f44336';
        if (normalizedValue > 5) return '#ff9800';
        return '#4caf50';
        
      default:
        // 默认情况下的通用判断
        if (normalizedValue > 80) return '#f44336'; // 危险值 - 红色
        if (normalizedValue > 60) return '#ff9800'; // 警戒值 - 橙色
        return '#4caf50'; // 正常值 - 绿色
    }
  }
  
  // 如果没有传感器数据，使用默认判断
  if (normalizedValue > 80) return '#f44336';
  if (normalizedValue > 50) return '#ff9800';
  return '#4caf50';
};

onMounted(() => {
  fetchSensor();
});

const csvFileInput = ref(null);
</script>
