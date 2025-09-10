<template>
  <div class="network-status" :class="statusClass">
    <van-icon
      :name="statusIcon"
      :color="statusColor"
      size="16"
    />
    <span class="status-text">{{ statusText }}</span>
    
    <!-- 同步进度指示 -->
    <div v-if="syncStatus.syncing" class="sync-indicator">
      <van-loading size="14" :color="statusColor" />
      <span class="sync-text">同步中 {{ syncStatus.progress }}</span>
    </div>
    
    <!-- 离线队列指示 -->
    <div v-if="syncStatus.pendingCount > 0" class="pending-indicator">
      <span class="pending-count">{{ syncStatus.pendingCount }}</span>
      <span class="pending-text">待同步</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useSyncStore } from '@/stores/sync'

interface NetworkStatus {
  online: boolean
  type: 'online' | 'offline' | 'slow' | 'reconnecting'
  lastOnline?: Date
}

interface SyncStatus {
  syncing: boolean
  progress: string
  pendingCount: number
  lastSync?: Date
  error?: string
}

const networkStatus = ref<NetworkStatus>({
  online: navigator.onLine,
  type: navigator.onLine ? 'online' : 'offline'
})

const syncStore = useSyncStore()
const syncStatus = ref<SyncStatus>({
  syncing: false,
  progress: '',
  pendingCount: 0
})

// 网络状态计算属性
const statusClass = computed(() => {
  return `status-${networkStatus.value.type}`
})

const statusIcon = computed(() => {
  switch (networkStatus.value.type) {
    case 'online':
      return 'success'
    case 'offline':
      return 'warning-o'
    case 'slow':
      return 'clock-o'
    case 'reconnecting':
      return 'replay'
    default:
      return 'warning-o'
  }
})

const statusColor = computed(() => {
  switch (networkStatus.value.type) {
    case 'online':
      return '#4CAF50'
    case 'offline':
      return '#FF5722'
    case 'slow':
      return '#FF9800'
    case 'reconnecting':
      return '#2196F3'
    default:
      return '#999'
  }
})

const statusText = computed(() => {
  switch (networkStatus.value.type) {
    case 'online':
      return '在线'
    case 'offline':
      return networkStatus.value.lastOnline 
        ? `离线 (${formatRelativeTime(networkStatus.value.lastOnline)})`
        : '离线'
    case 'slow':
      return '网络缓慢'
    case 'reconnecting':
      return '重新连接中'
    default:
      return '未知状态'
  }
})

// 格式化相对时间
const formatRelativeTime = (date: Date) => {
  const diff = Date.now() - date.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}小时前`
  
  const days = Math.floor(hours / 24)
  return `${days}天前`
}

// 检测网络速度
const detectNetworkSpeed = async () => {
  if (!navigator.onLine) return

  const startTime = Date.now()
  
  try {
    // 使用小图片测试网络速度
    const testImage = new Image()
    const imageUrl = `/icons/icon-72x72.png?t=${Date.now()}`
    
    await new Promise((resolve, reject) => {
      testImage.onload = resolve
      testImage.onerror = reject
      testImage.src = imageUrl
    })
    
    const endTime = Date.now()
    const loadTime = endTime - startTime
    
    // 根据加载时间判断网络状态
    if (loadTime > 3000) {
      networkStatus.value.type = 'slow'
    } else {
      networkStatus.value.type = 'online'
    }
    
  } catch (error) {
    console.warn('网络速度检测失败:', error)
    networkStatus.value.type = 'slow'
  }
}

// 处理在线事件
const handleOnline = () => {
  console.log('网络连接恢复')
  networkStatus.value.online = true
  networkStatus.value.type = 'reconnecting'
  
  // 检测网络速度
  detectNetworkSpeed()
  
  // 触发数据同步
  setTimeout(() => {
    syncStore.syncAll()
  }, 1000)
}

// 处理离线事件
const handleOffline = () => {
  console.log('网络连接断开')
  networkStatus.value.online = false
  networkStatus.value.type = 'offline'
  networkStatus.value.lastOnline = new Date()
}

// 监听同步状态变化
const watchSyncStatus = () => {
  // 这里应该监听同步store的状态变化
  // 由于我们还没有实现具体的同步逻辑，这里用模拟数据
  
  setInterval(() => {
    // 模拟同步状态更新
    syncStatus.value.syncing = syncStore.isSyncing
    syncStatus.value.pendingCount = syncStore.getPendingCount()
    syncStatus.value.lastSync = syncStore.getLastSyncTime()
    
    if (syncStore.isSyncing) {
      syncStatus.value.progress = `${syncStore.getSyncProgress()}%`
    }
  }, 1000)
}

onMounted(() => {
  // 监听网络状态变化
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  
  // 初始化网络状态
  if (navigator.onLine) {
    detectNetworkSpeed()
  }
  
  // 开始监听同步状态
  watchSyncStatus()
  
  // 定期检查网络状态
  const checkInterval = setInterval(() => {
    if (navigator.onLine && networkStatus.value.type === 'online') {
      detectNetworkSpeed()
    }
  }, 30000) // 每30秒检查一次
  
  onUnmounted(() => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
    clearInterval(checkInterval)
  })
})
</script>

<style scoped>
.network-status {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s ease;
  min-height: 24px;
  white-space: nowrap;
}

.status-online {
  background: rgba(76, 175, 80, 0.1);
  color: #4CAF50;
}

.status-offline {
  background: rgba(244, 67, 54, 0.1);
  color: #FF5722;
}

.status-slow {
  background: rgba(255, 152, 0, 0.1);
  color: #FF9800;
}

.status-reconnecting {
  background: rgba(33, 150, 243, 0.1);
  color: #2196F3;
}

.status-text {
  font-size: 11px;
}

.sync-indicator {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 8px;
  padding-left: 8px;
  border-left: 1px solid rgba(0, 0, 0, 0.1);
}

.sync-text {
  font-size: 10px;
  opacity: 0.8;
}

.pending-indicator {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-left: 8px;
  padding-left: 8px;
  border-left: 1px solid rgba(0, 0, 0, 0.1);
}

.pending-count {
  background: #FF5722;
  color: white;
  border-radius: 8px;
  padding: 1px 6px;
  font-size: 10px;
  font-weight: 600;
  min-width: 16px;
  text-align: center;
}

.pending-text {
  font-size: 10px;
  opacity: 0.8;
}

/* 动画效果 */
.status-reconnecting .van-icon {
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

/* 响应式设计 */
@media (max-width: 480px) {
  .network-status {
    font-size: 11px;
    padding: 3px 6px;
    gap: 4px;
  }
  
  .status-text,
  .sync-text,
  .pending-text {
    font-size: 10px;
  }
  
  .sync-indicator,
  .pending-indicator {
    margin-left: 6px;
    padding-left: 6px;
  }
}
</style>