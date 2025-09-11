import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useTodosStore } from './todos'
import { useCategoriesStore } from './categories'
import { useAuthStore } from './auth'
import { unifiedRequest } from '@/utils/unified-request'

/**
 * 数据同步状态
 */
export interface SyncItem {
  id: string
  type: 'todo' | 'category' | 'user'
  action: 'create' | 'update' | 'delete'
  data: any
  timestamp: number
  retry: number
}

/**
 * 数据同步管理
 */
export const useSyncStore = defineStore('sync', () => {
  // 状态
  const isSyncing = ref(false)
  const pendingQueue = ref<SyncItem[]>([])
  const lastSyncTime = ref<Date | null>(null)
  const syncProgress = ref(0)
  const syncError = ref<string | null>(null)
  
  // 计算属性
  const hasPendingItems = computed(() => pendingQueue.value.length > 0)
  const syncStatus = computed(() => {
    if (isSyncing.value) return 'syncing'
    if (syncError.value) return 'error'
    if (hasPendingItems.value) return 'pending'
    return 'idle'
  })

  // 获取待同步数量
  const getPendingCount = (): number => {
    return pendingQueue.value.length
  }

  // 获取最后同步时间
  const getLastSyncTime = (): Date | null => {
    return lastSyncTime.value
  }

  // 获取同步进度
  const getSyncProgress = (): number => {
    return syncProgress.value
  }

  // 添加同步项到队列
  const addToQueue = (item: Omit<SyncItem, 'id' | 'timestamp' | 'retry'>) => {
    const syncItem: SyncItem = {
      ...item,
      id: `${item.type}_${item.action}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      retry: 0
    }
    
    pendingQueue.value.push(syncItem)
    
    // 保存到本地存储
    savePendingQueue()
    
    // 如果在线且未在同步中，自动开始同步
    if (navigator.onLine && !isSyncing.value) {
      setTimeout(() => syncAll(), 1000) // 延迟1秒执行，避免频繁同步
    }
  }

  // 保存待同步队列到本地存储
  const savePendingQueue = () => {
    try {
      localStorage.setItem('syncQueue', JSON.stringify(pendingQueue.value))
    } catch (error) {
      console.error('保存同步队列失败:', error)
    }
  }

  // 从本地存储加载待同步队列
  const loadPendingQueue = () => {
    try {
      const saved = localStorage.getItem('syncQueue')
      if (saved) {
        pendingQueue.value = JSON.parse(saved)
      }
    } catch (error) {
      console.error('加载同步队列失败:', error)
      pendingQueue.value = []
    }
  }

  // 执行单个同步项
  const syncItem = async (item: SyncItem): Promise<boolean> => {
    try {
      const endpoint = getSyncEndpoint(item.type, item.action)
      
      let response
      switch (item.action) {
        case 'create':
          response = await unifiedRequest.post(endpoint, item.data)
          break
        case 'update':
          response = await unifiedRequest.put(`${endpoint}/${item.data.id}`, item.data)
          break
        case 'delete':
          response = await unifiedRequest.delete(`${endpoint}/${item.data.id}`)
          break
        default:
          throw new Error(`未知的同步操作: ${item.action}`)
      }

      // 更新本地数据的服务器ID等信息
      if (response.data.success && response.data.data) {
        updateLocalData(item, response.data.data)
      }

      return true
    } catch (error: any) {
      console.error(`同步失败 [${item.type}:${item.action}]:`, error)
      
      // 如果是网络错误，保留在队列中稍后重试
      if (error.message?.includes('网络') || error.code === 'NETWORK_ERROR') {
        item.retry++
        if (item.retry >= 3) {
          console.warn(`同步项重试次数过多，将被移除:`, item)
          return true // 移除此项
        }
        return false // 保留在队列中
      }
      
      // 其他错误直接移除
      return true
    }
  }

  // 获取同步端点
  const getSyncEndpoint = (type: string, action: string): string => {
    const endpoints = {
      todo: '/api/todos',
      category: '/api/categories',
      user: '/api/user/profile'
    }
    return endpoints[type as keyof typeof endpoints] || ''
  }

  // 更新本地数据
  const updateLocalData = (item: SyncItem, serverData: any) => {
    const todosStore = useTodosStore()
    const categoriesStore = useCategoriesStore()
    const authStore = useAuthStore()

    switch (item.type) {
      case 'todo':
        if (item.action === 'create' && serverData.id) {
          // 更新本地todo的服务器ID
          todosStore.updateTodoServerId(item.data.localId, serverData.id)
        }
        break
      case 'category':
        if (item.action === 'create' && serverData.id) {
          // 更新本地category的服务器ID
          categoriesStore.updateCategoryServerId(item.data.localId, serverData.id)
        }
        break
      case 'user':
        // 更新用户信息
        if (authStore.user) {
          Object.assign(authStore.user, serverData)
          localStorage.setItem('user', JSON.stringify(authStore.user))
        }
        break
    }
  }

  // 同步所有待处理项
  const syncAll = async () => {
    if (isSyncing.value || !navigator.onLine || pendingQueue.value.length === 0) {
      return
    }

    isSyncing.value = true
    syncError.value = null
    syncProgress.value = 0

    const totalItems = pendingQueue.value.length
    let completedItems = 0

    console.log(`开始同步 ${totalItems} 个项目`)

    // 创建队列副本进行处理
    const itemsToSync = [...pendingQueue.value]
    
    for (const item of itemsToSync) {
      try {
        const success = await syncItem(item)
        
        if (success) {
          // 从队列中移除已成功同步的项
          const index = pendingQueue.value.findIndex(queueItem => queueItem.id === item.id)
          if (index !== -1) {
            pendingQueue.value.splice(index, 1)
          }
        }
        
        completedItems++
        syncProgress.value = Math.round((completedItems / totalItems) * 100)
        
        // 添加小延迟避免服务器压力
        await new Promise(resolve => setTimeout(resolve, 100))
        
      } catch (error) {
        console.error('同步项处理失败:', error)
      }
    }

    // 保存更新后的队列
    savePendingQueue()
    
    // 更新最后同步时间
    lastSyncTime.value = new Date()
    localStorage.setItem('lastSyncTime', lastSyncTime.value.toISOString())

    isSyncing.value = false
    syncProgress.value = 100

    console.log(`同步完成，剩余 ${pendingQueue.value.length} 个项目`)

    // 如果还有失败的项目，设置定时重试
    if (pendingQueue.value.length > 0) {
      setTimeout(() => {
        if (navigator.onLine && !isSyncing.value) {
          syncAll()
        }
      }, 30000) // 30秒后重试
    }
  }

  // 清空同步队列
  const clearQueue = () => {
    pendingQueue.value = []
    savePendingQueue()
  }

  // 强制同步（忽略网络状态）
  const forcSync = async () => {
    const wasOnline = navigator.onLine
    
    try {
      // 临时设置为在线状态
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true
      })
      
      await syncAll()
    } finally {
      // 恢复原始状态
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: wasOnline
      })
    }
  }

  // 初始化
  const initialize = () => {
    loadPendingQueue()
    
    // 加载最后同步时间
    const savedLastSyncTime = localStorage.getItem('lastSyncTime')
    if (savedLastSyncTime) {
      lastSyncTime.value = new Date(savedLastSyncTime)
    }

    // 监听网络状态变化
    window.addEventListener('online', () => {
      console.log('网络恢复，开始自动同步')
      setTimeout(() => syncAll(), 2000) // 延迟2秒开始同步
    })

    // 页面可见时检查是否需要同步
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && navigator.onLine && pendingQueue.value.length > 0) {
        setTimeout(() => syncAll(), 1000)
      }
    })
  }

  return {
    // 状态
    isSyncing,
    pendingQueue,
    lastSyncTime,
    syncProgress,
    syncError,
    
    // 计算属性
    hasPendingItems,
    syncStatus,
    
    // 方法
    getPendingCount,
    getLastSyncTime,
    getSyncProgress,
    addToQueue,
    syncAll,
    clearQueue,
    forcSync,
    initialize
  }
})