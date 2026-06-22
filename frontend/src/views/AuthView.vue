<template>
  <div class="auth-container">
    <div class="auth-background">
      <!-- 移除wheat-field div -->
    </div>
    
    <div class="auth-card">
      <div class="auth-header">
        <h2 class="auth-logo-text">小麦种植管理</h2>
        <h1 class="auth-title">{{ isLogin ? '欢迎回来' : '加入我们' }}</h1>
        <p class="auth-subtitle">{{ isLogin ? '登录您的小麦种植账户' : '创建您的小麦种植账户' }}</p>
      </div>
      
      <div class="auth-tabs">
        <button 
          :class="['auth-tab', { active: isLogin }]" 
          @click="isLogin = true"
        >
          登录
        </button>
        <button 
          :class="['auth-tab', { active: !isLogin }]" 
          @click="isLogin = false"
        >
          注册
        </button>
      </div>
      
      <form @submit.prevent="handleSubmit" class="auth-form">
        <div v-if="!isLogin" class="form-group">
          <label for="username">用户名</label>
          <input 
            id="username" 
            v-model="form.username" 
            type="text" 
            placeholder="请输入您的用户名"
            required
          />
          <p v-if="errors.username" class="error-message">{{ errors.username }}</p>
        </div>
        
        <div class="form-group">
          <label for="email">电子邮箱</label>
          <input 
            id="email" 
            v-model="form.email" 
            type="email" 
            placeholder="请输入您的电子邮箱"
            required
          />
          <p v-if="errors.email" class="error-message">{{ errors.email }}</p>
        </div>
        
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            id="password" 
            v-model="form.password" 
            type="password" 
            placeholder="请输入您的密码"
            required
          />
          <p v-if="errors.password" class="error-message">{{ errors.password }}</p>
        </div>
        
        <div v-if="!isLogin" class="form-group">
          <label for="confirmPassword">确认密码</label>
          <input 
            id="confirmPassword" 
            v-model="form.confirmPassword" 
            type="password" 
            placeholder="请再次输入您的密码"
            required
          />
          <p v-if="errors.confirmPassword" class="error-message">{{ errors.confirmPassword }}</p>
        </div>
        
        <button type="submit" class="auth-button" :disabled="isLoading">
          <span v-if="isLoading" class="loading-spinner"></span>
          <span v-else>{{ isLogin ? '登录' : '注册' }}</span>
        </button>
        
        <p v-if="errorMessage" class="auth-error">{{ errorMessage }}</p>
      </form>
      
      <div class="auth-footer">
        <p>
          {{ isLogin ? '还没有账户？' : '已有账户？' }}
          <a href="#" @click.prevent="isLogin = !isLogin">
            {{ isLogin ? '立即注册' : '立即登录' }}
          </a>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { useRouter } from 'vue-router';
import gsap from 'gsap';
import { onMounted } from 'vue';

const router = useRouter();
const isLogin = ref(true);
const isLoading = ref(false);
const errorMessage = ref('');

const form = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
});

const errors = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
});

// 表单验证
const validateForm = () => {
  let isValid = true;
  
  // 重置错误
  Object.keys(errors).forEach(key => {
    errors[key] = '';
  });
  
  // 验证邮箱
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(form.email)) {
    errors.email = '请输入有效的电子邮箱地址';
    isValid = false;
  }
  
  // 验证密码
  if (form.password.length < 6) {
    errors.password = '密码长度至少为6个字符';
    isValid = false;
  }
  
  // 如果是注册，验证用户名和确认密码
  if (!isLogin.value) {
    if (form.username.length < 3) {
      errors.username = '用户名长度至少为3个字符';
      isValid = false;
    }
    
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = '两次输入的密码不一致';
      isValid = false;
    }
  }
  
  return isValid;
};

// 提交表单
const handleSubmit = async () => {
  if (!validateForm()) return;
  
  isLoading.value = true;
  errorMessage.value = '';
  
  try {
    const endpoint = isLogin.value ? '/api/auth/login' : '/api/auth/register';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: form.username,
        email: form.email,
        password: form.password
      })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || '操作失败，请稍后再试');
    }
    
    // 保存token到本地存储
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    
    // 跳转到仪表盘
    router.push('/dashboard');
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    isLoading.value = false;
  }
};

