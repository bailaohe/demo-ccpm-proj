/**
 * Todo本地Repository实现
 */

import { localDB } from '../index'
import type { 
  LocalTodo, 
  SyncStatus,
  OfflineOperation,
  OfflineOperationType,
  OfflineEntityType
} from '@/types/local'
import type { 
  Todo, 
  CreateTodoRequest, 
  UpdateTodoRequest, 
  TodoFilters,
  TaskStatus 
} from '@/types/todo'
import type { 
  BaseRepository, 
  SyncRepository, 
  OfflineRepository,
  QueryOptions, 
  PaginatedResult 
} from './base'
import { generateId } from '@/utils/id'

export class TodoLocalRepository implements 
  BaseRepository<LocalTodo, CreateTodoRequest, UpdateTodoRequest>,
  SyncRepository<LocalTodo>,
  OfflineRepository<LocalTodo, CreateTodoRequest, UpdateTodoRequest> 
{
  
  private _isOffline = false

  /**
   * 创建待办事项
   */
  async create(data: CreateTodoRequest): Promise<LocalTodo> {
    try {
      const now = new Date().toISOString()
      const newTodo: LocalTodo = {
        id: generateId(),
        title: data.title,
        description: data.description || '',
        status: TaskStatus.PENDING,
        priority: data.priority || 'MEDIUM' as any,
        dueDate: data.dueDate,
        tags: data.tags || [],
        categoryId: data.categoryId,
        userId: 'current-user', // TODO: 从认证状态获取
        createdAt: now,
        updatedAt: now,
        version: 1,
        localStatus: SyncStatus.PENDING,
        localUpdatedAt: now,
        isLocalOnly: true
      }

      // 保存到本地数据库
      await localDB.todos.add(newTodo)

      // 记录离线操作
      await this.recordOfflineOperation({
        type: OfflineOperationType.CREATE,
        entityId: newTodo.id,
        afterData: newTodo,
        operationData: data,
        description: `创建待办事项: ${data.title}`
      })

      await localDB.updateStorageStats()
      
      return newTodo
      
    } catch (error) {
      console.error('创建待办事项失败:', error)
      throw error
    }
  }

  /**
   * 根据ID查找待办事项
   */
  async findById(id: string): Promise<LocalTodo | null> {
    try {
      const todo = await localDB.todos.get(id)
      return todo || null
    } catch (error) {
      console.error('查找待办事项失败:', error)
      throw error
    }
  }

  /**
   * 查找所有待办事项
   */
  async findAll(filters?: TodoFilters): Promise<LocalTodo[]> {
    try {
      let query = localDB.todos.toCollection()

      // 应用过滤条件
      if (filters?.status) {
        query = query.filter(todo => todo.status === filters.status)
      }

      if (filters?.categoryId) {
        query = query.filter(todo => todo.categoryId === filters.categoryId)
      }

      if (filters?.priority) {
        query = query.filter(todo => todo.priority === filters.priority)
      }

      if (filters?.tags && filters.tags.length > 0) {
        query = query.filter(todo => 
          filters.tags!.some(tag => todo.tags.includes(tag))
        )
      }

      // 按更新时间倒序排列
      const todos = await query.sortBy('updatedAt')
      return todos.reverse()
      
    } catch (error) {
      console.error('查找待办事项列表失败:', error)
      throw error
    }
  }

  /**
   * 更新待办事项
   */
  async update(id: string, data: UpdateTodoRequest): Promise<LocalTodo> {
    try {
      const existingTodo = await this.findById(id)
      if (!existingTodo) {
        throw new Error(`待办事项不存在: ${id}`)
      }

      const now = new Date().toISOString()
      const updatedTodo: LocalTodo = {
        ...existingTodo,
        ...data,
        updatedAt: now,
        localUpdatedAt: now,
        localStatus: SyncStatus.PENDING,
        version: existingTodo.version + 1
      }

      // 更新本地数据库
      await localDB.todos.put(updatedTodo)

      // 记录离线操作
      await this.recordOfflineOperation({
        type: OfflineOperationType.UPDATE,
        entityId: id,
        beforeData: existingTodo,
        afterData: updatedTodo,
        operationData: data,
        description: `更新待办事项: ${updatedTodo.title}`
      })

      return updatedTodo
      
    } catch (error) {
      console.error('更新待办事项失败:', error)
      throw error
    }
  }

  /**
   * 删除待办事项
   */
  async delete(id: string): Promise<void> {
    try {
      const existingTodo = await this.findById(id)
      if (!existingTodo) {
        throw new Error(`待办事项不存在: ${id}`)
      }

      // 从本地数据库删除
      await localDB.todos.delete(id)

      // 记录离线操作
      await this.recordOfflineOperation({
        type: OfflineOperationType.DELETE,
        entityId: id,
        beforeData: existingTodo,
        description: `删除待办事项: ${existingTodo.title}`
      })

      await localDB.updateStorageStats()
      
    } catch (error) {
      console.error('删除待办事项失败:', error)
      throw error
    }
  }

  /**
   * 切换待办事项状态
   */
  async toggle(id: string): Promise<LocalTodo> {
    try {
      const existingTodo = await this.findById(id)
      if (!existingTodo) {
        throw new Error(`待办事项不存在: ${id}`)
      }

      const newStatus = existingTodo.status === TaskStatus.PENDING 
        ? TaskStatus.COMPLETED 
        : TaskStatus.PENDING

      const now = new Date().toISOString()
      const updatedTodo: LocalTodo = {
        ...existingTodo,
        status: newStatus,
        updatedAt: now,
        localUpdatedAt: now,
        localStatus: SyncStatus.PENDING,
        version: existingTodo.version + 1
      }

      await localDB.todos.put(updatedTodo)

      // 记录离线操作  
      await this.recordOfflineOperation({
        type: OfflineOperationType.TOGGLE,
        entityId: id,
        beforeData: existingTodo,
        afterData: updatedTodo,
        description: `切换状态: ${updatedTodo.title}`
      })

      return updatedTodo
      
    } catch (error) {
      console.error('切换待办事项状态失败:', error)
      throw error
    }
  }

  /**
   * 批量创建
   */
  async createMany(dataList: CreateTodoRequest[]): Promise<LocalTodo[]> {
    const results: LocalTodo[] = []
    
    await localDB.transaction('rw', localDB.todos, localDB.offlineOperations, async () => {
      for (const data of dataList) {
        const todo = await this.create(data)
        results.push(todo)
      }
    })
    
    return results
  }

  /**
   * 批量更新
   */
  async updateMany(updates: Array<{ id: string; data: UpdateTodoRequest }>): Promise<LocalTodo[]> {
    const results: LocalTodo[] = []
    
    await localDB.transaction('rw', localDB.todos, localDB.offlineOperations, async () => {
      for (const update of updates) {
        const todo = await this.update(update.id, update.data)
        results.push(todo)
      }
    })
    
    return results
  }

  /**
   * 批量删除
   */
  async deleteMany(ids: string[]): Promise<void> {
    await localDB.transaction('rw', localDB.todos, localDB.offlineOperations, async () => {
      for (const id of ids) {
        await this.delete(id)
      }
    })
  }

  /**
   * 计数
   */
  async count(filters?: TodoFilters): Promise<number> {
    try {
      if (!filters) {
        return await localDB.todos.count()
      }

      const todos = await this.findAll(filters)
      return todos.length
      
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
      const todo = await localDB.todos.get(id)
      return !!todo
    } catch (error) {
      console.error('检查存在性失败:', error)
      return false
    }
  }

  /**
   * 获取待同步数据
   */
  async getPendingSync(): Promise<LocalTodo[]> {
    try {
      return await localDB.todos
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
  async markSynced(id: string, serverData?: LocalTodo): Promise<void> {
    try {
      const existingTodo = await this.findById(id)
      if (!existingTodo) return

      const updatedTodo: LocalTodo = serverData || {
        ...existingTodo,
        localStatus: SyncStatus.SYNCED,
        isLocalOnly: false
      }

      await localDB.todos.put(updatedTodo)
      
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
      const existingTodo = await this.findById(id)
      if (!existingTodo) return

      const updatedTodo: LocalTodo = {
        ...existingTodo,
        localStatus: SyncStatus.FAILED
      }

      await localDB.todos.put(updatedTodo)
      
    } catch (error) {
      console.error('标记同步失败状态失败:', error)
      throw error
    }
  }

  /**
   * 检测冲突
   */
  async detectConflicts(): Promise<LocalTodo[]> {
    try {
      return await localDB.todos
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
    mergedData?: LocalTodo
  ): Promise<void> {
    try {
      const existingTodo = await this.findById(id)
      if (!existingTodo) return

      let resolvedTodo: LocalTodo

      switch (resolution) {
        case 'local':
          resolvedTodo = {
            ...existingTodo,
            localStatus: SyncStatus.PENDING
          }
          break
        case 'server':
          if (!mergedData) throw new Error('服务器数据不能为空')
          resolvedTodo = {
            ...mergedData,
            localStatus: SyncStatus.SYNCED
          }
          break
        case 'merge':
          if (!mergedData) throw new Error('合并数据不能为空')
          resolvedTodo = {
            ...mergedData,
            localStatus: SyncStatus.PENDING
          }
          break
        default:
          throw new Error(`不支持的冲突解决方式: ${resolution}`)
      }

      await localDB.todos.put(resolvedTodo)
      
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
  async getLocalData(options?: QueryOptions): Promise<PaginatedResult<LocalTodo>> {
    try {
      const { pagination, sort, filters } = options || {}
      const page = pagination?.page || 0
      const size = pagination?.size || 20
      const offset = page * size

      let query = localDB.todos.toCollection()

      // 应用过滤条件
      if (filters) {
        const todos = await this.findAll(filters)
        query = localDB.todos.bulkGet(todos.map(t => t.id)).then(result => 
          result.filter(Boolean) as LocalTodo[]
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
        // 默认按更新时间倒序
        query = query.reverse().sortBy('updatedAt')
      }

      // 获取总数
      const total = await localDB.todos.count()
      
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
  async cacheServerData(data: LocalTodo[]): Promise<void> {
    try {
      const now = new Date().toISOString()
      
      const localData = data.map(item => ({
        ...item,
        localStatus: SyncStatus.SYNCED,
        localUpdatedAt: now,
        isLocalOnly: false
      }))

      await localDB.todos.bulkPut(localData)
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
      await localDB.todos.clear()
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
      const totalItems = await localDB.todos.count()
      const todos = await localDB.todos.toArray()
      const lastUpdated = Math.max(...todos.map(t => new Date(t.localUpdatedAt).getTime()))
      const cacheSize = JSON.stringify(todos).length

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
        entityType: OfflineEntityType.TODO,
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
export const todoLocalRepository = new TodoLocalRepository()