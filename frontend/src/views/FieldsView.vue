<template>
  <div class="fields-container">
    <main class="fields-main">
      <div class="container">
        <div class="page-title-section">
          <h2 class="page-title">我的小麦地块</h2>
          <div class="view-actions">
            <div class="view-toggle">
              <router-link to="/fields" class="btn btn-primary">列表视图</router-link>
              <router-link to="/fields/map" class="btn btn-text">地图视图</router-link>
            </div>
            <router-link to="/fields/new" class="btn btn-primary">
              <span class="btn-icon">+</span> 添加新地块
            </router-link>
          </div>
        </div>
        
        <div v-if="loading" class="loading-container">
          <div class="loading-spinner"></div>
          <p>加载中...</p>
        </div>
        
        <div v-else-if="error" class="error-container">
          <p class="error-message">{{ error }}</p>
          <button @click="fetchFields" class="btn btn-secondary">重试</button>
        </div>
        
        <div v-else-if="fields.length === 0" class="empty-container">
          <div class="empty-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
              <path d="M8 12h8"></path>
              <path d="M12 8v8"></path>
            </svg>
          </div>
          <h3>暂无地块</h3>
          <p>您还没有添加任何小麦地块，点击"添加新地块"开始管理您的小麦种植。</p>
          <router-link to="/fields/new" class="btn btn-primary mt-3">添加新地块</router-link>
        </div>
        
        <div v-else class="fields-grid">
          <div v-for="field in fields" :key="field._id" class="field-card" @click="viewFieldDetail(field._id)">
            <div class="field-status" :class="getStatusClass(field.status)">
              {{ field.status }}
            </div>
            <h3 class="field-name">{{ field.name }}</h3>
            <div class="field-info">
              <div class="info-item">
                <span class="info-label">面积:</span>
                <span class="info-value">{{ field.area }} 亩</span>
              </div>
              <div class="info-item">
                <span class="info-label">位置:</span>
                <span class="info-value">{{ field.location }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">小麦品种:</span>
                <span class="info-value">{{ field.wheatVariety }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">种植日期:</span>
                <span class="info-value">{{ formatDate(field.plantingDate) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">预计收获:</span>
                <span class="info-value">{{ formatDate(field.expectedHarvestDate) }}</span>
              </div>
            </div>
            <div class="field-actions">
              <button class="btn btn-text" @click.stop="editField(field._id)">编辑</button>
              <button class="btn btn-text btn-danger" @click.stop="confirmDelete(field)">删除</button>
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
          您确定要删除地块 "{{ fieldToDelete?.name }}" 吗？此操作无法撤销。
        </p>
        <div class="modal-actions">
          <button class="btn btn-text" @click="showDeleteModal = false">取消</button>
          <button class="btn btn-danger" @click="deleteField" :disabled="isDeleting">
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
import { ref, reactive, computed, onMounted, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { fieldAPI } from '@/services/api';
import gsap from 'gsap';

const router = useRouter();
const fields = ref([]);
const loading = ref(true);
const error = ref('');
const showUserDropdown = ref(false);
const showDeleteModal = ref(false);
const fieldToDelete = ref(null);
const isDeleting = ref(false);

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

// 获取地块列表
const fetchFields = async () => {
  loading.value = true;
  error.value = '';
  
  try {
    const response = await fieldAPI.getFields();
    fields.value = response.data.data;
  } catch (err) {
    console.error('获取地块失败:', err);
    error.value = err.response?.data?.message || '获取地块失败，请稍后再试';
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
    '已收获': 'status-harvested',
    '休耕中': 'status-fallow'
  };
  
  return statusMap[status] || 'status-default';
};

// 查看地块详情
const viewFieldDetail = (id) => {
  router.push(`/fields/${id}`);
};

// 编辑地块
const editField = (id) => {
  router.push(`/fields/${id}/edit`);
};

// 确认删除地块
const confirmDelete = (field) => {
  fieldToDelete.value = field;
  showDeleteModal.value = true;
};

// 删除地块
const deleteField = async () => {
  if (!fieldToDelete.value) return;
  
  isDeleting.value = true;
  
  try {
    await fieldAPI.deleteField(fieldToDelete.value._id);
    // 从列表中移除已删除的地块
    fields.value = fields.value.filter(field => field._id !== fieldToDelete.value._id);
    showDeleteModal.value = false;
    fieldToDelete.value = null;
  } catch (err) {
    console.error('删除地块失败:', err);
    error.value = err.response?.data?.message || '删除地块失败，请稍后再试';
  } finally {
    isDeleting.value = false;
  }
};

// 切换用户下拉菜单
const toggleUserDropdown = () => {
  showUserDropdown.value = !showUserDropdown.value;
};

// 退出登录
const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  router.push('/');
};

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
  
  // 获取地块列表
  fetchFields();
  
  // 添加页面加载动画
  gsap.from('.page-title-section', {
    y: -30,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
  });
  
  // 确保元素存在后再应用动画
  if (fields.value.length > 0) {
    // 使用nextTick确保DOM已更新
    nextTick(() => {
      const fieldCards = document.querySelectorAll('.field-card');
      if (fieldCards.length > 0) {
        gsap.from(fieldCards, {
          y: 40,
          opacity: 0,
          duration: 0.6,
          stagger: 0.1,
          delay: 0.3,
          ease: 'back.out(1.4)'
        });
      }
    });
  }
  
  // 点击页面其他区域关闭下拉菜单
  document.addEventListener('click', (event) => {
    const userMenu = document.querySelector('.user-menu');
    if (userMenu && !userMenu.contains(event.target)) {
      showUserDropdown.value = false;
    }
  });
});
</script>

<style lang="scss" scoped>
@use "sass:color";

.fields-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.fields-main {
  flex: 1;
  padding: 2rem 0;
  
  .page-title-section {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
    
    .page-title {
      font-size: 1.8rem;
      font-weight: 700;
      color: var(--color-primary-dark);
    }
    
    .view-actions {
      display: flex;
      align-items: center;
      
      .view-toggle {
        margin-right: 1rem;
        display: flex;
        border-radius: var(--radius-md);
        overflow: hidden;
        border: 1px solid var(--color-border);
        
        .btn {
          padding: 0.5rem 1rem;
          border-radius: 0;
          border: none;
          
          &.btn-primary {
            background-color: var(--color-primary);
          }
          
          &.btn-text {
            background-color: var(--color-white);
            color: var(--color-text-light);
            
            &:hover {
              color: var(--color-primary);
            }
          }
        }
      }
      
      .btn-primary {
        background-color: var(--color-primary);
        color: var(--color-text);
        display: flex;
        align-items: center;
        
        .btn-icon {
          margin-right: 0.5rem;
          font-size: 1.2rem;
          font-weight: 700;
        }
        
        &:hover {
          background-color: var(--color-primary-dark);
        }
      }
    }
  }
  
  .loading-container, .error-container, .empty-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 3rem 0;
    text-align: center;
    
    .loading-spinner {
      width: 40px;
      height: 40px;
      border: 3px solid rgba(0, 0, 0, 0.1);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 1rem;
      
      &.small {
        width: 20px;
        height: 20px;
        border-width: 2px;
      }
    }
    
    .error-message {
      color: var(--color-error);
      margin-bottom: 1rem;
    }
    
    .empty-icon {
      color: var(--color-text-light);
      margin-bottom: 1rem;
    }
    
    h3 {
      font-size: 1.5rem;
      font-weight: 600;
      margin-bottom: 0.5rem;
      color: var(--color-text);
    }
    
    p {
      color: var(--color-text-light);
      max-width: 500px;
      margin-bottom: 1.5rem;
    }
  }
  
  .fields-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 1.5rem;
    
    .field-card {
      background-color: var(--color-white);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-md);
      padding: 1.5rem;
      transition: transform var(--transition-normal), box-shadow var(--transition-normal);
      position: relative;
      cursor: pointer;
      
      &:hover {
        transform: translateY(-5px);
        box-shadow: var(--shadow-lg);
      }
      
      .field-status {
        position: absolute;
        top: 1rem;
        right: 1rem;
        padding: 0.25rem 0.75rem;
        border-radius: var(--radius-sm);
        font-size: 0.8rem;
        font-weight: 600;
        
        &.status-preparing {
          background-color: rgba(230, 195, 92, 0.2);
          color: var(--color-primary-dark);
        }
        
        &.status-planting {
          background-color: rgba(74, 124, 89, 0.2);
          color: var(--color-secondary);
        }
        
        &.status-growing {
          background-color: rgba(60, 137, 109, 0.2);
          color: var(--color-success);
        }
        
        &.status-harvesting {
          background-color: rgba(164, 74, 63, 0.2);
          color: var(--color-accent);
        }
        
        &.status-harvested {
          background-color: rgba(102, 102, 102, 0.2);
          color: var(--color-text);
        }
        
        &.status-fallow {
          background-color: rgba(214, 64, 69, 0.2);
          color: var(--color-error);
        }
      }
      
      .field-name {
        font-size: 1.25rem;
        font-weight: 600;
        margin-bottom: 1rem;
        color: var(--color-text);
        padding-right: 80px; // 为状态标签留出空间
      }
      
      .field-info {
        margin-bottom: 1.5rem;
        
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
          }
        }
      }
      
      .field-actions {
        display: flex;
        justify-content: flex-end;
        border-top: 1px solid #eee;
        padding-top: 1rem;
        
        .btn-text {
          padding: 0.5rem 1rem;
          
          &.btn-danger {
            color: var(--color-error);
            
            &:hover {
              background-color: color.adjust(#d64045, $lightness: -10%);
            }
          }
        }
      }
    }
  }
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  
  .modal-container {
    background-color: var(--color-white);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    width: 90%;
    max-width: 500px;
    padding: 2rem;
    
    .modal-title {
      font-size: 1.5rem;
      font-weight: 600;
      margin-bottom: 1rem;
      color: var(--color-text);
    }
    
    .modal-content {
      color: var(--color-text-light);
      margin-bottom: 1.5rem;
    }
    
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      
      .btn {
        margin-left: 1rem;
      }
      
      .btn-danger {
        background-color: var(--color-error);
        color: var(--color-white);
        
        &:hover {
          background-color: color.adjust(#d64045, $lightness: -10%);
        }
      }
    }
  }
}

.page-footer {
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
@media (max-width: 768px) {
  .fields-main {
    .page-title-section {
      flex-direction: column;
      align-items: flex-start;
      
      .page-title {
        margin-bottom: 1rem;
      }
      
      .view-actions {
        width: 100%;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.8rem;
        
        .view-toggle {
          margin-right: 0;
          width: 100%;
          
          .btn {
            flex: 1;
            text-align: center;
            justify-content: center;
          }
        }
      }
    }
    
    .fields-grid {
      grid-template-columns: 1fr;
    }
  }
}

@media (max-width: 576px) {
  .page-title-section {
    .page-title {
      font-size: 1.25rem;
    }
  }
  
  .modal-container {
    padding: 1.5rem;
  }
}
</style> 