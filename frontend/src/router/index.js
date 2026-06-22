import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'Auth',
    component: () => import('../views/AuthView.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/fields',
    name: 'Fields',
    component: () => import('../views/FieldsView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/fields/map',
    name: 'FieldMap',
    component: () => import('../views/FieldMapView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/fields/new',
    name: 'NewField',
    component: () => import('../views/FieldFormView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/fields/:id',
    name: 'FieldDetail',
    component: () => import('../views/FieldDetailView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/fields/:id/edit',
    name: 'EditField',
    component: () => import('../views/FieldFormView.vue'),
    meta: { requiresAuth: true, isEdit: true }
  },
  {
    path: '/profile',
    name: 'UserProfile',
    component: () => import('../views/UserProfileView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/sensors',
    name: 'Sensors',
    component: () => import('../views/SensorsView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/sensors/add',
    name: 'AddSensor',
    component: () => import('../views/SensorFormView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/sensors/:id',
    name: 'SensorDetail',
    component: () => import('../views/SensorDetailView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/sensors/:id/edit',
    name: 'EditSensor',
    component: () => import('../views/SensorFormView.vue'),
    meta: { requiresAuth: true, isEdit: true }
  },
  {
    path: '/ai-qa',
    name: 'ai-qa',
    component: () => import('../views/QAView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/soil-moisture',
    name: 'SoilMoisture',
    component: () => import('../views/SoilMoistureView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/pest-detection',
    name: 'PestDetection',
    component: () => import('../views/PestDetectionView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/pest-detection/:id',
    name: 'PestDetectionDetail',
    component: () => import('../views/PestDetectionDetailView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// 路由守卫，检查用户是否已登录
router.beforeEach((to, from, next) => {
  const isAuthenticated = localStorage.getItem('token');
  
  if (to.meta.requiresAuth && !isAuthenticated) {
    next({ name: 'Auth' });
  } else {
    next();
  }
});

export default router;