<template>
  <van-popup
    v-model:show="showUpdatePrompt"
    position="top"
    :style="{ 
      height: 'auto',
      marginTop: '20px',
      borderRadius: '12px',
      overflow: 'hidden'
    }"
    :lock-scroll="false"
    :close-on-click-overlay="false"
    round
  >
    <div class="update-prompt">
      <div class="update-header">
        <div class="update-icon">
          <van-icon name="upgrade" color="#2196F3" size="24" />
        </div>
        <div class="update-info">
          <h3 class="update-title">发现新版本</h3>
          <p class="update-subtitle">{{ updateMessage }}</p>
        </div>
      </div>
      
      <div class="update-actions">
        <van-button
          type="primary"
          size="small"
          @click="handleUpdate"
          :loading="updating"
        >
          {{ updating ? '更新中...' : '立即更新' }}
        </van-button>
        <van-button
          size="small"
          @click="handleDismiss"
          class="dismiss-button"
        >
          稍后
        </van-button>
      </div>
    </div>
  </van-popup>

  <!-- 更新进度提示 -->
  <van-popup
    v-model:show="showUpdateProgress"
    position="center"
    :style="{ padding: '20px', borderRadius: '12px' }"
    :lock-scroll="true"
    :close-on-click-overlay="false"
    round
  >
    <div class="update-progress">
      <van-loading size="32" color="#2196F3" />
      <p class="progress-text">正在更新应用...</p>
      <p class="progress-subtitle">请稍等片刻</p>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { pwaService } from '@/utils/pwa'
import { notificationService } from '@/utils/notification'

const showUpdatePrompt = ref(false)
const showUpdateProgress = ref(false)
const updating = ref(false)
const updateMessage = ref('新版本包含性能优化和错误修复')

let updateAvailableHandler: ((event: Event) => void) | null = null
let updateReadyHandler: ((event: Event) => void) | null = null

// 处理更新可用事件
const handleUpdateAvailable = (event: Event) => {
  console.log('检测到应用更新')
  
  // 可以根据更新信息自定义消息
  updateMessage.value = '新版本包含功能改进和性能优化'
  showUpdatePrompt.value = true

  // 如果用户允许通知，也发送通知
  if (notificationService.getPermission() === 'granted') {
    notificationService.showInfo(
      '应用更新可用',
      '点击更新获取最新功能和性能改进'
    )
  }
}

// 处理更新就绪事件
const handleUpdateReady = (event: Event) => {
  console.log('应用更新已准备就绪')
  showUpdateProgress.value = false
  updating.value = false
  
  // 应用将在此处自动重新加载
}

// 执行更新
const handleUpdate = async () => {
  updating.value = true
  showUpdatePrompt.value = false
  showUpdateProgress.value = true

  try {
    await pwaService.update()
  } catch (error) {
    console.error('更新失败:', error)
    showUpdateProgress.value = false
    updating.value = false
    
    // 显示错误提示
    alert('更新失败，请稍后重试')
  }
}

// 稍后更新
const handleDismiss = () => {
  showUpdatePrompt.value = false
  
  // 设置定时器，30分钟后再次提醒
  setTimeout(() => {
    if (!updating.value) {
      showUpdatePrompt.value = true
    }
  }, 30 * 60 * 1000) // 30分钟
}

// 检查更新
const checkForUpdates = async () => {
  try {
    await pwaService.checkForUpdate()
  } catch (error) {
    console.error('检查更新失败:', error)
  }
}

onMounted(() => {
  // 设置事件监听器
  updateAvailableHandler = handleUpdateAvailable
  updateReadyHandler = handleUpdateReady
  
  pwaService.onUpdateAvailable(updateAvailableHandler)
  pwaService.onUpdateReady(updateReadyHandler)

  // 每30分钟检查一次更新
  const updateCheckInterval = setInterval(checkForUpdates, 30 * 60 * 1000)
  
  // 组件卸载时清理
  onUnmounted(() => {
    clearInterval(updateCheckInterval)
  })
})

// 暴露方法供外部调用
defineExpose({
  checkForUpdates,
  showUpdatePrompt: () => {
    showUpdatePrompt.value = true
  }
})
</script>

<style scoped>
.update-prompt {
  padding: 16px 20px;
  background: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 60px;
}

.update-header {
  display: flex;
  align-items: center;
  flex: 1;
  margin-right: 16px;
}

.update-icon {
  margin-right: 12px;
}

.update-info {
  flex: 1;
}

.update-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0 0 2px 0;
}

.update-subtitle {
  font-size: 12px;
  color: #666;
  margin: 0;
}

.update-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.dismiss-button {
  color: #999 !important;
  border-color: #e0e0e0 !important;
  background: transparent !important;
}

.update-progress {
  text-align: center;
  padding: 20px;
  min-width: 200px;
}

.progress-text {
  margin-top: 16px;
  font-size: 16px;
  font-weight: 500;
  color: #333;
}

.progress-subtitle {
  margin-top: 4px;
  font-size: 14px;
  color: #666;
}

/* 响应式设计 */
@media (max-width: 480px) {
  .update-prompt {
    flex-direction: column;
    align-items: stretch;
    padding: 16px;
  }
  
  .update-header {
    margin-right: 0;
    margin-bottom: 12px;
  }
  
  .update-actions {
    justify-content: stretch;
  }
  
  .update-actions .van-button {
    flex: 1;
  }
}
</style>