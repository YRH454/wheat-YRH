import { createApp } from 'vue';
import { setupMapSecurity } from './config/amap';
import App from './App.vue';
import router from './router';
import './styles/main.scss';
import '@mdi/font/css/materialdesignicons.min.css';

// 设置高德地图安全配置
setupMapSecurity();

const app = createApp(App);
app.use(router);
app.mount('#app'); 