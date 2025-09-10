/**
 * 数据同步服务
 */

import { ref, reactive } from 'vue'
import type {
  SyncRequest,
  SyncResponse,
  SyncState,
  SyncConfig,
  SyncProgress,
  ConflictItem,
  ConflictResolution,
  SyncStrategy,
  DataUpdate
} from '@/types/sync'
import type { OfflineOperation, SyncStatus } from '@/types/local'
import { conflictResolver } from './conflict-resolver'
import { offlineQueueManager } from '@/db/queue'
import { localDB } from '@/db'
import { generateId } from '@/utils/id'

export class SyncService {
  private config: SyncConfig = {
    autoSyncInterval: 30000, // 30秒
    enableAutoSync: true,
    batchSize: 50,
    maxRetries: 3,
    defaultConflictStrategy: SyncStrategy.LAST_WRITE_WINS,
    networkTimeout: 10000,
    wifiOnlySync: false
  }

  private syncState = reactive<SyncState>({
    isSyncing: false,
    lastSyncTime: 0,
    pendingConflicts: 0,
    pendingOperations: 0
  })

  private autoSyncTimer?: number
  private currentSyncId?: string
  private deviceId: string = ''

  constructor() {
    this.deviceId = this.generateDeviceId()
    this.initializeSyncState()
  }

  /**
   * 获取同步状态
   */
  getSyncState(): SyncState {
    return this.syncState
  }

  /**
   * 获取同步配置
   */
  getConfig(): SyncConfig {
    return { ...this.config }
  }

  /**
   * 更新同步配置
   */
  updateConfig(newConfig: Partial<SyncConfig>): void {
    Object.assign(this.config, newConfig)
    
    // 重启自动同步
    if (this.config.enableAutoSync) {
      this.startAutoSync()
    } else {
      this.stopAutoSync()
    }
  }

  /**
   * 执行完整同步（上传 + 下载）
   */
  async fullSync(): Promise<SyncResponse> {
    if (this.syncState.isSyncing) {
      throw new Error('同步正在进行中，请等待完成')
    }

    try {
      this.startSync('full')
      
      // 1. 上传本地更改
      console.log('开始上传本地更改...')
      this.updateProgress('uploading', 0, '准备上传本地更改')
      
      const uploadResult = await this.syncToServer()
      
      // 2. 下载服务端更新
      console.log('开始下载服务端更新...')
      this.updateProgress('downloading', 50, '下载服务端更新')
      
      const downloadResult = await this.syncFromServer()
      
      // 3. 处理冲突
      if (downloadResult.conflicts.length > 0) {
        console.log(`发现 ${downloadResult.conflicts.length} 个冲突，开始处理...`)
        this.updateProgress('resolving_conflicts', 80, '解决数据冲突')
        
        await this.handleConflicts(downloadResult.conflicts)
      }
      
      // 4. 完成同步
      this.updateProgress('completing', 95, '完成同步')
      
      await this.completSync()
      
      this.updateProgress('completing', 100, '同步完成')
      
      return downloadResult
      
    } catch (error) {
      console.error('同步失败:', error)
      this.syncState.error = error instanceof Error ? error.message : String(error)
      this.syncState.lastSyncResult = 'failed'
      throw error
    } finally {
      this.endSync()
    }
  }

  /**
   * 上传本地更改到服务端
   */
  async syncToServer(): Promise<void> {
    const pendingOperations = await offlineQueueManager.getPendingOperations()
    
    if (pendingOperations.length === 0) {
      console.log('没有待上传的操作')
      return
    }

    console.log(`开始上传 ${pendingOperations.length} 个操作`)
    
    // 分批处理操作
    const batches = this.chunkArray(pendingOperations, this.config.batchSize)
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i]
      const progress = ((i + 1) / batches.length) * 40 // 上传阶段占40%
      
      this.updateProgress('uploading', progress, `上传批次 ${i + 1}/${batches.length}`)
      
