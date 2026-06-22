<template>
  <nav class="navbar">
    <div class="container">
      <div class="navbar-content">
        <div class="navbar-brand">
          <router-link to="/dashboard" class="brand-link">
            <img src="@/assets/images/wheat-logo.svg" alt="小麦种植" class="brand-logo" />
            <h1 class="brand-title">小麦种植</h1>
          </router-link>
        </div>
        
        <div class="navbar-links">
          <router-link to="/dashboard" class="nav-link" active-class="active">
            <span class="nav-icon"><i class="mdi mdi-chart-bar"></i></span>
            <span class="nav-text">仪表盘</span>
          </router-link>
          <router-link to="/fields" class="nav-link" active-class="active">
            <span class="nav-icon"><i class="mdi mdi-barley"></i></span>
            <span class="nav-text">地块管理</span>
          </router-link>
          <router-link to="/sensors" class="nav-link" active-class="active">
            <span class="nav-icon"><i class="mdi mdi-access-point"></i></span>
            <span class="nav-text">设备管理</span>
          </router-link>
          <router-link to="/soil-moisture" class="nav-link" active-class="active">
            <span class="nav-icon"><i class="mdi mdi-water"></i></span>
            <span class="nav-text">墒情预测</span>
          </router-link>
          <router-link to="/pest-detection" class="nav-link" active-class="active">
            <span class="nav-icon"><i class="mdi mdi-bug"></i></span>
            <span class="nav-text">虫害检测</span>
          </router-link>
          <router-link to="/ai-qa" class="nav-link" active-class="active">
            <span class="nav-icon"><i class="mdi mdi-robot"></i></span>
            <span class="nav-text">智能问答</span>
          </router-link>  
        </div>
        
        <div class="navbar-user">
          <div class="user-info" @click="toggleUserDropdown">
            <div class="user-avatar">{{ userInitials }}</div>
            <span class="user-name">{{ username }}</span>
            <i class="dropdown-icon"></i>
          </div>
          
          <div v-if="showUserDropdown" class="user-dropdown">
            <ul>
              <li><router-link to="/profile">个人中心</router-link></li>
              <li><a href="#" @click.prevent="logout">退出登录</a></li>
            </ul>
          </div>
        </div>
        
        <button class="mobile-toggle" @click="toggleMobileMenu">
          <span class="toggle-icon"></span>
        </button>
      </div>
    </div>
    
    <div v-if="showMobileMenu" class="mobile-menu">
      <router-link to="/dashboard" class="mobile-link" @click="showMobileMenu = false">
        <span class="nav-icon"><i class="mdi mdi-chart-bar"></i></span>
        <span class="nav-text">仪表盘</span>
      </router-link>
      <router-link to="/fields" class="mobile-link" @click="showMobileMenu = false">
        <span class="nav-icon"><i class="mdi mdi-barley"></i></span>
        <span class="nav-text">地块管理</span>
      </router-link>
      <router-link to="/sensors" class="mobile-link" @click="showMobileMenu = false">
        <span class="nav-icon"><i class="mdi mdi-power-plug"></i></span>
        <span class="nav-text">传感器</span>
      </router-link>
      <router-link to="/soil-moisture" class="mobile-link" @click="showMobileMenu = false">
        <span class="nav-icon"><i class="mdi mdi-water"></i></span>
        <span class="nav-text">墒情预测</span>
      </router-link>
      <router-link to="/pest-detection" class="mobile-link" @click="showMobileMenu = false">
        <span class="nav-icon"><i class="mdi mdi-bug"></i></span>
        <span class="nav-text">虫害检测</span>
      </router-link>
      <router-link to="/ai-qa" class="mobile-link" @click="showMobileMenu = false">
        <span class="nav-icon"><i class="mdi mdi-robot"></i></span>
        <span class="nav-text">智能问答</span>
      </router-link>
      <router-link to="/profile" class="mobile-link" @click="showMobileMenu = false">
        <span class="nav-icon">👤</span>
        <span class="nav-text">个人中心</span>
      </router-link>
      <a href="#" class="mobile-link" @click.prevent="logout">
        <span class="nav-icon">🚪</span>
        <span class="nav-text">退出登录</span>
      </a>
    </div>
  </nav>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const showUserDropdown = ref(false);
const showMobileMenu = ref(false);
const username = ref('用户');
const avatarColor = ref('#42b983');

const userInitials = computed(() => {
  if (!username.value) return '';
  return username.value.charAt(0).toUpperCase();
});

// 切换用户下拉菜单
const toggleUserDropdown = () => {
  showUserDropdown.value = !showUserDropdown.value;
};

// 切换移动端菜单
const toggleMobileMenu = () => {
  showMobileMenu.value = !showMobileMenu.value;
};

// 退出登录
const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  router.push('/');
};

// 从localStorage获取用户信息
const loadUserData = () => {
  const storedUser = localStorage.getItem('user');
  if (storedUser) {
    try {
      const userData = JSON.parse(storedUser);
      username.value = userData.username || '用户';
      avatarColor.value = userData.avatarColor || '#42b983';
    } catch (error) {
      console.error('解析用户数据失败:', error);
    }
  }
};

// 点击页面其他区域关闭下拉菜单
const handleClickOutside = (event) => {
  const userMenu = document.querySelector('.navbar-user');
  if (userMenu && !userMenu.contains(event.target)) {
    showUserDropdown.value = false;
  }
  
  const mobileToggle = document.querySelector('.mobile-toggle');
  const mobileMenu = document.querySelector('.mobile-menu');
  if (mobileToggle && !mobileToggle.contains(event.target) && 
      mobileMenu && !mobileMenu.contains(event.target)) {
    showMobileMenu.value = false;
  }
};

