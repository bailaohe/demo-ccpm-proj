/**
 * 本地数据库配置和初始化
 */

import Dexie, { Table } from 'dexie'
import type { 
  LocalTodo, 
  LocalCategory, 
  OfflineOperation, 
  SyncMetadata,
  LocalStorageStats
} from '@/types/local'
import type { ConflictItem } from '@/types/sync'

export class LocalDatabase extends Dexie {
  // 表定义
  todos!: Table<LocalTodo>
  categories!: Table<LocalCategory>
  offlineOperations!: Table<OfflineOperation>
  syncMetadata!: Table<SyncMetadata>
  storageStats!: Table<LocalStorageStats>
  conflicts!: Table<ConflictItem>

  constructor() {
    super('TodoAppLocalDB')

    this.version(1).stores({
      todos: 'id, status, priority, categoryId, userId, createdAt, updatedAt, localStatus, localUpdatedAt, isLocalOnly, dueDate, [categoryId+status], [userId+status]',
      categories: 'id, name, createdAt, updatedAt, localStatus, localUpdatedAt, isLocalOnly',
      offlineOperations: 'id, entityType, entityId, timestamp, status, type, [status+timestamp], [entityType+entityId]',
      syncMetadata: 'id',
      storageStats: 'id'
    })

    // 版本2：增加索引优化
    this.version(2).stores({
      todos: 'id, status, priority, categoryId, userId, createdAt, updatedAt, localStatus, localUpdatedAt, isLocalOnly, dueDate, [categoryId+status], [userId+status], [status+priority]',
      categories: 'id, name, createdAt, updatedAt, localStatus, localUpdatedAt, isLocalOnly',
      offlineOperations: 'id, entityType, entityId, timestamp, status, type, retryCount, [status+timestamp], [entityType+entityId], [type+status]',
      syncMetadata: 'id',
      storageStats: 'id'
    }).upgrade(async (trans) => {
      // 数据迁移逻辑
      console.log('升级到版本2：优化索引')
      
      // 为现有操作添加默认重试计数
      await trans.offlineOperations.toCollection().modify((operation) => {
        if (!operation.retryCount) {
          operation.retryCount = 0
        }
        if (!operation.maxRetries) {
          operation.maxRetries = 3
        }
      })
    })

    // 版本3：支持标签和用户数据
    this.version(3).stores({
      todos: 'id, status, priority, categoryId, userId, createdAt, updatedAt, localStatus, localUpdatedAt, isLocalOnly, dueDate, *tags, [categoryId+status], [userId+status], [status+priority]',
      categories: 'id, name, createdAt, updatedAt, localStatus, localUpdatedAt, isLocalOnly',
      offlineOperations: 'id, entityType, entityId, timestamp, status, type, retryCount, [status+timestamp], [entityType+entityId], [type+status]',
      syncMetadata: 'id',
      storageStats: 'id'
    }).upgrade(async (trans) => {
      console.log('升级到版本3：支持标签搜索')
    })

    // 版本4：添加冲突存储表
    this.version(4).stores({
      todos: 'id, status, priority, categoryId, userId, createdAt, updatedAt, localStatus, localUpdatedAt, isLocalOnly, dueDate, *tags, [categoryId+status], [userId+status], [status+priority]',
      categories: 'id, name, createdAt, updatedAt, localStatus, localUpdatedAt, isLocalOnly',
      offlineOperations: 'id, entityType, entityId, timestamp, status, type, retryCount, [status+timestamp], [entityType+entityId], [type+status]',
      syncMetadata: 'id',
      storageStats: 'id',
      conflicts: 'id, entityType, entityId, timestamp, conflictType, [entityType+entityId], [timestamp+conflictType]'
    }).upgrade(async (trans) => {
      console.log('升级到版本4：添加冲突存储表')
    })

    // 数据库打开事件
    this.on('opening', (event) => {
      console.log('正在打开本地数据库...')
    })

    this.on('opened', async () => {
      console.log('本地数据库已打开')
      await this.initializeMetadata()
    })

    this.on('versionchange', (event) => {
      console.log('数据库版本变更:', event)
    })

    this.on('blocked', (event) => {
      console.warn('数据库被阻塞:', event)
    })

    this.on('close', (event) => {
      console.log('数据库已关闭')
    })
  }