// 页面加载时的动画
onMounted(() => {
  // 卡片动画
  gsap.from('.auth-card', {
    y: 50,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out'
  });
  
  // 标题动画
  gsap.from('.auth-title', {
    y: -20,
    opacity: 0,
    duration: 0.6,
    delay: 0.3,
    ease: 'back.out(1.7)'
  });
  
  // 表单元素动画
  gsap.from('.form-group', {
    y: 20,
    opacity: 0,
    duration: 0.5,
    stagger: 0.1,
    delay: 0.5,
    ease: 'power2.out'
  });
});
</script>

<style lang="scss" scoped>
.auth-container {
  min-height: 100vh;
  display: flex;
  background-color: #f5f7fa;  /* 使用纯色背景替代图片 */
  background-image: linear-gradient(135deg, #f0f4f7 0%, #e8f1f6 100%); /* 添加渐变效果 */
  
  /* 移除原有图片背景
  background-image: url('../assets/images/wheat-field.jpg');
  background-size: cover;
  background-position: center;
  */
  
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.auth-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      135deg,
      rgba(230, 195, 92, 0.7) 0%,
      rgba(74, 124, 89, 0.7) 100%
    );
  }
}

.auth-card {
  width: 100%;
  max-width: 480px;
  background-color: var(--color-white);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  position: relative;
  z-index: 1;
}

.auth-header {
  padding: 2rem 2rem 1rem;
  text-align: center;
  
  .auth-logo-text {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--color-primary);
    margin-bottom: 1rem;
  }
  
  .auth-title {
    font-size: 1.8rem;
    font-weight: 700;
    color: var(--color-primary-dark);
    margin-bottom: 0.5rem;
  }
  
  .auth-subtitle {
    color: var(--color-text-light);
    font-size: 1rem;
  }
}

.auth-tabs {
  display: flex;
  border-bottom: 1px solid #eee;
  margin-bottom: 1.5rem;
  
  .auth-tab {
    flex: 1;
    padding: 1rem;
    text-align: center;
    background: transparent;
    border: none;
    font-weight: 500;
    color: var(--color-text-light);
    cursor: pointer;
    transition: all var(--transition-fast);
    position: relative;
    
    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 3px;
      background-color: var(--color-primary);
      transform: scaleX(0);
      transition: transform var(--transition-fast);
    }
    
    &.active {
      color: var(--color-primary-dark);
      font-weight: 600;
      
      &::after {
        transform: scaleX(1);
      }
    }
    
    &:hover:not(.active) {
      color: var(--color-primary);
    }
  }
}

.auth-form {
  padding: 0 2rem 1.5rem;
  
  .form-group {
    margin-bottom: 1.25rem;
    
    label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: 500;
      font-size: 0.9rem;
    }
    
    .error-message {
      color: var(--color-error);
      font-size: 0.8rem;
      margin-top: 0.25rem;
    }
  }
}

.auth-button {
  width: 100%;
  padding: 0.875rem;
  background-color: var(--color-primary);
  color: var(--color-text);
  font-weight: 600;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
  display: flex;
  justify-content: center;
  align-items: center;
  
  &:hover {
    background-color: var(--color-primary-dark);
  }
  
  &:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }
  
  .loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid rgba(0, 0, 0, 0.1);
    border-top-color: var(--color-text);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
}

.auth-error {
  margin-top: 1rem;
  color: var(--color-error);
  text-align: center;
  font-size: 0.9rem;
}

.auth-footer {
  padding: 1.5rem 2rem;
  text-align: center;
  border-top: 1px solid #eee;
  
  p {
    font-size: 0.9rem;
    color: var(--color-text-light);
    
    a {
      color: var(--color-primary-dark);
      font-weight: 500;
      
      &:hover {
        text-decoration: underline;
      }
    }
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

// 响应式设计
@media (max-width: 576px) {
  .auth-card {
    max-width: 100%;
  }
  
  .auth-header {
    padding: 1.5rem 1.5rem 1rem;
    
    .auth-logo-text {
      font-size: 1.5rem;
    }
  }
  
  .auth-form {
    padding: 0 1.5rem 1rem;
  }
  
  .auth-footer {
    padding: 1rem 1.5rem;
  }
}
</style> 