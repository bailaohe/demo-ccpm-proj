/**
 * 离线操作队列管理器
 */

import { localDB } from '../index'
import type { 
  OfflineOperation,
  OfflineOperationType,
  OfflineEntityType,
  SyncStatus
} from '@/types/local'
import { generateId } from '@/utils/id'

export class OfflineQueueManager {
  private processingQueue = false
  private retryTimeouts: Map<string, number> = new Map()

  /**
   * 添加操作到队列
   */
  async enqueue(operation: Omit<OfflineOperation, 'id' | 'timestamp' | 'status' | 'retryCount' | 'maxRetries'>): Promise<string> {
    try {
      const queueOperation: OfflineOperation = {
        id: generateId(),
        ...operation,
        timestamp: Date.now(),
        status: SyncStatus.PENDING,
        retryCount: 0,
        maxRetries: operation.maxRetries || 3
      }

      await localDB.offlineOperations.add(queueOperation)
      
      console.log(`已添加离线操作到队列: ${operation.description}`)
      
      // 更新统计
      await this.updatePendingCount()
      
      // 如果当前在线，尝试立即处理
      if (navigator.onLine && !this.processingQueue) {
        this.processQueue().catch(console.error)
      }

      return queueOperation.id
      
    } catch (error) {
      console.error('添加操作到队列失败:', error)
      throw error
    }
  }

  /**
   * 获取待处理操作
   */
  async getPendingOperations(): Promise<OfflineOperation[]> {
    try {
      return await localDB.offlineOperations
        .where('status')
        .equals(SyncStatus.PENDING)
        .sortBy('timestamp')
    } catch (error) {
      console.error('获取待处理操作失败:', error)
      return []
    }
  }

  /**
   * 获取失败的操作
   */
  async getFailedOperations(): Promise<OfflineOperation[]> {
    try {
      return await localDB.offlineOperations
        .where('status')
        .equals(SyncStatus.FAILED)
        .sortBy('timestamp')
    } catch (error) {
      console.error('获取失败操作失败:', error)
      return []
    }
  }

  /**
   * 标记操作为已同步
   */
  async markSynced(operationId: string): Promise<void> {
    try {
      await localDB.offlineOperations.update(operationId, {
        status: SyncStatus.SYNCED
      })
      
      // 清理重试计时器
      this.clearRetryTimeout(operationId)
      
      await this.updatePendingCount()
      
    } catch (error) {
      console.error('标记操作为已同步失败:', error)
      throw error
    }
  }

  /**
   * 标记操作为失败
   */
  async markFailed(operationId: string, error: string): Promise<void> {
    try {
      const operation = await localDB.offlineOperations.get(operationId)
      if (!operation) return

      const newRetryCount = operation.retryCount + 1
      const shouldRetry = newRetryCount < operation.maxRetries

      await localDB.offlineOperations.update(operationId, {
        status: shouldRetry ? SyncStatus.PENDING : SyncStatus.FAILED,
        retryCount: newRetryCount,
        error
      })

      if (shouldRetry) {
        // 安排重试
        this.scheduleRetry(operationId, newRetryCount)
      } else {
        console.error(`操作彻底失败: ${operation.description} - ${error}`)
        // 清理重试计时器
        this.clearRetryTimeout(operationId)
      }
      
      await this.updatePendingCount()
      
    } catch (error) {
      console.error('标记操作失败失败:', error)
      throw error
    }
  }

  /**
   * 处理队列中的所有操作
   */
  async processQueue(): Promise<void> {
    if (this.processingQueue) {
      console.log('队列处理中，跳过')
      return
    }

    try {
      this.processingQueue = true
      
      const pendingOperations = await this.getPendingOperations()
      
      if (pendingOperations.length === 0) {
        console.log('没有待处理的离线操作')
        return
      }

      console.log(`开始处理 ${pendingOperations.length} 个离线操作`)

      // 按类型分组处理，确保操作顺序
      const groupedOperations = this.groupOperationsByEntity(pendingOperations)
      
      for (const [entityKey, operations] of groupedOperations) {
        await this.processEntityOperations(entityKey, operations)
      }

      console.log('离线操作队列处理完成')
      
    } catch (error) {
      console.error('处理操作队列失败:', error)
    } finally {
      this.processingQueue = false
    }
  }

