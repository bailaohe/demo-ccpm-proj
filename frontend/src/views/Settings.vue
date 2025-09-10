<template>
  <div class="settings-page">
    <AppHeader title="设置" />
    
    <div class="settings-content">
      <!-- 外观设置 -->
      <div class="settings-section">
        <div class="section-title">
          <van-icon name="palette-o" />
          <span>外观设置</span>
        </div>
        
        <div class="settings-item" @click="showThemeSelector = true">
          <div class="item-content">
            <div class="item-title">主题样式</div>
            <div class="item-desc">{{ currentTheme.displayName }}</div>
          </div>
          <div class="item-value">
            <div 
              class="theme-preview-dot"
              :style="{ backgroundColor: currentTheme.colors.primary }"
            ></div>
            <van-icon name="arrow" />
          </div>
        </div>

        <div class="settings-item">
          <div class="item-content">
            <div class="item-title">跟随系统主题</div>
            <div class="item-desc">自动切换深色/浅色模式</div>
          </div>
          <div class="item-value">
            <van-switch
              v-model="followSystemTheme"
              @change="handleSystemThemeToggle"
              size="20"
            />
          </div>
        </div>
      </div>

      <!-- 交互设置 -->
      <div class="settings-section">
        <div class="section-title">
          <van-icon name="setting-o" />
          <span>交互设置</span>
        </div>

        <div class="settings-item">
          <div class="item-content">
            <div class="item-title">触摸反馈</div>
            <div class="item-desc">操作时的震动反馈</div>
          </div>
          <div class="item-value">
            <van-switch
              v-model="hapticFeedback"
              @change="handleHapticToggle"
              size="20"
            />
          </div>
        </div>

        <div class="settings-item">
          <div class="item-content">
            <div class="item-title">动画效果</div>
            <div class="item-desc">界面切换动画</div>
          </div>
          <div class="item-value">
            <van-switch
              v-model="animations"
              @change="handleAnimationToggle"
              size="20"
            />
          </div>
        </div>
      </div>

      <!-- 字体设置 -->
      <div class="settings-section">
        <div class="section-title">
          <van-icon name="font-o" />
          <span>字体设置</span>
        </div>

        <div class="settings-item">
          <div class="item-content">
            <div class="item-title">字体大小</div>
            <div class="item-desc">调整界面文字大小</div>
          </div>
          <div class="item-value">
            <span class="font-size-label">{{ fontSizeLabels[fontSize] }}</span>
          </div>
        </div>

        <div class="font-size-slider">
          <van-slider
            v-model="fontSize"
            :min="0"
            :max="2"
            :step="1"
            @change="handleFontSizeChange"
          />
          <div class="font-size-marks">
            <span>小</span>
            <span>中</span>
            <span>大</span>
          </div>
        </div>
      </div>

      <!-- PWA设置 -->
      <div class="settings-section">
        <div class="section-title">
          <van-icon name="phone-o" />
          <span>PWA设置</span>
        </div>

        <div class="settings-item" v-if="!isPWAInstalled" @click="triggerPWAInstall">
          <div class="item-content">
            <div class="item-title">安装应用</div>
            <div class="item-desc">添加到主屏幕，享受原生体验</div>
          </div>
          <div class="item-value">
            <van-icon name="add-square" color="#2196F3" />
            <van-icon name="arrow" />
          </div>
        </div>

        <div class="settings-item" v-if="isPWAInstalled">
          <div class="item-content">
            <div class="item-title">PWA状态</div>
            <div class="item-desc">应用已安装为PWA</div>
          </div>
          <div class="item-value">
            <van-icon name="success" color="#4CAF50" />
          </div>
        </div>

        <div class="settings-item">
          <div class="item-content">
            <div class="item-title">推送通知</div>
            <div class="item-desc">接收任务提醒和重要通知</div>
          </div>
          <div class="item-value">
            <van-switch
              v-model="notificationEnabled"
              @change="handleNotificationToggle"
              size="20"
            />
          </div>
        </div>

        <div class="settings-item" @click="checkForUpdates">
          <div class="item-content">
            <div class="item-title">检查更新</div>
            <div class="item-desc">检查应用是否有新版本</div>
          </div>
          <div class="item-value">
            <van-icon name="replay" :class="{ 'rotating': isCheckingUpdate }" />
          </div>
        </div>

        <div class="settings-item" @click="showPWAInfo = true">
          <div class="item-content">
            <div class="item-title">PWA信息</div>
            <div class="item-desc">查看PWA功能详情</div>
          </div>
          <div class="item-value">
            <van-icon name="info-o" />
            <van-icon name="arrow" />
          </div>
        </div>
      </div>

      <!-- 关于 -->
      <div class="settings-section">
        <div class="section-title">
          <van-icon name="info-o" />
          <span>关于</span>
        </div>

        <div class="settings-item">
          <div class="item-content">
            <div class="item-title">版本信息</div>
            <div class="item-desc">v1.0.0</div>
          </div>
        </div>

        <div class="settings-item" @click="showAbout = true">
          <div class="item-content">
            <div class="item-title">关于应用</div>
            <div class="item-desc">了解更多信息</div>
          </div>
          <div class="item-value">
            <van-icon name="arrow" />
          </div>
        </div>
      </div>
    </div>

    <!-- 主题选择弹窗 -->
    <van-popup
      v-model:show="showThemeSelector"
      position="bottom"
      :style="{ height: '80%' }"
      round
      closeable
      close-icon-position="top-right"
    >
      <ThemeSelector />
    </van-popup>

    <!-- 关于对话框 -->
    <van-dialog
      v-model:show="showAbout"
      title="关于应用"
      :show-cancel-button="false"
      confirm-button-text="确定"
    >
      <div class="about-content">
        <div class="app-info">
          <h4>Todo H5 应用</h4>
          <p>版本：v1.0.0</p>
          <p>一个现代化的移动端待办事项管理应用</p>
        </div>
        
        <div class="features">
          <h5>主要特性：</h5>
          <ul>
            <li>响应式设计，支持多种设备</li>
            <li>多主题支持，个性化定制</li>
            <li>手势操作，流畅交互</li>
            <li>无障碍访问支持</li>
            <li>离线功能支持</li>
          </ul>
        </div>
      </div>
    </van-dialog>

    <!-- PWA信息对话框 -->
    <van-dialog
      v-model:show="showPWAInfo"
      title="PWA功能信息"
      :show-cancel-button="false"
      confirm-button-text="确定"
    >
      <div class="about-content">
        <div class="app-info">
          <h4>渐进式Web应用 (PWA)</h4>
          <p>Service Worker: {{ serviceWorkerStatus }}</p>
          <p>通知权限: {{ notificationPermission }}</p>
          <p>安装状态: {{ pwaInstallStatus }}</p>
        </div>
        
        <div class="features">
          <h5>PWA特性：</h5>
          <ul>
            <li>离线使用 - 无网络时仍可正常使用</li>
            <li>快速启动 - 资源缓存实现秒开</li>
            <li>推送通知 - 及时的任务提醒</li>
            <li>原生体验 - 类似原生应用的操作感受</li>
            <li>自动更新 - 后台静默更新到最新版本</li>
          </ul>
        </div>
      </div>
    </van-dialog>

    <!-- 底部标签栏 -->
    <AppTabbar />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { showToast } from 'vant'
