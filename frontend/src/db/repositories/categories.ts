/**
 * Category本地Repository实现
 */

import { localDB } from '../index'
import type { 
  LocalCategory, 
  SyncStatus,
  OfflineOperation,
  OfflineOperationType,
  OfflineEntityType
} from '@/types/local'
import type { 
  Category, 
  CreateCategoryRequest, 
  UpdateCategoryRequest 
} from '@/types/category'
import type { 
  BaseRepository, 
  SyncRepository, 
  OfflineRepository,
  QueryOptions, 
  PaginatedResult 
} from './base'
import { generateId } from '@/utils/id'

export class CategoryLocalRepository implements 
  BaseRepository<LocalCategory, CreateCategoryRequest, UpdateCategoryRequest>,
  SyncRepository<LocalCategory>,
  OfflineRepository<LocalCategory, CreateCategoryRequest, UpdateCategoryRequest> 
{
  
  private _isOffline = false

  /**
   * 创建分类
   */
  async create(data: CreateCategoryRequest): Promise<LocalCategory> {
    try {
      const now = new Date().toISOString()
      const newCategory: LocalCategory = {
        id: generateId(),
        name: data.name,
        color: data.color,
        icon: data.icon,
        createdAt: now,
        updatedAt: now,
        localStatus: SyncStatus.PENDING,
        localUpdatedAt: now,
        isLocalOnly: true
      }

      // 保存到本地数据库
      await localDB.categories.add(newCategory)

      // 记录离线操作
      await this.recordOfflineOperation({
        type: OfflineOperationType.CREATE,
        entityId: newCategory.id,
        afterData: newCategory,
        operationData: data,
        description: `创建分类: ${data.name}`
      })

      await localDB.updateStorageStats()
      
      return newCategory
      
    } catch (error) {
      console.error('创建分类失败:', error)
      throw error
    }
  }

  /**
   * 根据ID查找分类
   */
  async findById(id: string): Promise<LocalCategory | null> {
    try {
      const category = await localDB.categories.get(id)
      return category || null
    } catch (error) {
      console.error('查找分类失败:', error)
      throw error
    }
  }

  /**
   * 查找所有分类
   */
  async findAll(filters?: any): Promise<LocalCategory[]> {
    try {
      let query = localDB.categories.toCollection()

      // 应用名称过滤
      if (filters?.name) {
        query = query.filter(category => 
          category.name.toLowerCase().includes(filters.name.toLowerCase())
        )
      }

      // 按名称排序
      const categories = await query.sortBy('name')
      return categories
      
    } catch (error) {
      console.error('查找分类列表失败:', error)
      throw error
    }
  }

  /**
   * 更新分类
   */
  async update(id: string, data: UpdateCategoryRequest): Promise<LocalCategory> {
    try {
      const existingCategory = await this.findById(id)
      if (!existingCategory) {
        throw new Error(`分类不存在: ${id}`)
      }

      const now = new Date().toISOString()
      const updatedCategory: LocalCategory = {
        ...existingCategory,
        ...data,
        updatedAt: now,
        localUpdatedAt: now,
        localStatus: SyncStatus.PENDING
      }

      // 更新本地数据库
      await localDB.categories.put(updatedCategory)

      // 记录离线操作
      await this.recordOfflineOperation({
        type: OfflineOperationType.UPDATE,
        entityId: id,
        beforeData: existingCategory,
        afterData: updatedCategory,
        operationData: data,
        description: `更新分类: ${updatedCategory.name}`
      })

      return updatedCategory
      
    } catch (error) {
      console.error('更新分类失败:', error)
      throw error
    }
  }

  /**
   * 删除分类
   */
  async delete(id: string): Promise<void> {
    try {
      const existingCategory = await this.findById(id)
      if (!existingCategory) {
        throw new Error(`分类不存在: ${id}`)
      }

      // 检查是否有待办事项使用该分类
      const relatedTodos = await localDB.todos.where('categoryId').equals(id).count()
      if (relatedTodos > 0) {
        throw new Error(`无法删除分类，还有 ${relatedTodos} 个待办事项正在使用该分类`)
      }

      // 从本地数据库删除
      await localDB.categories.delete(id)

      // 记录离线操作
      await this.recordOfflineOperation({
        type: OfflineOperationType.DELETE,
        entityId: id,
        beforeData: existingCategory,
        description: `删除分类: ${existingCategory.name}`
      })

      await localDB.updateStorageStats()
      
    } catch (error) {
      console.error('删除分类失败:', error)
      throw error
    }
  }

  /**
   * 批量创建
   */
  async createMany(dataList: CreateCategoryRequest[]): Promise<LocalCategory[]> {
    const results: LocalCategory[] = []
    
    await localDB.transaction('rw', localDB.categories, localDB.offlineOperations, async () => {
      for (const data of dataList) {
        const category = await this.create(data)
        results.push(category)
      }
    })
    
    return results
  }

  /**
   * 批量更新
   */
  async updateMany(updates: Array<{ id: string; data: UpdateCategoryRequest }>): Promise<LocalCategory[]> {
    const results: LocalCategory[] = []
    
    await localDB.transaction('rw', localDB.categories, localDB.offlineOperations, async () => {
      for (const update of updates) {
        const category = await this.update(update.id, update.data)
        results.push(category)
      }
    })
    
    return results
  }

  /**
   * 批量删除
   */
  async deleteMany(ids: string[]): Promise<void> {
    await localDB.transaction('rw', localDB.categories, localDB.offlineOperations, async () => {
      for (const id of ids) {
        await this.delete(id)
      }
    })
  }

  /**
   * 计数
   */
  async count(filters?: any): Promise<number> {
    try {
      if (!filters) {
        return await localDB.categories.count()
      }

      const categories = await this.findAll(filters)
      return categories.length
      
    } catch (error) {
      console.error('计数失败:', error)
      return 0
    }
  }

  /**
   * 检查是否存在
   */
  async exists(id: string): Promise<boolean> {
    try {
      const category = await localDB.categories.get(id)
      return !!category
    } catch (error) {
      console.error('检查存在性失败:', error)
      return false
    }
  }

  /**
   * 根据名称查找分类
   */
  async findByName(name: string): Promise<LocalCategory | null> {
    try {
      const category = await localDB.categories
        .where('name')
        .equalsIgnoreCase(name)
        .first()
      return category || null
    } catch (error) {
      console.error('根据名称查找分类失败:', error)
      return null
    }
  }

  /**
   * 获取分类使用统计
   */
  async getCategoryUsageStats(): Promise<Array<{ categoryId: string; name: string; todoCount: number }>> {
    try {
      const categories = await this.findAll()
      const stats: Array<{ categoryId: string; name: string; todoCount: number }> = []

      for (const category of categories) {
        const todoCount = await localDB.todos
          .where('categoryId')
          .equals(category.id)
          .count()
        
        stats.push({
          categoryId: category.id,
          name: category.name,
          todoCount
        })
      }

      return stats.sort((a, b) => b.todoCount - a.todoCount)
      
    } catch (error) {
      console.error('获取分类使用统计失败:', error)
      return []
    }
  }

  /**
   * 获取待同步数据
   */
  async getPendingSync(): Promise<LocalCategory[]> {
    try {
      return await localDB.categories
        .where('localStatus')
        .equals(SyncStatus.PENDING)
        .toArray()
    } catch (error) {
      console.error('获取待同步数据失败:', error)
      return []
    }
  }

  /**
   * 标记为已同步
   */
  async markSynced(id: string, serverData?: LocalCategory): Promise<void> {
    try {
      const existingCategory = await this.findById(id)
      if (!existingCategory) return

      const updatedCategory: LocalCategory = serverData || {
        ...existingCategory,
        localStatus: SyncStatus.SYNCED,
        isLocalOnly: false
      }

      await localDB.categories.put(updatedCategory)
      
    } catch (error) {
      console.error('标记同步状态失败:', error)
      throw error
    }
  }

  /**
   * 标记同步失败
   */
  async markSyncFailed(id: string, error: string): Promise<void> {
    try {
      const existingCategory = await this.findById(id)
      if (!existingCategory) return

      const updatedCategory: LocalCategory = {
        ...existingCategory,
        localStatus: SyncStatus.FAILED
      }

      await localDB.categories.put(updatedCategory)
      
    } catch (error) {
      console.error('标记同步失败状态失败:', error)
      throw error
    }
  }

  /**
   * 检测冲突
   */
  async detectConflicts(): Promise<LocalCategory[]> {
    try {
      return await localDB.categories
        .where('localStatus')
        .equals(SyncStatus.CONFLICT)
        .toArray()
    } catch (error) {
      console.error('检测冲突失败:', error)
      return []
    }
  }

  /**
   * 解决冲突
   */
  async resolveConflict(
    id: string, 
    resolution: 'local' | 'server' | 'merge', 
    mergedData?: LocalCategory
  ): Promise<void> {
    try {
      const existingCategory = await this.findById(id)
      if (!existingCategory) return

      let resolvedCategory: LocalCategory

      switch (resolution) {
        case 'local':
          resolvedCategory = {
            ...existingCategory,
            localStatus: SyncStatus.PENDING
          }
          break
        case 'server':
          if (!mergedData) throw new Error('服务器数据不能为空')
          resolvedCategory = {
            ...mergedData,
            localStatus: SyncStatus.SYNCED
          }
          break
        case 'merge':
          if (!mergedData) throw new Error('合并数据不能为空')
          resolvedCategory = {
            ...mergedData,
            localStatus: SyncStatus.PENDING
          }
          break
        default:
          throw new Error(`不支持的冲突解决方式: ${resolution}`)
      }

      await localDB.categories.put(resolvedCategory)
      
    } catch (error) {
      console.error('解决冲突失败:', error)
      throw error
    }
  }

  /**
   * 离线状态检查
   */
  isOffline(): boolean {
    return this._isOffline
  }

  /**
   * 设置离线状态
   */
  setOfflineStatus(offline: boolean): void {
    this._isOffline = offline
  }

  /**
   * 获取本地数据（分页）
   */
  async getLocalData(options?: QueryOptions): Promise<PaginatedResult<LocalCategory>> {
    try {
      const { pagination, sort, filters } = options || {}
      const page = pagination?.page || 0
      const size = pagination?.size || 20
      const offset = page * size

      let query = localDB.categories.toCollection()

      // 应用过滤条件
      if (filters) {
        const categories = await this.findAll(filters)
        query = localDB.categories.bulkGet(categories.map(c => c.id)).then(result => 
          result.filter(Boolean) as LocalCategory[]
        ) as any
      }

      // 应用排序
      if (sort && sort.length > 0) {
        const sortField = sort[0].field
        const sortDirection = sort[0].direction
        
        if (sortDirection === 'desc') {
          query = query.reverse().sortBy(sortField)
        } else {
          query = query.sortBy(sortField)
        }
      } else {
        // 默认按名称排序
        query = query.sortBy('name')
      }

      // 获取总数
      const total = await localDB.categories.count()
      
      // 分页
      const data = await query.offset(offset).limit(size).toArray()
      
      const totalPages = Math.ceil(total / size)

      return {
        data,
        total,
        page,
        size,
        totalPages,
        hasNext: page < totalPages - 1,
        hasPrev: page > 0
      }
      
    } catch (error) {
      console.error('获取本地数据失败:', error)
      throw error
    }
  }

  /**
   * 缓存服务器数据
   */
  async cacheServerData(data: LocalCategory[]): Promise<void> {
    try {
      const now = new Date().toISOString()
      
      const localData = data.map(item => ({
        ...item,
        localStatus: SyncStatus.SYNCED,
        localUpdatedAt: now,
        isLocalOnly: false
      }))

      await localDB.categories.bulkPut(localData)
      await localDB.updateStorageStats()
      
    } catch (error) {
      console.error('缓存服务器数据失败:', error)
      throw error
    }
  }

  /**
   * 清除缓存
   */
  async clearCache(): Promise<void> {
    try {
      await localDB.categories.clear()
      await localDB.updateStorageStats()
    } catch (error) {
      console.error('清除缓存失败:', error)
      throw error
    }
  }

  /**
   * 获取缓存统计
   */
  async getCacheStats(): Promise<{ totalItems: number; lastUpdated: number; cacheSize: number }> {
    try {
      const totalItems = await localDB.categories.count()
      const categories = await localDB.categories.toArray()
      const lastUpdated = Math.max(...categories.map(c => new Date(c.localUpdatedAt).getTime()))
      const cacheSize = JSON.stringify(categories).length

      return {
        totalItems,
        lastUpdated: lastUpdated || 0,
        cacheSize
      }
      
    } catch (error) {
      console.error('获取缓存统计失败:', error)
      return {
        totalItems: 0,
        lastUpdated: 0,
        cacheSize: 0
      }
    }
  }

  /**
   * 记录离线操作
   */
  private async recordOfflineOperation(params: {
    type: OfflineOperationType
    entityId: string
    beforeData?: any
    afterData?: any
    operationData?: any
    description: string
  }): Promise<void> {
    try {
      const operation: OfflineOperation = {
        id: generateId(),
        type: params.type,
        entityType: OfflineEntityType.CATEGORY,
        entityId: params.entityId,
        beforeData: params.beforeData,
        afterData: params.afterData,
        operationData: params.operationData,
        timestamp: Date.now(),
        status: SyncStatus.PENDING,
        retryCount: 0,
        maxRetries: 3,
        description: params.description
      }

      await localDB.offlineOperations.add(operation)
      
    } catch (error) {
      console.error('记录离线操作失败:', error)
      // 不抛出错误，避免影响主操作
    }
  }
}

// 创建全局实例
export const categoryLocalRepository = new CategoryLocalRepository()