      try {
        await this.uploadBatch(batch)
      } catch (error) {
        console.error(`批次 ${i + 1} 上传失败:`, error)
        // 标记失败的操作
        for (const operation of batch) {
          await offlineQueueManager.markFailed(
            operation.id,
            error instanceof Error ? error.message : String(error)
          )
        }
      }
    }
  }

  /**
   * 从服务端下载更新
   */
  async syncFromServer(): Promise<SyncResponse> {
    const lastSyncTime = await this.getLastSyncTimestamp()
    
    const syncRequest: SyncRequest = {
      lastSyncTime,
      operations: [], // 下载时不需要发送操作
      deviceId: this.deviceId,
      clientVersion: '1.0.0',
      pageSize: this.config.batchSize
    }

    try {
      const response = await this.callSyncAPI('/api/sync/download', syncRequest)
      
      console.log(`下载了 ${response.updates.length} 个更新，${response.conflicts.length} 个冲突`)
      
      // 应用更新
      await this.applyUpdates(response.updates)
      
      // 更新最后同步时间
      await this.updateLastSyncTimestamp(response.serverTime)
      
      return response
      
    } catch (error) {
      console.error('下载同步数据失败:', error)
      throw error
    }
  }

  /**
   * 手动强制同步
   */
  async forceSync(): Promise<SyncResponse> {
    console.log('开始强制同步...')
    
    // 清除所有本地缓存的同步时间戳
    await localDB.syncMetadata.update('sync_metadata', {
      lastSyncTime: 0
    })
    
    return this.fullSync()
  }

  /**
   * 增量同步
   */
  async incrementalSync(): Promise<SyncResponse> {
    if (this.syncState.isSyncing) {
      throw new Error('同步正在进行中')
    }

    const lastSyncTime = await this.getLastSyncTimestamp()
    const timeSinceLastSync = Date.now() - lastSyncTime
    
    // 如果距离上次同步时间太短，跳过
    if (timeSinceLastSync < 5000) { // 5秒内不重复同步
      console.log('距离上次同步时间太短，跳过此次同步')
      return {
        updates: [],
        conflicts: [],
        serverTime: Date.now(),
        syncId: generateId(),
        hasMore: false,
        stats: { updatesCount: 0, conflictsCount: 0, processedOperations: 0 }
      }
    }

    return this.fullSync()
  }

  /**
   * 处理冲突
   */
  async handleConflicts(conflicts: ConflictItem[]): Promise<ConflictResolution[]> {
    const resolutions: ConflictResolution[] = []
    
    this.syncState.pendingConflicts = conflicts.length
    
    for (let i = 0; i < conflicts.length; i++) {
      const conflict = conflicts[i]
      const progress = ((i + 1) / conflicts.length) * 15 + 80 // 冲突解决占15%，从80%开始
      
      this.updateProgress('resolving_conflicts', progress, `解决冲突 ${i + 1}/${conflicts.length}`)
      
      try {
        // 根据配置的默认策略解决冲突
        const resolution = await conflictResolver.resolveByStrategy(
          conflict,
          this.config.defaultConflictStrategy
        )
        
        // 应用冲突解决结果
        await this.applyConflictResolution(resolution)
        
        resolutions.push(resolution)
        
      } catch (error) {
        console.error(`解决冲突失败: ${conflict.id}`, error)
        
        // 对于无法自动解决的冲突，标记为需要用户干预
        await this.markConflictForUserResolution(conflict)
      }
    }
    
    this.syncState.pendingConflicts = conflicts.length - resolutions.length
    
    return resolutions
  }

  /**
   * 解决用户手动选择的冲突
   */
  async resolveUserConflict(conflictId: string, selectedData: any): Promise<void> {
    try {
      // 从本地存储获取冲突详情
      const conflict = await this.getConflictById(conflictId)
      if (!conflict) {
        throw new Error(`找不到冲突: ${conflictId}`)
      }

      // 创建用户选择的解决方案
      const resolution: ConflictResolution = {
        conflictId,
        strategy: SyncStrategy.USER_CHOICE,
        selectedData,
        timestamp: Date.now()
      }

      // 应用解决方案
      await this.applyConflictResolution(resolution)
      
      // 从待解决冲突中移除
      await this.removeConflict(conflictId)
      
      this.syncState.pendingConflicts = Math.max(0, this.syncState.pendingConflicts - 1)
      
      console.log(`用户冲突解决完成: ${conflictId}`)
      
    } catch (error) {
      console.error('解决用户冲突失败:', error)
      throw error
    }
  }

  /**
   * 获取待解决的冲突列表
   */
  async getPendingConflicts(): Promise<ConflictItem[]> {
    try {
      return await localDB.conflicts.toArray()
    } catch (error) {
      console.error('获取待解决冲突失败:', error)
      return []
    }
  }

  /**
   * 启动自动同步
   */
  startAutoSync(): void {
    this.stopAutoSync()
    
    if (!this.config.enableAutoSync) {
      return
    }

    console.log(`启动自动同步，间隔: ${this.config.autoSyncInterval}ms`)
    
    this.autoSyncTimer = window.setInterval(() => {
      if (!this.syncState.isSyncing && navigator.onLine) {
        // 检查网络条件
        if (this.config.wifiOnlySync && !this.isWiFiConnection()) {
          console.log('仅WiFi同步模式，当前非WiFi连接，跳过自动同步')
          return
        }

        this.incrementalSync().catch(error => {
          console.error('自动同步失败:', error)
        })
      }
    }, this.config.autoSyncInterval)
  }

  /**
   * 停止自动同步
   */
  stopAutoSync(): void {
    if (this.autoSyncTimer) {
      clearInterval(this.autoSyncTimer)
      this.autoSyncTimer = undefined
      console.log('自动同步已停止')
    }
  }

  /**
   * 暂停同步
   */
  pauseSync(): void {
    // TODO: 实现同步暂停逻辑
    console.log('同步已暂停')
  }

  /**
   * 恢复同步
   */
  resumeSync(): void {
    // TODO: 实现同步恢复逻辑
    console.log('同步已恢复')
  }

  /**
   * 取消当前同步
   */
  cancelSync(): void {
    if (this.currentSyncId) {
      console.log(`取消同步: ${this.currentSyncId}`)
      this.endSync()
    }
  }

  // ========== 私有方法 ==========

  /**
   * 初始化同步状态
   */
  private async initializeSyncState(): Promise<void> {
    try {
      const metadata = await localDB.syncMetadata.get('sync_metadata')
      if (metadata) {
        this.syncState.lastSyncTime = metadata.lastSyncTime || 0
        this.syncState.pendingOperations = metadata.pendingOperationsCount || 0
      }

      // 统计待解决冲突
      this.syncState.pendingConflicts = await localDB.conflicts.count()
      
    } catch (error) {
      console.error('初始化同步状态失败:', error)
    }
  }

  /**
   * 开始同步
   */
  private startSync(type: 'full' | 'incremental'): void {
    this.currentSyncId = generateId()
    this.syncState.isSyncing = true
    this.syncState.error = undefined
    this.syncState.progress = {
      syncId: this.currentSyncId,
      phase: 'uploading',
      progress: 0,
      currentOperation: '准备同步',
      processed: 0,
      total: 0,
      startTime: Date.now()
    }
    
    console.log(`开始${type === 'full' ? '完整' : '增量'}同步: ${this.currentSyncId}`)
  }

  /**
   * 结束同步
   */
  private endSync(): void {
    this.syncState.isSyncing = false
    this.syncState.progress = undefined
    this.currentSyncId = undefined
    
    console.log('同步结束')
  }

  /**
   * 更新同步进度
   */
  private updateProgress(
    phase: SyncProgress['phase'],
    progress: number,
    currentOperation: string
  ): void {
    if (this.syncState.progress) {
      this.syncState.progress.phase = phase
      this.syncState.progress.progress = Math.min(100, Math.max(0, progress))
      this.syncState.progress.currentOperation = currentOperation
      
      // 计算预计剩余时间
      const elapsed = Date.now() - this.syncState.progress.startTime
      if (progress > 0) {
        const totalEstimated = (elapsed / progress) * 100
        this.syncState.progress.estimatedTimeRemaining = totalEstimated - elapsed
      }
    }
  }

  /**
   * 上传操作批次
   */
  private async uploadBatch(operations: OfflineOperation[]): Promise<void> {
    const syncRequest: SyncRequest = {
      lastSyncTime: await this.getLastSyncTimestamp(),
      operations,
      deviceId: this.deviceId,
      clientVersion: '1.0.0'
    }

    try {
      const response = await this.callSyncAPI('/api/sync/upload', syncRequest)
      
      // 标记成功上传的操作
      for (const operation of operations) {
        await offlineQueueManager.markSynced(operation.id)
      }
      
      console.log(`批次上传成功，处理了 ${operations.length} 个操作`)
      
    } catch (error) {
      console.error('批次上传失败:', error)
      throw error
    }
  }

  /**
   * 应用数据更新
   */
  private async applyUpdates(updates: DataUpdate[]): Promise<void> {
    for (const update of updates) {
      try {
        await this.applyDataUpdate(update)
      } catch (error) {
        console.error(`应用更新失败: ${update.id}`, error)
      }
    }
  }

  /**
   * 应用单个数据更新
   */
  private async applyDataUpdate(update: DataUpdate): Promise<void> {
    if (update.type === 'task') {
      await this.applyTaskUpdate(update)
    } else if (update.type === 'category') {
      await this.applyCategoryUpdate(update)
    }
  }

  /**
   * 应用任务更新
   */
  private async applyTaskUpdate(update: DataUpdate): Promise<void> {
    switch (update.operation) {
      case 'CREATE':
      case 'UPDATE':
        await localDB.todos.put(update.data)
        break
      case 'DELETE':
        await localDB.todos.delete(update.id)
        break
    }
  }

  /**
   * 应用分类更新
   */
  private async applyCategoryUpdate(update: DataUpdate): Promise<void> {
    switch (update.operation) {
      case 'CREATE':
      case 'UPDATE':
        await localDB.categories.put(update.data)
        break
      case 'DELETE':
        await localDB.categories.delete(update.id)
        break
    }
  }

  /**
   * 应用冲突解决结果
   */
  private async applyConflictResolution(resolution: ConflictResolution): Promise<void> {
    // 根据冲突的实体类型和ID应用解决结果
    const conflict = await this.getConflictById(resolution.conflictId)
    if (!conflict) {
      throw new Error(`找不到冲突: ${resolution.conflictId}`)
    }

    if (conflict.entityType === 'task') {
      await localDB.todos.put(resolution.selectedData)
    } else if (conflict.entityType === 'category') {
      await localDB.categories.put(resolution.selectedData)
    }

    console.log(`冲突解决应用完成: ${resolution.conflictId}`)
  }

  /**
   * 标记冲突需要用户解决
   */
  private async markConflictForUserResolution(conflict: ConflictItem): Promise<void> {
    await localDB.conflicts.put(conflict)
    this.syncState.pendingConflicts += 1
  }

  /**
   * 获取冲突详情
   */
  private async getConflictById(conflictId: string): Promise<ConflictItem | null> {
    try {
      const conflict = await localDB.conflicts.get(conflictId)
      return conflict || null
    } catch (error) {
      console.error('获取冲突详情失败:', error)
      return null
    }
  }

  /**
   * 移除已解决的冲突
   */
  private async removeConflict(conflictId: string): Promise<void> {
    await localDB.conflicts.delete(conflictId)
  }

  /**
   * 完成同步
   */
  private async completSync(): Promise<void> {
    this.syncState.lastSyncTime = Date.now()
    this.syncState.lastSyncResult = 'success'
    
    // 更新同步元数据
    await localDB.syncMetadata.update('sync_metadata', {
      lastSyncTime: this.syncState.lastSyncTime
    })
    
    // 清理已同步的操作
    await offlineQueueManager.clearSynced()
    
    console.log('同步完成')
  }

  /**
   * 获取最后同步时间戳
   */
  private async getLastSyncTimestamp(): Promise<number> {
    try {
      const metadata = await localDB.syncMetadata.get('sync_metadata')
      return metadata?.lastSyncTime || 0
    } catch (error) {
      console.error('获取最后同步时间失败:', error)
      return 0
    }
  }

  /**
   * 更新最后同步时间戳
   */
  private async updateLastSyncTimestamp(timestamp: number): Promise<void> {
    await localDB.syncMetadata.update('sync_metadata', {
      lastSyncTime: timestamp
    })
  }

  /**
   * 调用同步API
   */
  private async callSyncAPI(endpoint: string, request: SyncRequest): Promise<SyncResponse> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.config.networkTimeout)

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAuthToken()}`
        },
        body: JSON.stringify(request),
        signal: controller.signal
      })

      if (!response.ok) {
        throw new Error(`同步API请求失败: ${response.status} ${response.statusText}`)
      }

      return await response.json()
      
    } finally {
      clearTimeout(timeoutId)
    }
  }

  /**
   * 获取认证令牌
   */
  private getAuthToken(): string {
    // TODO: 从认证状态获取token
    return localStorage.getItem('auth_token') || ''
  }

  /**
   * 生成设备ID
   */
  private generateDeviceId(): string {
    let deviceId = localStorage.getItem('device_id')
    if (!deviceId) {
      deviceId = `device_${generateId()}`
      localStorage.setItem('device_id', deviceId)
    }
    return deviceId
  }

  /**
   * 检查是否WiFi连接
   */
  private isWiFiConnection(): boolean {
    // TODO: 实现WiFi检测逻辑
    return true
  }

  /**
   * 数组分块
   */
  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = []
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize))
    }
    return chunks
  }
}

// 创建全局实例
export const syncService = new SyncService()