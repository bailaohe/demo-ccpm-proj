import './assets/main.css'

// Vant UI imports
import 'vant/lib/index.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

// 移动端适配
import { setRootPixel } from './utils/rem'

// 主题管理
import { themeManager } from './utils/theme'

// 创建应用实例
const app = createApp(App)

// 创建pinia实例
const pinia = createPinia()

app.use(pinia)
app.use(router)

// 初始化应用设置
import { useAuthStore } from './stores/auth'
import { useAppStore } from './stores/app'

// 设置根字体大小用于rem适配
setRootPixel()

// 初始化主题管理器
// 主题管理器在构造函数中会自动加载保存的主题

// 应用挂载后初始化
app.mount('#app')

// 初始化应用状态
const authStore = useAuthStore()
const appStore = useAppStore()

// 初始化用户认证状态
authStore.initUser()

// 初始化应用设置
appStore.initApp()