import { themeManager } from '@/utils/theme'
import type { Theme } from '@/utils/theme'
import { pwaService } from '@/utils/pwa'
import { notificationService } from '@/utils/notification'
import AppHeader from '@/components/common/AppHeader.vue'
import AppTabbar from '@/components/common/AppTabbar.vue'
import ThemeSelector from '@/components/common/ThemeSelector.vue'

// 响应式数据
const currentTheme = ref<Theme>(themeManager.getCurrentTheme())
const showThemeSelector = ref(false)
const showAbout = ref(false)
const showPWAInfo = ref(false)
const followSystemTheme = ref(false)
const hapticFeedback = ref(true)
const animations = ref(true)
const fontSize = ref(1) // 0: 小, 1: 中, 2: 大

// PWA相关状态
const notificationEnabled = ref(false)
const isCheckingUpdate = ref(false)
const isPWAInstalled = ref(false)
let deferredPrompt: any = null

// PWA状态计算属性
const serviceWorkerStatus = computed(() => {
  if (!('serviceWorker' in navigator)) return '不支持'
  return 'serviceWorker' in navigator ? '支持' : '不支持'
})

const notificationPermission = computed(() => {
  const permission = notificationService.getPermission()
  switch (permission) {
    case 'granted': return '已授予'
    case 'denied': return '已拒绝'
    default: return '未请求'
  }
})