  /**
   * 按实体分组操作
   */
  private groupOperationsByEntity(operations: OfflineOperation[]): Map<string, OfflineOperation[]> {
    const groups = new Map<string, OfflineOperation[]>()
    
    for (const operation of operations) {
      const key = `${operation.entityType}:${operation.entityId}`
      
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      
      groups.get(key)!.push(operation)
    }
    
    // 每组按时间戳排序
    for (const operations of groups.values()) {
      operations.sort((a, b) => a.timestamp - b.timestamp)
    }
    
    return groups
  }

  /**
   * 处理单个实体的操作序列
   */
  private async processEntityOperations(entityKey: string, operations: OfflineOperation[]): Promise<void> {
    console.log(`处理实体 ${entityKey} 的 ${operations.length} 个操作`)
    
    for (const operation of operations) {
      try {
        await this.processOperation(operation)
      } catch (error) {
        console.error(`处理操作失败: ${operation.description}`, error)
        await this.markFailed(operation.id, error instanceof Error ? error.message : String(error))
      }
    }
  }

  /**
   * 处理单个操作
   */
  private async processOperation(operation: OfflineOperation): Promise<void> {
    console.log(`处理操作: ${operation.description}`)
    
    // 这里需要根据操作类型和实体类型分发到相应的处理器
    // 由于当前没有实现同步服务，我们模拟处理
    
    // TODO: 实现真正的同步逻辑
    // 现在暂时直接标记为同步成功
    await new Promise(resolve => setTimeout(resolve, 100)) // 模拟网络请求
    
    await this.markSynced(operation.id)
  }

  /**
   * 清理已同步的操作
   */
  async clearSynced(): Promise<void> {
    try {
      const deletedCount = await localDB.offlineOperations
        .where('status')
        .equals(SyncStatus.SYNCED)
        .delete()
        
      console.log(`清理了 ${deletedCount} 个已同步操作`)
      
      await this.updatePendingCount()
      
    } catch (error) {
      console.error('清理已同步操作失败:', error)
      throw error
    }
  }

  /**
   * 重试失败的操作
   */
  async retryFailedOperations(): Promise<void> {
    try {
      const failedOperations = await this.getFailedOperations()
      
      for (const operation of failedOperations) {
        // 重置为待处理状态
        await localDB.offlineOperations.update(operation.id, {
          status: SyncStatus.PENDING,
          retryCount: 0,
          error: undefined
        })
      }
      
      console.log(`重置了 ${failedOperations.length} 个失败操作`)
      
      // 尝试处理队列
      if (navigator.onLine) {
        this.processQueue().catch(console.error)
      }
      
    } catch (error) {
      console.error('重试失败操作失败:', error)
      throw error
    }
  }

  /**
   * 获取队列统计
   */
  async getQueueStats(): Promise<{
    pending: number
    synced: number
    failed: number
    total: number
    oldestPending?: number
  }> {
    try {
      const [pending, synced, failed, total] = await Promise.all([
        localDB.offlineOperations.where('status').equals(SyncStatus.PENDING).count(),
        localDB.offlineOperations.where('status').equals(SyncStatus.SYNCED).count(),
        localDB.offlineOperations.where('status').equals(SyncStatus.FAILED).count(),
        localDB.offlineOperations.count()
      ])

      // 获取最老的待处理操作时间
      const oldestPendingOperation = await localDB.offlineOperations
        .where('status')
        .equals(SyncStatus.PENDING)
        .sortBy('timestamp')
        .then(ops => ops[0])

      return {
        pending,
        synced,
        failed,
        total,
        oldestPending: oldestPendingOperation?.timestamp
      }
    } catch (error) {
      console.error('获取队列统计失败:', error)
      return {
        pending: 0,
        synced: 0,
        failed: 0,
        total: 0
      }
    }
  }

  /**
   * 获取操作详情
   */
  async getOperationById(id: string): Promise<OfflineOperation | null> {
    try {
      const operation = await localDB.offlineOperations.get(id)
      return operation || null
    } catch (error) {
      console.error('获取操作详情失败:', error)
      return null
    }
  }

