<template>
  <van-popup
    v-model:show="showInstallPrompt"
    position="bottom"
    :style="{ height: 'auto' }"
    :lock-scroll="false"
    @click-overlay="handleDismiss"
  >
    <div class="install-prompt">
      <div class="install-header">
        <div class="install-icon">
          <img src="/icons/icon-96x96.png" alt="App Icon" />
        </div>
        <div class="install-info">
          <h3 class="install-title">安装待办事项应用</h3>
          <p class="install-subtitle">添加到主屏幕，享受原生应用体验</p>
        </div>
        <button class="install-close" @click="handleDismiss">
          <van-icon name="cross" />
        </button>
      </div>
      
      <div class="install-features">
        <div class="feature-item">
          <van-icon name="lightning" color="#2196F3" />
          <span>快速启动</span>
        </div>
        <div class="feature-item">
          <van-icon name="phone" color="#4CAF50" />
          <span>离线使用</span>
        </div>
        <div class="feature-item">
          <van-icon name="bell" color="#FF9800" />
          <span>推送提醒</span>
        </div>
        <div class="feature-item">
          <van-icon name="desktop-o" color="#9C27B0" />
          <span>无广告</span>
        </div>
      </div>
      
      <div class="install-actions">
        <van-button
          type="primary"
          size="large"
          block
          @click="handleInstall"
          :loading="installing"
        >
          {{ installing ? '安装中...' : '立即安装' }}
        </van-button>
        <van-button
          size="large"
          block
          @click="handleLater"
          class="later-button"
        >
          稍后提醒
        </van-button>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

import { ref, onMounted, onUnmounted } from 'vue'
import { useLocalStorage } from '@/utils/localStorage'

const showInstallPrompt = ref(false)
const installing = ref(false)
const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null)

const INSTALL_PROMPT_KEY = 'pwa-install-prompt'
const INSTALL_DISMISSED_KEY = 'pwa-install-dismissed'

// 检查是否应该显示安装提示
const shouldShowPrompt = () => {
  // 已经安装了
  if (window.matchMedia('(display-mode: standalone)').matches) {
    return false
  }

  // 用户已经永久拒绝
  const dismissed = useLocalStorage().getItem(INSTALL_DISMISSED_KEY)
  if (dismissed === 'permanent') {
    return false
  }

  // 最近已经提示过（24小时内）
  const lastPrompt = useLocalStorage().getItem(INSTALL_PROMPT_KEY)
  if (lastPrompt) {
    const lastPromptTime = new Date(lastPrompt).getTime()
    const now = Date.now()
    const hoursDiff = (now - lastPromptTime) / (1000 * 60 * 60)
    if (hoursDiff < 24) {
      return false
    }
  }

  return true
}

// 处理beforeinstallprompt事件
const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
  // 阻止默认的安装提示
  e.preventDefault()
  
  // 保存事件以便后续使用
  deferredPrompt.value = e
  
  // 延迟2秒显示自定义提示（让用户先熟悉应用）
  setTimeout(() => {
    if (shouldShowPrompt()) {
      showInstallPrompt.value = true
    }
  }, 2000)
}

// 处理安装操作
const handleInstall = async () => {
  if (!deferredPrompt.value) {
    // 如果没有安装提示事件，显示手动安装指导
    showManualInstallGuide()
    return
  }

  installing.value = true

  try {
    // 显示安装提示
    await deferredPrompt.value.prompt()
    
    // 等待用户选择
    const choiceResult = await deferredPrompt.value.userChoice
    
    if (choiceResult.outcome === 'accepted') {
      console.log('用户接受了安装提示')
      // 记录安装成功
      useLocalStorage().setItem(INSTALL_PROMPT_KEY, new Date().toISOString())
    } else {
      console.log('用户拒绝了安装提示')
    }
    
    // 清除延迟的提示事件
    deferredPrompt.value = null
    showInstallPrompt.value = false
    
  } catch (error) {
    console.error('安装过程中出现错误:', error)
  } finally {
    installing.value = false
  }
}

// 显示手动安装指导
const showManualInstallGuide = () => {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  const isAndroid = /Android/.test(navigator.userAgent)
  
  let message = '要安装此应用，请使用浏览器的"添加到主屏幕"功能。'
  
  if (isIOS) {
    message = '要安装此应用，请点击Safari底部的分享按钮，然后选择"添加到主屏幕"。'
  } else if (isAndroid) {
    message = '要安装此应用，请点击Chrome菜单（三个点），然后选择"安装应用"或"添加到主屏幕"。'
  }
  
  alert(message)
  showInstallPrompt.value = false
}

// 稍后提醒
const handleLater = () => {
  useLocalStorage().setItem(INSTALL_PROMPT_KEY, new Date().toISOString())
  showInstallPrompt.value = false
}

// 永久拒绝
const handleDismiss = () => {
  useLocalStorage().setItem(INSTALL_DISMISSED_KEY, 'permanent')
  showInstallPrompt.value = false
}

// 检查是否已安装
const checkIfInstalled = () => {
  if (window.matchMedia('(display-mode: standalone)').matches) {
    console.log('应用已作为PWA安装')
    return true
  }
  return false
}

onMounted(() => {
  // 如果已经安装，不显示提示
  if (checkIfInstalled()) {
    return
  }

  // 监听安装提示事件
  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  
  // 监听应用安装成功事件
  window.addEventListener('appinstalled', () => {
    console.log('PWA安装成功')
    showInstallPrompt.value = false
    deferredPrompt.value = null
  })
})

onUnmounted(() => {
  window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
})
</script>

<style scoped>
.install-prompt {
  padding: 24px;
  background: white;
  border-radius: 16px 16px 0 0;
}

.install-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  position: relative;
}

.install-icon {
  width: 48px;
  height: 48px;
  margin-right: 12px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.install-icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.install-info {
  flex: 1;
}

.install-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0 0 4px 0;
}

.install-subtitle {
  font-size: 14px;
  color: #666;
  margin: 0;
}

.install-close {
  position: absolute;
  right: 0;
  top: 0;
  background: none;
  border: none;
  padding: 8px;
  cursor: pointer;
  color: #999;
}

.install-features {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 24px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #666;
}

.install-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.later-button {
  color: #999 !important;
  border-color: #e0e0e0 !important;
}

.later-button:hover {
  color: #666 !important;
  border-color: #ccc !important;
}
</style>