const pwaInstallStatus = computed(() => {
  return isPWAInstalled.value ? '已安装' : '未安装'
})

const fontSizeLabels = ['小', '中', '大']

// 检查设置状态
const checkSettings = () => {
  if (typeof window !== 'undefined') {
    const savedTheme = localStorage.getItem('app-theme')
    followSystemTheme.value = savedTheme === 'system'
    
    hapticFeedback.value = localStorage.getItem('haptic-feedback') !== 'false'
    animations.value = localStorage.getItem('animations') !== 'false'
    
    const savedFontSize = localStorage.getItem('font-size')
    if (savedFontSize) {
      fontSize.value = parseInt(savedFontSize, 10)
      applyFontSize(fontSize.value)
    }
  }
}

// 处理系统主题切换
const handleSystemThemeToggle = (enabled: boolean) => {
  if (enabled) {
    themeManager.setSystemTheme()
    showToast({
      type: 'success',
      message: '已启用跟随系统主题'
    })
  } else {
    // 手动模式，使用当前主题
    const current = themeManager.getCurrentTheme()
    themeManager.setTheme(current)
    showToast({
      type: 'success',
      message: '已切换到手动模式'
    })
  }
}

// 处理触摸反馈切换
const handleHapticToggle = (enabled: boolean) => {
  localStorage.setItem('haptic-feedback', enabled.toString())
  
  if (enabled && navigator.vibrate) {
    navigator.vibrate(30)
  }
  
  showToast({
    type: 'success',
    message: enabled ? '已启用触摸反馈' : '已关闭触摸反馈'
  })
}

// 处理动画切换
const handleAnimationToggle = (enabled: boolean) => {
  localStorage.setItem('animations', enabled.toString())
  
  if (enabled) {
    document.body.classList.remove('reduce-motion')
  } else {
    document.body.classList.add('reduce-motion')
  }
  
  showToast({
    type: 'success',
    message: enabled ? '已启用动画效果' : '已关闭动画效果'
  })
}

// 处理字体大小变化
const handleFontSizeChange = (value: number) => {
  fontSize.value = value
  applyFontSize(value)
  localStorage.setItem('font-size', value.toString())
  
  showToast({
    type: 'success',
    message: `字体大小已设置为${fontSizeLabels[value]}`
  })
}

// PWA相关函数
const checkPWAStatus = () => {
  // 检查是否已安装为PWA
  isPWAInstalled.value = window.matchMedia('(display-mode: standalone)').matches
  
  // 检查通知权限
  notificationEnabled.value = notificationService.getPermission() === 'granted'
}

const triggerPWAInstall = () => {
  if (deferredPrompt) {
    deferredPrompt.prompt()
    deferredPrompt.userChoice.then((choiceResult: any) => {
      if (choiceResult.outcome === 'accepted') {
        showToast({
          type: 'success',
          message: 'PWA安装成功'
        })
      }
      deferredPrompt = null
    })
  } else {
    showToast({
      type: 'fail',
      message: '当前环境不支持PWA安装'
    })
  }
}

const handleNotificationToggle = async (enabled: boolean) => {
  if (enabled) {
    const granted = await notificationService.requestPermission()
    if (granted) {
      notificationEnabled.value = true
      showToast({
        type: 'success',
        message: '通知权限已开启'
      })
      
      // 发送测试通知
      setTimeout(() => {
        notificationService.showInfo('设置完成', '您将收到重要任务提醒')
      }, 1000)
    } else {
      notificationEnabled.value = false
      showToast({
        type: 'fail',
        message: '通知权限被拒绝'
      })
    }
  } else {
    notificationEnabled.value = false
    showToast({
      type: 'success',
      message: '通知已关闭'
    })
  }
}