// 监听 storage 事件，以便在其他页面更改了用户信息时更新
const handleStorageChange = (event) => {
  if (event.key === 'user') {
    loadUserData();
  }
};

// 监听头像颜色变化事件
const handleAvatarColorChange = (event) => {
  avatarColor.value = event.detail.color;
};

onMounted(() => {
  // 加载用户信息
  loadUserData();
  
  // 添加点击事件监听器
  document.addEventListener('click', handleClickOutside);
  
  // 添加 storage 事件监听器
  window.addEventListener('storage', handleStorageChange);
  
  // 添加自定义事件监听器
  window.addEventListener('avatarColorChanged', handleAvatarColorChange);
});

onBeforeUnmount(() => {
  // 移除事件监听器
  document.removeEventListener('click', handleClickOutside);
  window.removeEventListener('storage', handleStorageChange);
  window.removeEventListener('avatarColorChanged', handleAvatarColorChange);
});
</script>

<style lang="scss" scoped>
.navbar {
  background-color: var(--color-white);
  box-shadow: var(--shadow-sm);
  position: sticky;
  top: 0;
  z-index: 100;
  
  .navbar-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.75rem 0;
  }
  
  .navbar-brand {
    .brand-link {
      display: flex;
      align-items: center;
      text-decoration: none;
      
      .brand-logo {
        width: 40px;
        height: 40px;
        margin-right: 0.75rem;
      }
      
      .brand-title {
        font-size: 1.5rem;
        font-weight: 700;
        color: var(--color-primary-dark);
        margin: 0;
      }
    }
  }
  
  .navbar-links {
    display: flex;
    align-items: center;
    
    .nav-link {
      display: flex;
      align-items: center;
      padding: 0.5rem 1rem;
      margin: 0 0.25rem;
      color: var(--color-text);
      text-decoration: none;
      border-radius: var(--radius-md);
      transition: all var(--transition-fast);
      
      .nav-icon {
        margin-right: 0.5rem;
        font-size: 1.2rem;
      }
      
      &:hover {
        background-color: rgba(0, 0, 0, 0.05);
        color: var(--color-primary-dark);
      }
      
      &.active {
        background-color: var(--color-primary-light);
        color: var(--color-primary-dark);
        font-weight: 500;
      }
    }
    
    @media (max-width: 768px) {
      display: none;
    }
  }
  
  .navbar-user {
    position: relative;
    
    .user-info {
      display: flex;
      align-items: center;
      cursor: pointer;
      padding: 0.5rem;
      border-radius: var(--radius-md);
      transition: background-color var(--transition-fast);
      
      &:hover {
        background-color: rgba(0, 0, 0, 0.05);
      }
      
      .user-avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background-color: v-bind(avatarColor);
        color: var(--color-white);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        margin-right: 0.75rem;
      }
      
      .user-name {
        margin-right: 0.5rem;
        font-weight: 500;
        
        @media (max-width: 576px) {
          display: none;
        }
      }
      
      .dropdown-icon {
        border: solid var(--color-text-light);
        border-width: 0 2px 2px 0;
        display: inline-block;
        padding: 3px;
        transform: rotate(45deg);
        transition: transform var(--transition-fast);
      }
    }
    
    .user-dropdown {
      position: absolute;
      top: 100%;
      right: 0;
      width: 180px;
      background-color: var(--color-white);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-md);
      margin-top: 0.5rem;
      overflow: hidden;
      z-index: 20;
      
      ul {
        list-style: none;
        padding: 0;
        margin: 0;
        
        li {
          a {
            display: block;
            padding: 0.75rem 1rem;
            color: var(--color-text);
            text-decoration: none;
            transition: background-color var(--transition-fast);
            
            &:hover {
              background-color: rgba(0, 0, 0, 0.05);
              color: var(--color-primary-dark);
            }
          }
        }
      }
    }
  }
  
  .mobile-toggle {
    display: none;
    background: none;
    border: none;
    cursor: pointer;
    width: 40px;
    height: 40px;
    padding: 8px;
    border-radius: var(--radius-md);
    
    .toggle-icon {
      display: block;
      position: relative;
      width: 100%;
      height: 2px;
      background-color: var(--color-text);
      transition: all var(--transition-fast);
      
      &::before, &::after {
        content: '';
        position: absolute;
        width: 100%;
        height: 2px;
        background-color: var(--color-text);
        transition: all var(--transition-fast);
      }
      
      &::before {
        top: -8px;
      }
      
      &::after {
        bottom: -8px;
      }
    }
    
    @media (max-width: 768px) {
      display: block;
    }
  }
  
  .mobile-menu {
    display: none;
    flex-direction: column;
    background-color: var(--color-white);
    border-top: 1px solid #eee;
    padding: 0.5rem 0;
    
    .mobile-link {
      display: flex;
      align-items: center;
      padding: 0.75rem 1rem;
      color: var(--color-text);
      text-decoration: none;
      transition: background-color var(--transition-fast);
      
      .nav-icon {
        margin-right: 0.75rem;
        font-size: 1.2rem;
      }
      
      &:hover {
        background-color: rgba(0, 0, 0, 0.05);
        color: var(--color-primary-dark);
      }
      
      &.router-link-active {
        background-color: var(--color-primary-light);
        color: var(--color-primary-dark);
        font-weight: 500;
      }
    }
    
    @media (max-width: 768px) {
      display: flex;
    }
  }
}

// 当移动菜单打开时的样式
.mobile-toggle.active {
  .toggle-icon {
    background-color: transparent;
    
    &::before {
      transform: rotate(45deg);
      top: 0;
    }
    
    &::after {
      transform: rotate(-45deg);
      bottom: 0;
    }
  }
}
</style>