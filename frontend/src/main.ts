import './assets/main.css'

// Vant UI imports - 使用正确的路径
import 'vant/lib/index.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

// 移动端适配
import { setRootPixel } from './utils/rem'

// 主题管理
import { themeManager } from './utils/theme'

// 多端适配初始化
import { platformDetector } from './utils/platform'
import { unifiedRouter } from './utils/unified-router'
import { unifiedStorage } from './utils/unified-storage'

// 创建应用实例
const app = createApp(App)

// 创建pinia实例
const pinia = createPinia()

app.use(pinia)
app.use(router)

// 初始化多端适配
console.log('🚀 当前平台:', platformDetector.getPlatformInfo())

// 设置Vue Router实例（仅H5环境需要）
unifiedRouter.setVueRouter(router)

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

// 多端环境特定初始化
if (platformDetector.isMiniProgram()) {
  console.log('📱 小程序环境初始化完成')
  
  // 小程序特定的初始化逻辑
  // 例如：注册小程序生命周期钩子
} else if (platformDetector.isDesktop()) {
  console.log('💻 桌面环境初始化完成')
  
  // 桌面环境特定的初始化逻辑
} else {
  console.log('📱 H5环境初始化完成')
  
  // H5环境特定的初始化逻辑
}
