<template>
  <div class="app-layout" :class="{ 'sidebar-collapsed': collapsed }">
    <!-- 左侧边栏 -->
    <aside class="sidebar" v-if="showSidebar">
      <div class="sidebar-header">
        <router-link to="/dashboard" class="logo-link">
          <img src="@/assets/images/wheat-logo.svg" alt="Logo" class="logo-img" />
          <span class="logo-text" v-show="!collapsed">智慧小麦平台</span>
        </router-link>
      </div>

      <nav class="sidebar-nav">
        <router-link to="/dashboard" class="nav-item" active-class="active">
          <i class="mdi mdi-view-dashboard-outline"></i>
          <span v-show="!collapsed">仪表盘</span>
        </router-link>
        <router-link to="/fields" class="nav-item" active-class="active">
          <i class="mdi mdi-map-marker-radius-outline"></i>
          <span v-show="!collapsed">地块管理</span>
        </router-link>
        <router-link to="/sensors" class="nav-item" active-class="active">
          <i class="mdi mdi-access-point-network"></i>
          <span v-show="!collapsed">设备管理</span>
        </router-link>
        <router-link to="/soil-moisture" class="nav-item" active-class="active">
          <i class="mdi mdi-water-outline"></i>
          <span v-show="!collapsed">墒情预测</span>
        </router-link>
        <router-link to="/pest-detection" class="nav-item" active-class="active">
          <i class="mdi mdi-bug-outline"></i>
          <span v-show="!collapsed">虫害检测</span>
        </router-link>
        <router-link to="/ai-qa" class="nav-item" active-class="active">
          <i class="mdi mdi-robot-outline"></i>
          <span v-show="!collapsed">智能问答</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <button class="collapse-btn" @click="collapsed = !collapsed">
          <i :class="collapsed ? 'mdi mdi-chevron-right' : 'mdi mdi-chevron-left'"></i>
        </button>
      </div>
    </aside>

    <!-- 右侧主体 -->
    <div class="main-wrapper">
      <!-- 顶部导航栏 -->
      <header class="topbar" v-if="showSidebar">
        <div class="topbar-left">
          <h2 class="page-title">{{ pageTitle }}</h2>
        </div>
        <div class="topbar-right">
          <div class="user-section" @click="toggleUserMenu">
            <div class="user-avatar">{{ userInitials }}</div>
            <span class="user-name" v-show="!collapsed">{{ username }}</span>
            <i class="mdi mdi-chevron-down" style="font-size:18px;color:#999"></i>
          </div>
          <div v-if="showUserMenu" class="user-dropdown">
            <router-link to="/profile"><i class="mdi mdi-account-outline"></i> 个人中心</router-link>
            <a href="#" @click.prevent="logout"><i class="mdi mdi-logout"></i> 退出登录</a>
          </div>
        </div>
      </header>

      <!-- 内容区域 -->
      <main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const collapsed = ref(false);
const showUserMenu = ref(false);
const username = ref('管理员');
const avatarColor = ref('#4a7c59');

const showSidebar = computed(() => route.meta.requiresAuth === true);

const pageTitle = computed(() => {
  const titles = {
    '/dashboard': '系统仪表盘',
    '/fields': '地块管理',
    '/sensors': '设备管理',
    '/soil-moisture': '土壤墒情预测',
    '/pest-detection': '病虫害智能检测',
    '/ai-qa': 'AI 智能问答',
    '/profile': '个人中心',
  };
  // 匹配动态路由
  if (route.path.startsWith('/fields/')) return '地块详情';
  if (route.path.startsWith('/sensors/')) return '设备详情';
  if (route.path.startsWith('/pest-detection/')) return '检测详情';
  return titles[route.path] || '智慧小麦种植管理平台';
});

const userInitials = computed(() => {
  return username.value ? username.value.charAt(0).toUpperCase() : 'U';
});

const toggleUserMenu = () => { showUserMenu.value = !showUserMenu.value; };

const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  router.push('/');
};

const loadUserData = () => {
  const stored = localStorage.getItem('user');
  if (stored) {
    try {
      const u = JSON.parse(stored);
      username.value = u.username || '管理员';
    } catch {}
  }
};

const handleClickOutside = (e) => {
  const section = document.querySelector('.user-section');
  if (section && !section.contains(e.target)) showUserMenu.value = false;
};

onMounted(() => {
  loadUserData();
  document.addEventListener('click', handleClickOutside);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style lang="scss">
/* ===== 全局布局 ===== */
.app-layout {
  display: flex;
  min-height: 100vh;
  background: #f0f2f5;
}

/* ===== 侧边栏 ===== */
.sidebar {
  width: 240px;
  min-width: 240px;
  background: linear-gradient(180deg, #1a3c2a 0%, #2d5a3f 100%);
  color: #fff;
  display: flex;
  flex-direction: column;
  transition: all 0.3s ease;
  position: sticky;
  top: 0;
  height: 100vh;
  z-index: 100;
  overflow: hidden;
}

.app-layout.sidebar-collapsed .sidebar {
  width: 68px;
  min-width: 68px;
}

.sidebar-header {
  padding: 20px 16px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.logo-link {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: #fff;
}

.logo-img {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
}

.logo-text {
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
  letter-spacing: 0.5px;
}

/* ===== 导航菜单 ===== */
.sidebar-nav {
  flex: 1;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 14px;
  border-radius: 8px;
  color: rgba(255,255,255,0.7);
  text-decoration: none;
  font-size: 14.5px;
  transition: all 0.2s ease;
  white-space: nowrap;

  i {
    font-size: 20px;
    flex-shrink: 0;
    width: 20px;
    text-align: center;
  }

  &:hover {
    background: rgba(255,255,255,0.1);
    color: #fff;
  }

  &.active {
    background: rgba(255,255,255,0.18);
    color: #fff;
    font-weight: 500;
  }
}

.sidebar-footer {
  padding: 12px 8px;
  border-top: 1px solid rgba(255,255,255,0.1);
}

.collapse-btn {
  width: 100%;
  background: rgba(255,255,255,0.08);
  border: none;
  color: rgba(255,255,255,0.6);
  padding: 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 18px;
  transition: all 0.2s;
  box-shadow: none;

  &:hover {
    background: rgba(255,255,255,0.15);
    color: #fff;
  }
}

/* ===== 右侧主体 ===== */
.main-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

/* ===== 顶部栏 ===== */
.topbar {
  height: 56px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
  position: sticky;
  top: 0;
  z-index: 50;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0;
}

.topbar-right {
  position: relative;
}

.user-section {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 8px;
  transition: background 0.2s;

  &:hover { background: #f5f5f5; }
}

.user-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: v-bind(avatarColor);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
}

.user-name {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.user-dropdown {
  position: absolute;
  top: 110%;
  right: 0;
  width: 160px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.12);
  overflow: hidden;
  z-index: 200;

  a {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 11px 16px;
    color: #333;
    text-decoration: none;
    font-size: 14px;
    transition: background 0.15s;

    &:hover { background: #f5f5f5; }
  }
}

/* ===== 主内容区 ===== */
.main-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}

/* ===== 过渡动画 ===== */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

/* ===== 响应式 ===== */
@media (max-width: 768px) {
  .sidebar {
    width: 68px;
    min-width: 68px;
  }
  .logo-text, .nav-item span, .user-name { display: none; }
  .topbar { padding: 0 16px; }
  .main-content { padding: 16px; }
}
</style>
