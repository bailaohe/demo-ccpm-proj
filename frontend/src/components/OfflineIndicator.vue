<!--
  离线状态指示器组件
-->

<template>
  <div class="offline-indicator">
    <!-- 网络状态指示器 -->
    <transition name="slide-down">
      <div 
        v-if="!networkStatus.isOnline"
        class="offline-banner"
        :class="{ 'persistent': showPersistent }"
      >
        <div class="offline-banner-content">
          <div class="offline-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.64 7c-.45-.34-4.93-4-11.64-4-1.5 0-2.87.27-4.07.64L10.28 6c1.33-.33 2.74-.58 4.22-.58 5.69 0 9.78 3.23 10.5 3.72l-2 2.5c-.42-.35-2.69-2.14-6.5-2.14-1.42 0-2.73.33-3.9.9L14.8 12c.68-.3 1.42-.5 2.2-.5 2.21 0 4.15 1.07 5 1.75l-2 2.5c-.4-.32-1.78-1.25-3-1.25-.44 0-.85.08-1.24.21l-1.99 2.49L12 19.5c.32-.13.67-.25 1-.25.77 0 1.54.44 2 .75l-2 2.5c-.22-.17-.65-.5-1-.5s-.78.33-1 .5l-2-2.5c.46-.31 1.23-.75 2-.75.33 0 .68.12 1 .25l1.77-2.49c-.39-.13-.8-.21-1.24-.21-1.22 0-2.6.93-3 1.25l-2-2.5c.85-.68 2.79-1.75 5-1.75.78 0 1.52.2 2.2.5l2.2-2.75c-1.17-.57-2.48-.9-3.9-.9-3.81 0-6.08 1.79-6.5 2.14l-2-2.5C3.22 10.23 7.31 7 13 7c1.48 0 2.89.25 4.22.58L19.57 4.64C18.37 4.27 17 4 15.5 4 8.79 4 4.31 7.66 3.86 8L1.86 5.5C2.58 4.77 8.31 1 15.5 1s12.92 3.77 13.64 4.5L23.64 7z"/>
            </svg>
          </div>
          <div class="offline-text">
            <span class="offline-title">离线模式</span>
            <span class="offline-description">
              {{ offlineDuration > 0 ? `已离线 ${formatDuration(offlineDuration)}` : '网络连接已断开' }}
            </span>
          </div>
          <div class="offline-actions">
            <button 
              @click="checkConnection"
              class="retry-btn"
              :disabled="checking"
            >
              {{ checking ? '检查中...' : '重试' }}
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- 同步状态指示器 -->
    <transition name="slide-down">
      <div
        v-if="syncStatus.pendingCount > 0 && networkStatus.isOnline"
        class="sync-banner"
      >
        <div class="sync-banner-content">
          <div class="sync-icon spinning">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 4l1.41 1.41L11.83 7H16c2.76 0 5 2.24 5 5s-2.24 5-5 5H8v-2h8c1.65 0 3-1.35 3-3s-1.35-3-3-3h-4.17l1.58 1.59L12 12l-4-4 4-4z"/>
            </svg>
          </div>
          <span class="sync-text">
            正在同步 {{ syncStatus.pendingCount }} 个操作...
          </span>
        </div>
      </div>
    </transition>

    <!-- 同步完成提示 -->
    <transition name="slide-down">
      <div
        v-if="showSyncComplete"
        class="sync-complete-banner"
      >
        <div class="sync-complete-content">
          <div class="success-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
            </svg>
          </div>
          <span class="sync-text">数据已同步</span>
        </div>
      </div>
    </transition>

    <!-- 存储状态警告 -->
    <transition name="slide-down">
      <div
        v-if="storageWarning"
        class="storage-warning-banner"
      >
        <div class="storage-warning-content">
          <div class="warning-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
            </svg>
          </div>
          <span class="warning-text">
            存储空间不足 ({{ storageUsagePercent }}%)
          </span>
          <button @click="showStorageDialog = true" class="manage-btn">
            管理
          </button>
        </div>
      </div>
    </transition>
  </div>

  <!-- 存储管理对话框 -->
  <div v-if="showStorageDialog" class="storage-dialog-overlay" @click="showStorageDialog = false">
    <div class="storage-dialog" @click.stop>
      <div class="storage-dialog-header">
        <h3>存储管理</h3>
        <button @click="showStorageDialog = false" class="close-btn">×</button>
      </div>
      
      <div class="storage-dialog-content">
        <div class="storage-stats">
          <div class="stat-item">
            <span class="stat-label">待办事项</span>
            <span class="stat-value">{{ storageStats.todosCount }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">分类</span>
            <span class="stat-value">{{ storageStats.categoriesCount }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">待同步操作</span>
            <span class="stat-value">{{ storageStats.pendingOperationsCount }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">存储使用</span>
            <span class="stat-value">{{ formatBytes(storageStats.storageUsed) }}</span>
          </div>
        </div>

        <div class="storage-actions">
          <button @click="clearSyncedOperations" class="action-btn">
            清理已同步操作
          </button>
          <button @click="clearCache" class="action-btn danger">
            清空本地缓存
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useNetwork } from '@/services/network'
import { offlineQueueManager } from '@/db/queue'
import { localDB } from '@/db'
import type { LocalStorageStats } from '@/types/local'

// 组合式函数
const { status: networkStatus, checkStatus } = useNetwork()

// 响应式状态
const checking = ref(false)
const syncStatus = ref({ pendingCount: 0, syncedCount: 0 })
const showSyncComplete = ref(false)
const showPersistent = ref(false)
const showStorageDialog = ref(false)
const storageStats = ref<LocalStorageStats>({
  todosCount: 0,
  categoriesCount: 0,
  pendingOperationsCount: 0,
  storageUsed: 0,
  lastUpdated: Date.now()
})

// 计算属性
const offlineDuration = computed(() => {
  if (networkStatus.value.isOnline) return 0
  return Date.now() - networkStatus.value.lastOnlineTime
})

const storageUsagePercent = computed(() => {
  // 假设最大存储限制为10MB
  const maxStorage = 10 * 1024 * 1024
  return Math.round((storageStats.value.storageUsed / maxStorage) * 100)
})

const storageWarning = computed(() => {
  return storageUsagePercent.value > 80
})

// 定时器
let syncStatusInterval: number | null = null
let persistentTimeout: number | null = null
let syncCompleteTimeout: number | null = null
let storageStatsInterval: number | null = null

// 方法
const checkConnection = async () => {
  checking.value = true
  try {
    await checkStatus()
  } finally {
    checking.value = false
  }
}

const updateSyncStatus = async () => {
  try {
    const stats = await offlineQueueManager.getQueueStats()
    syncStatus.value = {
      pendingCount: stats.pending,
      syncedCount: stats.synced
    }
  } catch (error) {
    console.error('更新同步状态失败:', error)
  }
}

const updateStorageStats = async () => {
  try {
    await localDB.updateStorageStats()
    const stats = await localDB.storageStats.get('storage_stats')
    if (stats) {
      storageStats.value = stats
    }
  } catch (error) {
    console.error('更新存储统计失败:', error)
  }
}

const clearSyncedOperations = async () => {
  try {
    await offlineQueueManager.clearSynced()
    await updateStorageStats()
    showStorageDialog.value = false
  } catch (error) {
    console.error('清理已同步操作失败:', error)
  }
}

const clearCache = async () => {
  if (confirm('确定要清空本地缓存吗？这将删除所有本地数据。')) {
    try {
      await localDB.resetDatabase()
      await updateStorageStats()
      showStorageDialog.value = false
    } catch (error) {
      console.error('清空缓存失败:', error)
    }
  }
}

const formatDuration = (ms: number): string => {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  
  if (hours > 0) {
    return `${hours}小时${minutes % 60}分钟`
  } else if (minutes > 0) {
    return `${minutes}分钟${seconds % 60}秒`
  } else {
    return `${seconds}秒`
  }
}

const formatBytes = (bytes: number): string => {
  const sizes = ['B', 'KB', 'MB', 'GB']
  if (bytes === 0) return '0 B'
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i]
}

// 监听器
watch(() => networkStatus.value.isOnline, (isOnline, wasOnline) => {
  if (!isOnline && wasOnline) {
    // 刚断网
    showPersistent.value = false
    persistentTimeout = setTimeout(() => {
      showPersistent.value = true
    }, 10000) // 10秒后显示持久横幅
  } else if (isOnline && !wasOnline) {
    // 刚恢复网络
    showPersistent.value = false
    if (persistentTimeout) {
      clearTimeout(persistentTimeout)
      persistentTimeout = null
    }
  }
})

watch(() => syncStatus.value.pendingCount, (newCount, oldCount) => {
  if (oldCount > 0 && newCount === 0) {
    // 同步完成
    showSyncComplete.value = true
    syncCompleteTimeout = setTimeout(() => {
      showSyncComplete.value = false
    }, 3000)
  }
})

// 生命周期
onMounted(() => {
  // 启动定时更新
  syncStatusInterval = setInterval(updateSyncStatus, 2000)
  storageStatsInterval = setInterval(updateStorageStats, 10000)
  
  // 初始化数据
  updateSyncStatus()
  updateStorageStats()
})

onUnmounted(() => {
  // 清理定时器
  if (syncStatusInterval) clearInterval(syncStatusInterval)
  if (storageStatsInterval) clearInterval(storageStatsInterval)
  if (persistentTimeout) clearTimeout(persistentTimeout)
  if (syncCompleteTimeout) clearTimeout(syncCompleteTimeout)
})
</script>

<style scoped>
.offline-indicator {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  pointer-events: none;
}

.offline-banner,
.sync-banner,
.sync-complete-banner,
.storage-warning-banner {
  background: var(--color-warning);
  color: white;
  padding: 12px 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  pointer-events: auto;
}

.offline-banner {
  background: var(--color-error);
}

.sync-banner {
  background: var(--color-primary);
}

.sync-complete-banner {
  background: var(--color-success);
}

.storage-warning-banner {
  background: var(--color-warning);
}

.offline-banner-content,
.sync-banner-content,
.sync-complete-banner-content,
.storage-warning-content {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 1200px;
  margin: 0 auto;
}

.offline-icon,
.sync-icon,
.success-icon,
.warning-icon {
  flex-shrink: 0;
}

.spinning {
  animation: spin 1s linear infinite;
}

.offline-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.offline-title {
  font-weight: 600;
  font-size: 14px;
}

.offline-description {
  font-size: 12px;
  opacity: 0.9;
}

.sync-text,
.warning-text {
  font-size: 14px;
  font-weight: 500;
}

.offline-actions {
  display: flex;
  gap: 8px;
}

.retry-btn,
.manage-btn {
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  color: white;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.retry-btn:hover,
.manage-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.retry-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 存储管理对话框 */
.storage-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.storage-dialog {
  background: white;
  border-radius: 8px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.storage-dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}

.storage-dialog-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: none;
  font-size: 20px;
  cursor: pointer;
  border-radius: 4px;
  transition: background-color 0.2s ease;
}

.close-btn:hover {
  background: var(--color-gray-100);
}

.storage-dialog-content {
  padding: 20px;
}

.storage-stats {
  margin-bottom: 24px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid var(--color-gray-100);
}

.stat-item:last-child {
  border-bottom: none;
}

.stat-label {
  color: var(--color-text-secondary);
}

.stat-value {
  font-weight: 600;
}

.storage-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-btn {
  padding: 12px 16px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: white;
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: var(--color-gray-50);
}

.action-btn.danger {
  color: var(--color-error);
  border-color: var(--color-error);
}

.action-btn.danger:hover {
  background: var(--color-error);
  color: white;
}

/* 动画 */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
}

.slide-down-enter-from {
  transform: translateY(-100%);
  opacity: 0;
}

.slide-down-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .offline-banner-content {
    padding: 0 16px;
  }
  
  .offline-text {
    min-width: 0;
  }
  
  .offline-description {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .storage-dialog {
    margin: 16px;
    width: calc(100% - 32px);
  }
}
</style>