  /**
   * 初始化元数据
   */
  private async initializeMetadata() {
    try {
      // 检查是否已存在同步元数据
      const existingMetadata = await this.syncMetadata.get('sync_metadata')
      
      if (!existingMetadata) {
        // 创建初始同步元数据
        const initialMetadata: SyncMetadata = {
          id: 'sync_metadata',
          lastSyncTime: 0,
          serverVersion: '1.0.0',
          clientVersion: '1.0.0',
          lastSyncPage: 0,
          conflictCount: 0,
          pendingOperationsCount: 0
        }
        
        await this.syncMetadata.add(initialMetadata)
        console.log('初始化同步元数据')
      }

      // 初始化存储统计
      const existingStats = await this.storageStats.get('storage_stats')
      
      if (!existingStats) {
        const initialStats: LocalStorageStats = {
          todosCount: 0,
          categoriesCount: 0,
          pendingOperationsCount: 0,
          storageUsed: 0,
          lastUpdated: Date.now()
        }
        
        await this.storageStats.add({ id: 'storage_stats', ...initialStats })
        console.log('初始化存储统计')
      }

      // 更新统计信息
      await this.updateStorageStats()
      
    } catch (error) {
      console.error('初始化元数据失败:', error)
    }
  }

  /**
   * 更新存储统计
   */
  async updateStorageStats() {
    try {
      const [todosCount, categoriesCount, pendingOperationsCount] = await Promise.all([
        this.todos.count(),
        this.categories.count(),
        this.offlineOperations.where('status').equals('PENDING').count()
      ])

      // 估算存储使用量（简单方式）
      const storageUsed = await this.calculateStorageUsage()

      const stats: LocalStorageStats = {
        todosCount,
        categoriesCount,
        pendingOperationsCount,
        storageUsed,
        lastUpdated: Date.now()
      }

      await this.storageStats.put({ id: 'storage_stats', ...stats })
      
    } catch (error) {
      console.error('更新存储统计失败:', error)
    }
  }

  /**
   * 计算存储使用量（估算）
   */
  private async calculateStorageUsage(): Promise<number> {
    try {
      // 这是一个简单的估算方法
      // 实际项目中可能需要更精确的计算
      const [todos, categories, operations] = await Promise.all([
        this.todos.toArray(),
        this.categories.toArray(), 
        this.offlineOperations.toArray()
      ])

      const todosSize = JSON.stringify(todos).length
      const categoriesSize = JSON.stringify(categories).length
      const operationsSize = JSON.stringify(operations).length

      return todosSize + categoriesSize + operationsSize
      
    } catch (error) {
      console.error('计算存储使用量失败:', error)
      return 0
    }
  }

  /**
   * 清理过期数据
   */
  async cleanup() {
    try {
      // 清理已同步的操作（保留最近7天）
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000)
      
      await this.offlineOperations
        .where('status')
        .equals('SYNCED')
        .and(operation => operation.timestamp < sevenDaysAgo)
        .delete()

      // 清理失败的操作（超过最大重试次数且超过3天）
      const threeDaysAgo = Date.now() - (3 * 24 * 60 * 60 * 1000)
      
      await this.offlineOperations
        .where('status')
        .equals('FAILED')
        .and(operation => 
          operation.timestamp < threeDaysAgo && 
          operation.retryCount >= operation.maxRetries
        )
        .delete()

      await this.updateStorageStats()
      console.log('数据清理完成')
      
    } catch (error) {
      console.error('数据清理失败:', error)
    }
  }

  /**
   * 获取数据库信息
   */
  async getDatabaseInfo() {
    const stats = await this.storageStats.get('storage_stats')
    const metadata = await this.syncMetadata.get('sync_metadata')
    
    return {
      name: this.name,
      version: this.verno,
      stats,
      metadata,
      isOpen: this.isOpen()
    }
  }

  /**
   * 重置数据库（清空所有数据）
   */
  async resetDatabase() {
    try {
      await this.transaction('rw', this.todos, this.categories, this.offlineOperations, this.syncMetadata, this.storageStats, this.conflicts, async () => {
        await Promise.all([
          this.todos.clear(),
          this.categories.clear(),
          this.offlineOperations.clear(),
          this.syncMetadata.clear(),
          this.storageStats.clear(),
          this.conflicts.clear()
        ])
      })

      // 重新初始化元数据
      await this.initializeMetadata()
      
      console.log('数据库已重置')
      
    } catch (error) {
      console.error('重置数据库失败:', error)
      throw error
    }
  }
}

// 创建全局数据库实例
export const localDB = new LocalDatabase()

// 导出数据库实例
export default localDB