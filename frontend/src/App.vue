<template>
  <div id="app">
    <RouterView />
    
    <!-- 全局Toast -->
    <van-toast />
    
    <!-- 全局Dialog -->
    <van-dialog />
    
    <!-- PWA相关组件 -->
    <PWAInstallPrompt />
    <PWAUpdatePrompt />
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router'
import { onMounted } from 'vue'
import PWAInstallPrompt from '@/components/PWAInstallPrompt.vue'
import PWAUpdatePrompt from '@/components/PWAUpdatePrompt.vue'
import { pwaService } from '@/utils/pwa'
import { notificationService } from '@/utils/notification'

onMounted(() => {
  // 注册Service Worker
  pwaService.register()
  
  // 请求通知权限（延迟请求，避免打扰用户）
  setTimeout(async () => {
    const granted = await notificationService.requestPermission()
    if (granted) {
      console.log('通知权限已授予')
    }
  }, 5000) // 5秒后请求通知权限
})
</script>

<style>
/* 全局样式重置 */
* {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: var(--theme-text-primary, #323233);
  background-color: var(--theme-background, #f7f8fa);
  transition: color 0.3s ease, background-color 0.3s ease;
}

#app {
  min-height: 100vh;
  background-color: var(--theme-background, #f7f8fa);
  transition: background-color 0.3s ease;
}

/* Vant组件样式覆盖 */
.van-nav-bar {
  background-color: var(--theme-background-light, #fff);
  box-shadow: 0 2px 4px var(--theme-shadow, rgba(0, 0, 0, 0.1));
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
}

.van-tabbar {
  background-color: var(--theme-background-light, #fff);
  box-shadow: 0 -2px 4px var(--theme-shadow, rgba(0, 0, 0, 0.1));
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
}

.van-tabs__wrap {
  background-color: var(--theme-background-light, #fff);
  transition: background-color 0.3s ease;
}

.van-card {
  background-color: var(--theme-surface, #fff);
  transition: background-color 0.3s ease;
}

/* 主题相关的全局CSS变量 */
:root {
  /* 默认浅色主题变量 */
  --theme-primary: #1989fa;
  --theme-success: #07c160;
  --theme-warning: #ff976a;
  --theme-danger: #ee0a24;
  --theme-text-primary: #323233;
  --theme-text-secondary: #646566;
  --theme-text-tertiary: #969799;
  --theme-background: #f7f8fa;
  --theme-background-light: #ffffff;
  --theme-background-dark: #f0f1f3;
  --theme-surface: #ffffff;
  --theme-border: #ebedf0;
  --theme-shadow: rgba(0, 0, 0, 0.1);
  
  /* Vant组件变量 */
  --van-primary-color: var(--theme-primary);
  --van-success-color: var(--theme-success);
  --van-warning-color: var(--theme-warning);
  --van-danger-color: var(--theme-danger);
  --van-text-color: var(--theme-text-primary);
  --van-text-color-2: var(--theme-text-secondary);
  --van-text-color-3: var(--theme-text-tertiary);
  --van-background-color: var(--theme-background);
  --van-background-color-light: var(--theme-background-light);
  --van-border-color: var(--theme-border);
}

/* 深色主题全局样式 */
.theme-dark {
  color-scheme: dark;
}

.theme-dark .van-popup,
.theme-dark .van-dialog,
.theme-dark .van-toast,
.theme-dark .van-action-sheet {
  background-color: var(--theme-surface);
  color: var(--theme-text-primary);
}

.theme-dark .van-overlay {
  background-color: rgba(0, 0, 0, 0.7);
}

/* 主题切换动画 */
.theme-transition {
  transition: all 0.3s ease;
}

/* 主题特定样式 */
.theme-blue .van-nav-bar__title {
  color: #1565c0;
}

.theme-green .van-nav-bar__title {
  color: #2e7d32;
}

.theme-purple .van-nav-bar__title {
  color: #6a1b9a;
}

/* 滚动条样式 */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: var(--theme-background-dark);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: var(--theme-border);
  border-radius: 3px;
  transition: background 0.3s ease;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--theme-text-tertiary);
}

/* 选择文本样式 */
::selection {
  background-color: var(--theme-primary);
  color: white;
}

::-moz-selection {
  background-color: var(--theme-primary);
  color: white;
}

/* 焦点样式 */
:focus-visible {
  outline: 2px solid var(--theme-primary);
  outline-offset: 2px;
}

/* 禁用状态 */
.disabled,
[disabled] {
  opacity: 0.6;
  cursor: not-allowed;
  pointer-events: none;
}

/* 加载状态 */
.loading {
  pointer-events: none;
  opacity: 0.8;
}

/* 响应式设计助手类 */
.mobile-only {
  display: block;
}

.desktop-only {
  display: none;
}

@media (min-width: 768px) {
  .mobile-only {
    display: none;
  }
  
  .desktop-only {
    display: block;
  }
}

/* 无障碍访问支持 */
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

@media (prefers-contrast: high) {
  :root {
    --theme-border: #000000;
    --theme-shadow: rgba(0, 0, 0, 0.5);
  }
  
  .theme-dark {
    --theme-border: #ffffff;
    --theme-shadow: rgba(255, 255, 255, 0.3);
  }
}

/* 打印样式 */
@media print {
  #app {
    background: white !important;
    color: black !important;
  }
  
  .van-tabbar,
  .van-nav-bar {
    display: none !important;
  }
}
</style>
