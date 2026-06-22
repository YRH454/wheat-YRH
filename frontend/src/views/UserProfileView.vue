<template>
  <div class="profile-container">
    <main class="profile-main">
      <div class="container">
        <div class="page-title-section">
          <h2 class="page-title">个人空间</h2>
          <div class="view-actions">
            <button @click="logout" class="btn btn-secondary">
              <span class="btn-icon">⟶</span> 退出登录
            </button>
          </div>
        </div>
        
        <!-- 数据加载中提示（暂时禁用，确保内容可见） -->
        <div v-if="false && loading" class="loading-container">
          <div class="loading-spinner"></div>
          <p>正在加载您的个人信息...</p>
        </div>
        
        <div v-if="error" class="error-container">
          <p class="error-message">{{ error }}</p>
          <button @click="fetchUserProfile" class="btn btn-secondary">重试</button>
        </div>
        
        <div class="profile-content">
          <div class="profile-grid">
            <!-- 用户信息卡片 -->
            <div class="profile-card" id="user-info-card">
              <div class="card-header">
                <h3 class="card-title">基本信息</h3>
                <div class="card-actions">
                  <button v-if="!isEditing" @click="isEditing = true" class="btn btn-text">
                    <span class="btn-icon"><i class="mdi mdi-pencil"></i></span> 编辑
                  </button>
                </div>
              </div>
              
              <div class="user-profile-section">
                <div class="user-avatar" :style="{ backgroundColor: user.avatarColor }" @click="showAvatarModal = true">
                  {{ userInitials }}
                  <div class="avatar-edit-icon">
                    <span><i class="mdi mdi-pencil"></i></span>
                  </div>
                </div>
                <div class="user-details">
                  <h4 class="user-name">{{ user.username }}</h4>
                  <p class="user-email">{{ user.email }}</p>
                  <p class="user-since">加入时间: {{ formatDate(user.createdAt) }}</p>
                </div>
              </div>
              
              <!-- 表单编辑模式 -->
              <div v-if="isEditing" class="user-form">
                <div class="form-group">
                  <label for="username">用户名</label>
                  <input
                    id="username"
                    v-model="userForm.username"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': userInfoErrors.username }"
                  />
                  <div v-if="userInfoErrors.username" class="invalid-feedback">
                    {{ userInfoErrors.username }}
                  </div>
                </div>
                
                <div class="form-group">
                  <label for="email">电子邮箱</label>
                  <input
                    id="email"
                    v-model="userForm.email"
                    type="email"
                    class="form-control"
                    :class="{ 'is-invalid': userInfoErrors.email }"
                  />
                  <div v-if="userInfoErrors.email" class="invalid-feedback">
                    {{ userInfoErrors.email }}
                  </div>
                </div>
                
                <div class="form-group">
                  <label for="phone">手机号码</label>
                  <input
                    id="phone"
                    v-model="userForm.phone"
                    type="tel"
                    class="form-control"
                  />
                </div>
                
                <div class="form-group">
                  <label for="organization">组织/单位</label>
                  <input
                    id="organization"
                    v-model="userForm.organization"
                    type="text"
                    class="form-control"
                  />
                </div>
                
                <div class="form-actions">
                  <button @click="isEditing = false" class="btn btn-text">取消</button>
                  <button 
                    @click="updateUserInfo"
                    class="btn btn-primary"
                    :disabled="updateUserLoading"
                  >
                    <span v-if="updateUserLoading" class="spinner-icon"></span>
                    <span v-else>保存</span>
                  </button>
                </div>
              </div>
              
              <!-- 只读信息显示模式 -->
              <div v-else class="user-info-display">
                <div class="info-row">
                  <div class="info-label">用户名</div>
                  <div class="info-value">{{ user.username }}</div>
                </div>
                <div class="info-row">
                  <div class="info-label">电子邮箱</div>
                  <div class="info-value">{{ user.email }}</div>
                </div>
                <div class="info-row">
                  <div class="info-label">手机号码</div>
                  <div class="info-value">{{ user.phone || '未设置' }}</div>
                </div>
                <div class="info-row">
                  <div class="info-label">组织/单位</div>
                  <div class="info-value">{{ user.organization || '未设置' }}</div>
                </div>
              </div>
            </div>
            
            <!-- 用户统计卡片 -->
            <div class="profile-card">
              <div class="card-header">
                <h3 class="card-title">我的数据</h3>
              </div>
              
              <div class="stats-grid">
                <div class="stat-item">
                  <div class="stat-icon field-icon"><i class="mdi mdi-barley"></i></div>
                  <div class="stat-value">{{ userStats.fields }}</div>
                  <div class="stat-label">我的地块</div>
                </div>
                <div class="stat-item">
                  <div class="stat-icon sensor-icon"><i class="mdi mdi-access-point"></i></div>
                  <div class="stat-value">{{ userStats.sensors }}</div>
                  <div class="stat-label">传感器</div>
                </div>
                <div class="stat-item">
                  <div class="stat-icon pest-icon"><i class="mdi mdi-bug"></i></div>
                  <div class="stat-value">{{ userStats.pestDetections }}</div>
                  <div class="stat-label">虫害检测</div>
                </div>
                <div class="stat-item">
                  <div class="stat-icon activity-icon"><i class="mdi mdi-chart-bar"></i></div>
                  <div class="stat-value">{{ userStats.activities }}</div>
                  <div class="stat-label">活动记录</div>
                </div>
              </div>
            </div>
            
            <!-- 安全设置卡片 -->
            <div class="profile-card">
              <div class="card-header">
                <h3 class="card-title">安全设置</h3>
              </div>
              
              <div class="security-section">
                <!-- <h4 class="section-subtitle">修改密码</h4> -->
                
                <div class="password-form">
                  <div class="form-group">
                    <label for="currentPassword">当前密码</label>
                    <input
                      id="currentPassword"
                      v-model="passwordForm.currentPassword"
                      type="password"
                      class="form-control"
                      :class="{ 'is-invalid': passwordErrors.currentPassword }"
                    />
                    <div v-if="passwordErrors.currentPassword" class="invalid-feedback">
                      {{ passwordErrors.currentPassword }}
                    </div>
                  </div>
                  
                  <div class="form-group">
                    <label for="newPassword">新密码</label>
                    <input
                      id="newPassword"
                      v-model="passwordForm.newPassword"
                      type="password"
                      class="form-control"
                      :class="{ 'is-invalid': passwordErrors.newPassword }"
                    />
                    <div v-if="passwordErrors.newPassword" class="invalid-feedback">
                      {{ passwordErrors.newPassword }}
                    </div>
                  </div>
                  
                  <div class="form-group">
                    <label for="confirmPassword">确认新密码</label>
                    <input
                      id="confirmPassword"
                      v-model="passwordForm.confirmPassword"
                      type="password"
                      class="form-control"
                      :class="{ 'is-invalid': passwordErrors.confirmPassword }"
                    />
                    <div v-if="passwordErrors.confirmPassword" class="invalid-feedback">
                      {{ passwordErrors.confirmPassword }}
                    </div>
                  </div>
                  
                  <div class="form-actions">
                    <button 
                      @click="updatePassword"
                      class="btn btn-primary"
                      :disabled="updatePasswordLoading"
                    >
                      <span v-if="updatePasswordLoading" class="spinner-icon"></span>
                      <span v-else>更新密码</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 活动记录卡片 -->
            <div class="profile-card activities-card">
              <div class="card-header">
                <h3 class="card-title">最近活动</h3>
              </div>
              
              <div class="activities-list">
                <div v-if="userActivities.length === 0" class="empty-activities">
                  <p>暂无活动记录</p>
                </div>
                
                <div v-else v-for="activity in userActivities" :key="activity._id" class="activity-item">
                  <div class="activity-icon" :class="`activity-type-${activity.type}`">
                    {{ getActivityIcon(activity.type) }}
                  </div>
                  <div class="activity-content">
                    <div class="activity-title">{{ activity.title }}</div>
                    <div class="activity-description">{{ activity.description }}</div>
                    <div class="activity-time">{{ formatTime(activity.timestamp) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
    
    <!-- 消息提示 -->
    <div v-if="showMessage" class="toast-message" :class="messageType">
      {{ message }}
    </div>
    
    <footer class="page-footer">
      <div class="container">
        <p>© 2025 小麦种植管理系统 | 专注于提供高效的小麦种植解决方案</p>
      </div>
    </footer>
    
    <!-- 添加头像编辑弹窗 -->
    <div v-if="showAvatarModal" class="modal-overlay" @click.self="showAvatarModal = false">
      <div class="modal-container">
        <div class="modal-header">
          <h3 class="modal-title">更改头像颜色</h3>
          <button class="close-modal" @click="showAvatarModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="avatar-modal-content">
            <div class="avatar-preview-large" :style="{ backgroundColor: user.avatarColor }">
              {{ userInitials }}
            </div>
            <p class="avatar-hint">选择您喜欢的颜色</p>
            <div class="avatar-colors">
              <div 
                v-for="color in avatarColors" 
                :key="color" 
                class="color-option"
                :style="{ backgroundColor: color }"
                :class="{ selected: user.avatarColor === color }"
                @click="selectAvatarColor(color)"
              ></div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-text" @click="showAvatarModal = false">取消</button>
          <button 
            @click="updateAvatarColor(); showAvatarModal = false;" 
            class="btn btn-primary"
            :disabled="updateAvatarLoading"
          >
            <span v-if="updateAvatarLoading" class="spinner-icon"></span>
            <span v-else>保存</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, nextTick, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api.js'

// 用户数据
const user = ref({
  _id: '',
  username: '',
  email: '',
  phone: '',
  organization: '',
  avatarColor: '#42b983',
  createdAt: new Date().toISOString()
})

// 界面状态
const loading = ref(false)
const error = ref(null)
const isEditing = ref(false)
const updateUserLoading = ref(false)
const updatePasswordLoading = ref(false)
const updateAvatarLoading = ref(false)

// 消息提示
const message = ref('')
const messageType = ref('success')
const showMessage = ref(false)

// 表单数据
const userForm = ref({
  username: '',
  email: '',
  phone: '',
  organization: ''
})

const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 表单错误
const userInfoErrors = reactive({
  username: '',
  email: ''
})

const passwordErrors = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 用户统计数据
const userStats = ref({
  fields: 0,
  sensors: 0,
  pestDetections: 0,
  activities: 0
})

// 用户活动记录
const userActivities = ref([])

// 头像颜色选项
const avatarColors = [
  '#42b983', // 绿色
  '#3498db', // 蓝色
  '#9b59b6', // 紫色
  '#f1c40f', // 黄色
  '#e74c3c', // 红色
  '#1abc9c', // 青绿色
  '#34495e', // 深蓝色
  '#e67e22'  // 橙色
]

// 路由
const router = useRouter()

// 计算属性：用户名首字母
const userInitials = computed(() => {
  if (!user.value.username) return ''
  return user.value.username.charAt(0).toUpperCase()
})

// 获取用户信息
async function fetchUserProfile() {
  console.log('开始获取用户信息...')
  loading.value = true
  error.value = null
  
  try {
    // 检查是否有token
    const token = localStorage.getItem('token')
    if (!token) {
      console.error('没有找到token，用户未登录')
      throw new Error('请先登录')
    }
    
    console.log('正在请求用户数据...')
    // 请求用户信息
    const response = await api.get('/auth/me')
    console.log('获取用户数据成功:', response.data)
    
    // 确保即使返回数据不完整也能正常显示
    user.value = {
      _id: response.data.user?._id || 'default-id',
      username: response.data.user?.username || '用户',
      email: response.data.user?.email || 'user@example.com',
      phone: response.data.user?.phone || '',
      organization: response.data.user?.organization || '',
      avatarColor: response.data.user?.avatarColor || '#3498db',
      createdAt: response.data.user?.createdAt || new Date().toISOString()
    }
    
    // 设置表单初始值
    userForm.value = {
      username: user.value.username,
      email: user.value.email,
      phone: user.value.phone,
      organization: user.value.organization
    }
    
    // 尝试获取用户统计数据，但不影响主界面显示
    try {
      await fetchUserStats()
    } catch (statsError) {
      console.error('获取用户统计数据失败:', statsError)
      // 不设置全局错误，仅日志记录
    }
    
    // 尝试获取用户活动，但不影响主界面显示
    try {
      await fetchUserActivities()
    } catch (activitiesError) {
      console.error('获取用户活动数据失败:', activitiesError)
      // 不设置全局错误，仅日志记录
    }
  } catch (err) {
    console.error('获取用户信息失败:', err)
    error.value = err.message || '获取用户信息失败'
    
    // 设置默认值确保UI不会崩溃
    user.value = {
      _id: 'default-id',
      username: '访客用户',
      email: 'guest@example.com',
      phone: '',
      organization: '',
      avatarColor: '#95a5a6',
      createdAt: new Date().toISOString()
    }
  } finally {
    loading.value = false
    console.log('用户数据加载完成')
  }
}

// 获取用户统计数据
async function fetchUserStats() {
  console.log('开始获取用户统计数据...')
  
  try {
    const response = await api.get('/users/stats')
    console.log('统计数据响应:', response.data)
    
    if (response.data?.success) {
      // 确保所有字段都有默认值，避免NaN或undefined
      userStats.value = {
        fields: typeof response.data.stats?.fields === 'number' ? response.data.stats.fields : 0,
        sensors: typeof response.data.stats?.sensors === 'number' ? response.data.stats.sensors : 0,
        pestDetections: typeof response.data.stats?.pestDetections === 'number' ? response.data.stats.pestDetections : 0,
        activities: typeof response.data.stats?.activities === 'number' ? response.data.stats.activities : 0
      }
      console.log('统计数据已更新:', userStats.value)
    } else {
      console.warn('获取统计数据响应错误:', response.data?.message || '未知错误')
      // 设置默认统计数据
      userStats.value = { fields: 0, sensors: 0, pestDetections: 0, activities: 0 }
    }
  } catch (err) {
    console.error('获取统计数据请求失败:', err)
    // 设置默认统计数据并确保UI不会崩溃
    userStats.value = { fields: 0, sensors: 0, pestDetections: 0, activities: 0 }
    // 向上层抛出错误，允许上层函数处理
    throw err
  }
}

// 获取用户活动
async function fetchUserActivities() {
  console.log('开始获取用户活动数据...')
  
  try {
    const response = await api.get('/users/activities')
    console.log('获取用户活动响应:', response.data)
    
    if (response.data?.success && Array.isArray(response.data.activities)) {
      // 确保数据安全，即便活动数据不完整
      userActivities.value = response.data.activities.map(activity => ({
        _id: activity._id || `activity-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: activity.type || 'other',
        title: activity.title || '未知活动',
        description: activity.description || '无详细信息',
        timestamp: activity.timestamp || new Date().toISOString()
      })).slice(0, 10) // 只显示最近的10条记录
      
      console.log('活动数据已更新，共', userActivities.value.length, '条')
    } else {
      console.warn('获取用户活动响应异常:', response.data?.message || '未知错误')
      userActivities.value = [
        {
          _id: 'default-activity-1',
          type: 'login',
          title: '系统登录',
          description: '您登录了系统',
          timestamp: new Date().toISOString()
        }
      ]
    }
  } catch (err) {
    console.error('获取用户活动请求失败:', err)
    // 设置一个默认示例活动
    userActivities.value = [
      {
        _id: 'default-activity-1',
        type: 'login',
        title: '系统登录',
        description: '您登录了系统',
        timestamp: new Date().toISOString()
      }
    ]
    throw err
  }
}

// 更新用户信息
async function updateUserInfo() {
  // 重置错误信息
  userInfoErrors.username = ''
  userInfoErrors.email = ''
  
  // 验证用户名
  if (userForm.value.username.length < 3) {
    userInfoErrors.username = '用户名至少需要3个字符'
    return
  }
  
  // 验证邮箱
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(userForm.value.email)) {
    userInfoErrors.email = '请输入有效的电子邮箱地址'
    return
  }
  
  updateUserLoading.value = true
  
  try {
    const response = await api.put('/users/profile', userForm.value)
    
    if (response.data.success) {
      // 更新本地用户数据
      user.value = {
        ...user.value,
        ...response.data.user
      }
      
      // 关闭编辑模式
      isEditing.value = false
      
      // 更新本地存储中的用户信息
      const userData = JSON.parse(localStorage.getItem('user') || '{}')
      userData.username = user.value.username
      userData.email = user.value.email
      localStorage.setItem('user', JSON.stringify(userData))
      
      showSuccessMessage('用户信息已更新')
    } else {
      showErrorMessage(response.data.message || '更新失败')
    }
  } catch (err) {
    console.error('更新用户信息失败:', err)
    showErrorMessage(err.response?.data?.message || '更新失败，请稍后再试')
  } finally {
    updateUserLoading.value = false
  }
}

// 更新密码
async function updatePassword() {
  // 重置错误信息
  passwordErrors.currentPassword = ''
  passwordErrors.newPassword = ''
  passwordErrors.confirmPassword = ''
  
  // 验证新密码长度
  if (passwordForm.value.newPassword.length < 6) {
    passwordErrors.newPassword = '新密码至少需要6个字符'
    return
  }
  
  // 验证确认密码
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    passwordErrors.confirmPassword = '两次输入的密码不一致'
    return
  }
  
  updatePasswordLoading.value = true
  
  try {
    const response = await api.put('/users/password', {
      currentPassword: passwordForm.value.currentPassword,
      newPassword: passwordForm.value.newPassword
    })
    
    if (response.data.success) {
      // 清空密码表单
      passwordForm.value.currentPassword = ''
      passwordForm.value.newPassword = ''
      passwordForm.value.confirmPassword = ''
      
      showSuccessMessage('密码已成功更新')
    } else {
      if (response.data.message === '当前密码不正确') {
        passwordErrors.currentPassword = '当前密码不正确'
      } else {
        showErrorMessage(response.data.message || '更新密码失败')
      }
    }
  } catch (err) {
    console.error('更新密码失败:', err)
    showErrorMessage(err.response?.data?.message || '更新密码失败，请稍后再试')
  } finally {
    updatePasswordLoading.value = false
  }
}

// 选择头像颜色
function selectAvatarColor(color) {
  user.value.avatarColor = color
}

// 更新头像颜色
async function updateAvatarColor() {
  updateAvatarLoading.value = true
  
  try {
    const response = await api.put('/users/avatar', {
      avatarColor: user.value.avatarColor
    })
    
    if (response.data.success) {
      // 更新本地存储中的用户信息
      const userData = JSON.parse(localStorage.getItem('user') || '{}')
      userData.avatarColor = user.value.avatarColor
      localStorage.setItem('user', JSON.stringify(userData))
      
      // 创建并派发自定义事件，通知其他组件头像颜色已更新
      const avatarEvent = new CustomEvent('avatarColorChanged', {
        detail: { color: user.value.avatarColor }
      })
      window.dispatchEvent(avatarEvent)
      
      showSuccessMessage('头像颜色已更新')
    } else {
      showErrorMessage(response.data.message || '更新失败')
    }
  } catch (err) {
    console.error('更新头像颜色失败:', err)
    showErrorMessage(err.response?.data?.message || '更新失败，请稍后再试')
  } finally {
    updateAvatarLoading.value = false
  }
}

// 获取活动图标
function getActivityIcon(type) {
  switch (type) {
    case 'login': return '🔐'
    case 'field': return '<i class="mdi mdi-barley"></i>'
    case 'sensor': return '<i class="mdi mdi-access-point"></i>'
    case 'pest': return '<i class="mdi mdi-bug"></i>'
    case 'profile': return '👤'
    case 'password': return '🔑'
    default: return '<i class="mdi mdi-file-document-outline"></i>'
  }
}

// 显示成功消息
function showSuccessMessage(msg) {
  message.value = msg
  messageType.value = 'success'
  showMessage.value = true
  
  setTimeout(() => {
    showMessage.value = false
  }, 3000)
}

// 显示错误消息
function showErrorMessage(msg) {
  message.value = msg
  messageType.value = 'error'
  showMessage.value = true
  
  setTimeout(() => {
    showMessage.value = false
  }, 3000)
}

// 退出登录
function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push('/')
}

// 格式化日期
function formatDate(dateString) {
  if (!dateString) return '未知'
  
  const date = new Date(dateString)
  const now = new Date()
  const diffTime = Math.abs(now - date)
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays <= 1) {
    return '今天'
  } else if (diffDays <= 2) {
    return '昨天'
  } else if (diffDays <= 7) {
    return `${diffDays}天前`
  } else {
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }
}

// 格式化时间
function formatTime(timestamp) {
  if (!timestamp) return '未知时间'
  
  const date = new Date(timestamp)
  const now = new Date()
  const diffTime = now - date
  
  // 如果时间差小于1分钟
  if (diffTime < 60 * 1000) {
    return '刚刚'
  }
  
  // 如果时间差小于1小时
  if (diffTime < 60 * 60 * 1000) {
    const minutes = Math.floor(diffTime / (60 * 1000))
    return `${minutes}分钟前`
  }
  
  // 如果时间差小于24小时
  if (diffTime < 24 * 60 * 60 * 1000) {
    const hours = Math.floor(diffTime / (60 * 60 * 1000))
    return `${hours}小时前`
  }
  
  // 如果时间差小于7天
  if (diffTime < 7 * 24 * 60 * 60 * 1000) {
    const days = Math.floor(diffTime / (24 * 60 * 60 * 1000))
    return `${days}天前`
  }
  
  // 否则返回完整日期
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 添加头像编辑弹窗
const showAvatarModal = ref(false)

onMounted(async () => {
  console.log('个人空间组件已挂载')
  loading.value = false // 初始设置为false，确保DOM元素先渲染出来
  
  // 延迟获取实际数据，确保界面先呈现
  setTimeout(() => {
    fetchUserProfile()
  }, 100)
  
  // 监听loading状态，当变为false时应用动画
  watch(loading, async (newValue) => {
    if (newValue === false) {
      await nextTick() // 确保DOM已更新
      
      // 使用一些延迟来确保DOM完全渲染
      setTimeout(() => {
        const cards = document.querySelectorAll('.profile-card')
        console.log('找到卡片元素:', cards.length)
        
        // 为每个卡片应用动画
        cards.forEach((card, index) => {
          setTimeout(() => {
            card.style.opacity = '1'
            card.style.transform = 'translateY(0)'
          }, index * 100) // 顺序动画，每个卡片间隔100ms
        })
      }, 200)
    }
  }, { immediate: true })
})
</script>

<style lang="scss" scoped>
.profile-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
}

.profile-main {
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
  font-weight: 600;
}

.view-actions {
  display: flex;
  gap: 10px;
}

/* 按钮样式 */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
  outline: none;
}

.btn-primary {
  background-color: #42b983;
  color: white;
}

.btn-primary:hover {
  background-color: #3aa876;
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(66, 185, 131, 0.15);
}

.btn-secondary {
  background-color: #f3f4f6;
  color: #2c3e50;
  border: 1px solid #ddd;
}

.btn-secondary:hover {
  background-color: #e9ecef;
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.05);
}

.btn-text {
  background: none;
  color: #42b983;
  padding: 6px 12px;
}

.btn-text:hover {
  background-color: rgba(66, 185, 131, 0.1);
}

.btn-danger {
  color: #e53935;
}

.btn-danger:hover {
  background-color: rgba(229, 57, 53, 0.1);
}

.btn-icon {
  margin-right: 6px;
  font-size: 18px;
}

.spinner-icon {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: #fff;
  animation: spin 1s ease-in-out infinite;
  margin-right: 8px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 加载和错误状态 */
.loading-container, .error-container {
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

.error-message {
  color: #e53935;
  margin-bottom: 20px;
}

/* 卡片网格布局 */
.profile-content {
  margin-top: 20px;
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 25px;
}

.profile-card {
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  padding: 0;
  margin-bottom: 10px;
  transition: all 0.3s ease-out, opacity 0.4s ease;
  opacity: 0;
  transform: translateY(20px);
  will-change: transform, opacity;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.card-title {
  margin: 0;
  font-size: 18px;
  color: #2c3e50;
  font-weight: 600;
}

.card-actions {
  display: flex;
  gap: 10px;
}

/* 用户信息区域 */
.user-profile-section {
  display: flex;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.user-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 600;
  color: white;
  margin-right: 20px;
  position: relative;
  cursor: pointer;
  transition: transform 0.3s ease;
  
  &:hover {
    transform: scale(1.05);
    
    .avatar-edit-icon {
      opacity: 1;
    }
  }
}

.avatar-edit-icon {
  position: absolute;
  right: -5px;
  bottom: -5px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background-color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  opacity: 0;
  transition: opacity 0.3s ease;
  
  span {
    font-size: 16px;
  }
}

.user-details {
  flex: 1;
}

.user-name {
  margin: 0 0 5px;
  font-size: 20px;
  font-weight: 600;
  color: #2c3e50;
}

.user-email {
  margin: 0 0 5px;
  color: #666;
}

.user-since {
  margin: 0;
  font-size: 14px;
  color: #999;
}

/* 表单样式 */
.user-form, .password-form {
  padding: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #2c3e50;
}

.form-control {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 16px;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.form-control:focus {
  border-color: #42b983;
  box-shadow: 0 0 0 3px rgba(66, 185, 131, 0.2);
}

.is-invalid {
  border-color: #e53935;
}

.invalid-feedback {
  color: #e53935;
  font-size: 14px;
  margin-top: 5px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

/* 用户信息显示样式 */
.user-info-display {
  padding: 20px;
}

.info-row {
  display: flex;
  margin-bottom: 15px;
}

.info-label {
  width: 120px;
  font-weight: 500;
  color: #666;
}

.info-value {
  flex: 1;
  color: #2c3e50;
}

/* 头像设置区域 */
.avatar-section {
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar-preview {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  color: white;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.avatar-controls {
  width: 100%;
  text-align: center;
}

.avatar-hint {
  margin-bottom: 15px;
  color: #666;
}

.avatar-colors {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 10px;
}

.color-option {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  cursor: pointer;
  transition: transform 0.2s ease;
  
  &:hover {
    transform: scale(1.1);
  }
  
  &.selected {
    box-shadow: 0 0 0 3px white, 0 0 0 5px var(--color-primary);
  }
}

/* 统计卡片样式 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  padding: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 15px;
  background-color: #f9f9f9;
  border-radius: 8px;
  transition: transform 0.2s;
}

.stat-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.08);
}

.stat-icon {
  font-size: 32px;
  margin-bottom: 10px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 14px;
  color: #666;
}

/* 活动记录样式 */
.activities-card {
  grid-column: 1 / -1;
}

.activities-list {
  padding: 20px;
  max-height: 400px;
  overflow-y: auto;
}

.activity-item {
  display: flex;
  padding: 15px;
  border-bottom: 1px solid #f0f0f0;
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 15px;
  font-size: 18px;
}

.activity-type-login { background-color: #e3f2fd; color: #1976d2; }
.activity-type-field { background-color: #e8f5e9; color: #43a047; }
.activity-type-sensor { background-color: #fff3e0; color: #ff9800; }
.activity-type-pest { background-color: #ffebee; color: #e53935; }
.activity-type-profile { background-color: #e8eaf6; color: #3f51b5; }
.activity-type-other { background-color: #f5f5f5; color: #757575; }

.activity-content {
  flex: 1;
}

.activity-title {
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 5px;
}

.activity-description {
  color: #666;
  margin-bottom: 5px;
}

.activity-time {
  font-size: 12px;
  color: #999;
}

.empty-activities {
  text-align: center;
  padding: 40px 0;
  color: #999;
}

/* 消息提示 */
.toast-message {
  position: fixed;
  bottom: 30px;
  right: 30px;
  padding: 12px 20px;
  border-radius: 8px;
  color: white;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  animation: fadeInUp 0.3s, fadeOut 0.3s 3s forwards;
  z-index: 1000;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeOut {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

.success {
  background-color: #42b983;
}

.error {
  background-color: #e53935;
}

.warning {
  background-color: #ff9800;
}

.page-footer {
  background-color: #f5f5f5;
  padding: 20px 0;
  text-align: center;
  color: #666;
  font-size: 14px;
  margin-top: 40px;
}

/* 响应式布局 */
@media (max-width: 768px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
  
  .page-title-section {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .view-actions {
    margin-top: 15px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
}

// 弹窗样式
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
  border-radius: 12px;
  width: 90%;
  max-width: 450px;
  box-shadow: 0 5px 20px rgba(0, 0, 0, 0.2);
  overflow: hidden;
  animation: modalFadeIn 0.3s ease;
}

@keyframes modalFadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #eee;
}

.modal-title {
  margin: 0;
  font-size: 18px;
  color: #333;
}

.close-modal {
  background: none;
  border: none;
  font-size: 24px;
  color: #666;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  
  &:hover {
    color: #333;
  }
}

.modal-body {
  padding: 20px;
}

.modal-footer {
  padding: 15px 20px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.avatar-modal-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar-preview-large {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  font-weight: 600;
  color: white;
  margin-bottom: 20px;
  transition: background-color 0.3s ease;
}

.avatar-colors {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 10px;
}

.color-option {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  cursor: pointer;
  transition: transform 0.2s ease;
  
  &:hover {
    transform: scale(1.1);
  }
  
  &.selected {
    box-shadow: 0 0 0 3px white, 0 0 0 5px var(--color-primary);
  }
}

.spinner-icon {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: white;
  animation: spin 1s ease-in-out infinite;
  margin-right: 5px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style> 