  /**
   * 删除操作
   */
  async deleteOperation(id: string): Promise<void> {
    try {
      await localDB.offlineOperations.delete(id)
      this.clearRetryTimeout(id)
      await this.updatePendingCount()
    } catch (error) {
      console.error('删除操作失败:', error)
      throw error
    }
  }

  /**
   * 清空队列
   */
  async clearQueue(): Promise<void> {
    try {
      await localDB.offlineOperations.clear()
      
      // 清理所有重试计时器
      for (const timeout of this.retryTimeouts.values()) {
        clearTimeout(timeout)
      }
      this.retryTimeouts.clear()
      
      await this.updatePendingCount()
      
      console.log('操作队列已清空')
      
    } catch (error) {
      console.error('清空队列失败:', error)
      throw error
    }
  }

  /**
   * 合并相同实体的操作
   */
  async mergeOperations(): Promise<void> {
    try {
      const pendingOperations = await this.getPendingOperations()
      const groupedOperations = this.groupOperationsByEntity(pendingOperations)
      
      for (const [entityKey, operations] of groupedOperations) {
        if (operations.length > 1) {
          await this.mergeEntityOperations(operations)
        }
      }
      
      console.log('操作合并完成')
      
    } catch (error) {
      console.error('合并操作失败:', error)
      throw error
    }
  }

  /**
   * 合并单个实体的操作
   */
  private async mergeEntityOperations(operations: OfflineOperation[]): Promise<void> {
    // 简单的合并策略：保留最新的操作，删除其他操作
    operations.sort((a, b) => b.timestamp - a.timestamp)
    
    const latestOperation = operations[0]
    const operationsToDelete = operations.slice(1)
    
    for (const operation of operationsToDelete) {
      await this.deleteOperation(operation.id)
    }
    
    console.log(`实体 ${latestOperation.entityType}:${latestOperation.entityId} 合并了 ${operationsToDelete.length} 个操作`)
  }

  /**
   * 安排重试
   */
  private scheduleRetry(operationId: string, retryCount: number): void {
    // 指数退避策略：2^retryCount * 1000ms
    const delay = Math.pow(2, retryCount) * 1000
    
    const timeout = setTimeout(() => {
      this.retryTimeouts.delete(operationId)
      
      if (navigator.onLine) {
        this.processQueue().catch(console.error)
      }
    }, delay)
    
    this.retryTimeouts.set(operationId, timeout)
    
    console.log(`安排重试操作 ${operationId}，延迟 ${delay}ms`)
  }

  /**
   * 清理重试计时器
   */
  private clearRetryTimeout(operationId: string): void {
    const timeout = this.retryTimeouts.get(operationId)
    if (timeout) {
      clearTimeout(timeout)
      this.retryTimeouts.delete(operationId)
    }
  }

  /**
   * 更新待处理计数
   */
  private async updatePendingCount(): Promise<void> {
    try {
      const pendingCount = await localDB.offlineOperations
        .where('status')
        .equals(SyncStatus.PENDING)
        .count()
        
      // 更新同步元数据中的待处理计数
      await localDB.syncMetadata.update('sync_metadata', {
        pendingOperationsCount: pendingCount
      })
      
    } catch (error) {
      console.error('更新待处理计数失败:', error)
    }
  }

  /**
   * 启动自动处理（网络状态变化时）
   */
  startAutoProcessing(): void {
    // 监听网络状态变化
    window.addEventListener('online', () => {
      console.log('网络已连接，开始处理离线操作队列')
      this.processQueue().catch(console.error)
    })

    window.addEventListener('offline', () => {
      console.log('网络已断开，操作将被缓存到离线队列')
    })

    // 如果当前在线，立即处理队列
    if (navigator.onLine) {
      this.processQueue().catch(console.error)
    }
  }

  /**
   * 停止自动处理
   */
  stopAutoProcessing(): void {
    // 清理所有重试计时器
    for (const timeout of this.retryTimeouts.values()) {
      clearTimeout(timeout)
    }
    this.retryTimeouts.clear()
  }
}

// 创建全局实例
export const offlineQueueManager = new OfflineQueueManager()