const checkForUpdates = async () => {
  isCheckingUpdate.value = true
  
  try {
    await pwaService.checkForUpdate()
    showToast({
      type: 'success',
      message: '已检查更新，当前为最新版本'
    })
  } catch (error) {
    showToast({
      type: 'fail',
      message: '检查更新失败'
    })
  } finally {
    setTimeout(() => {
      isCheckingUpdate.value = false
    }, 1000)
  }
}

// 应用字体大小
const applyFontSize = (size: number) => {
  const root = document.documentElement
  const sizes = ['14px', '16px', '18px']
  root.style.setProperty('--app-font-size', sizes[size])
  root.style.fontSize = sizes[size]
}

// 主题变化监听器
let themeUnsubscribe: (() => void) | null = null

onMounted(() => {
  checkSettings()
  checkPWAStatus()
  
  // 监听主题变化
  themeUnsubscribe = themeManager.addListener((theme) => {
    currentTheme.value = theme
  })
  
  // 监听PWA安装提示事件
  window.addEventListener('beforeinstallprompt', (e: any) => {
    e.preventDefault()
    deferredPrompt = e
  })
  
  // 监听PWA安装成功事件
  window.addEventListener('appinstalled', () => {
    isPWAInstalled.value = true
    showToast({
      type: 'success',
      message: 'PWA安装成功！'
    })
  })
})

onUnmounted(() => {
  if (themeUnsubscribe) {
    themeUnsubscribe()
  }
})
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  background-color: var(--theme-background, #f7f8fa);
  padding-bottom: 50px;
}

.settings-content {
  padding-top: 46px;
}

.settings-section {
  margin-bottom: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  padding: 16px 16px 8px 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--theme-text-secondary, #646566);
  gap: 8px;
}

.section-title .van-icon {
  font-size: 16px;
  color: var(--theme-primary, #1989fa);
}

.settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background-color: var(--theme-surface, #fff);
  border-bottom: 1px solid var(--theme-border, #ebedf0);
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.settings-item:hover {
  background-color: var(--theme-background-dark, #f0f1f3);
}

.settings-item:first-of-type {
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
}

.settings-item:last-of-type {
  border-bottom: none;
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
}

.item-content {
  flex: 1;
  min-width: 0;
}

.item-title {
  font-size: 16px;
  font-weight: 500;
  color: var(--theme-text-primary, #323233);
  margin-bottom: 2px;
}

.item-desc {
  font-size: 13px;
  color: var(--theme-text-secondary, #646566);
  line-height: 1.4;
}

.item-value {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--theme-text-tertiary, #969799);
}

.theme-preview-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1px solid var(--theme-border, #ebedf0);
}

.font-size-label {
  font-size: 14px;
  color: var(--theme-text-secondary, #646566);
  min-width: 20px;
  text-align: center;
}

.font-size-slider {
  padding: 16px 24px;
  background-color: var(--theme-surface, #fff);
  border-radius: 8px;
}

.font-size-marks {
  display: flex;
  justify-content: space-between;
  padding: 8px 0 0 0;
  font-size: 12px;
  color: var(--theme-text-tertiary, #969799);
}

.about-content {
  padding: 16px;
  text-align: left;
}

.app-info {
  margin-bottom: 20px;
}

.app-info h4 {
  margin: 0 0 8px 0;
  color: var(--theme-text-primary, #323233);
  font-size: 18px;
}

.app-info p {
  margin: 4px 0;
  color: var(--theme-text-secondary, #646566);
  font-size: 14px;
}

.features h5 {
  margin: 0 0 8px 0;
  color: var(--theme-text-primary, #323233);
  font-size: 14px;
}

.features ul {
  margin: 0;
  padding-left: 20px;
  color: var(--theme-text-secondary, #646566);
  font-size: 13px;
  line-height: 1.6;
}

.features li {
  margin-bottom: 4px;
}

/* 响应式设计 */
@media (max-width: 375px) {
  .settings-item {
    padding: 12px;
  }
  
  .item-title {
    font-size: 15px;
  }
  
  .item-desc {
    font-size: 12px;
  }
}

/* 减少动画模式 */
.reduce-motion * {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
}

/* PWA相关样式 */
.rotating {
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* 暗色模式适配 */
@media (prefers-color-scheme: dark) {
  .settings-item:hover {
    background-color: var(--theme-background-dark, #1a1a1a);
  }
}
</style>