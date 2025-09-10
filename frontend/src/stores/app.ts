import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * 应用全局状态管理
 */
export const useAppStore = defineStore('app', () => {
  // 状态
  const loading = ref(false)
  const networkStatus = ref(navigator.onLine)
  const theme = ref<'light' | 'dark'>('light')
  const language = ref<'zh-CN' | 'en-US'>('zh-CN')
  
  // Toast消息
  const toastMessage = ref<string | null>(null)
  const toastType = ref<'success' | 'error' | 'warning' | 'info'>('info')
  const showToast = ref(false)

  // 设置全局加载状态
  const setLoading = (isLoading: boolean) => {
    loading.value = isLoading
  }

  // 设置网络状态
  const setNetworkStatus = (isOnline: boolean) => {
    networkStatus.value = isOnline
  }

  // 切换主题
  const toggleTheme = () => {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
    localStorage.setItem('theme', theme.value)
  }

  // 设置主题
  const setTheme = (newTheme: 'light' | 'dark') => {
    theme.value = newTheme
    localStorage.setItem('theme', newTheme)
  }

  // 设置语言
  const setLanguage = (lang: 'zh-CN' | 'en-US') => {
    language.value = lang
    localStorage.setItem('language', lang)
  }

  // 显示Toast消息
  const showToastMessage = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    toastMessage.value = message
    toastType.value = type
    showToast.value = true
  }

  // 隐藏Toast消息
  const hideToastMessage = () => {
    showToast.value = false
    setTimeout(() => {
      toastMessage.value = null
    }, 300)
  }

  // 初始化应用设置
  const initApp = () => {
    // 恢复主题设置
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark'
    if (savedTheme) {
      theme.value = savedTheme
    }

    // 恢复语言设置
    const savedLanguage = localStorage.getItem('language') as 'zh-CN' | 'en-US'
    if (savedLanguage) {
      language.value = savedLanguage
    }

    // 监听网络状态变化
    window.addEventListener('online', () => setNetworkStatus(true))
    window.addEventListener('offline', () => setNetworkStatus(false))
  }

  return {
    // 状态
    loading,
    networkStatus,
    theme,
    language,
    toastMessage,
    toastType,
    showToast,
    // 方法
    setLoading,
    setNetworkStatus,
    toggleTheme,
    setTheme,
    setLanguage,
    showToastMessage,
    hideToastMessage,
    initApp
  }
})