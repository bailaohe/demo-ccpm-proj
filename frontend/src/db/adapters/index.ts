/**
 * 离线优先的Repository适配器
 * 统一本地和远程数据访问
 */

import { todoApi } from '@/api/todos'
import { categoryApi } from '@/api/categories'
import { todoLocalRepository } from '@/db/repositories/todos'
import { categoryLocalRepository } from '@/db/repositories/categories'
import { offlineQueueManager } from '@/db/queue'
import { networkService } from '@/services/network'
import type { 
  Todo, 
  CreateTodoRequest, 
  UpdateTodoRequest, 
  TodoFilters 
} from '@/types/todo'
import type { 
  Category,
  CreateCategoryRequest,
  UpdateCategoryRequest
} from '@/types/category'
import type { LocalTodo, LocalCategory, SyncStatus } from '@/types/local'
import type { PaginatedResult, QueryOptions } from '@/db/repositories/base'

/**
 * Todo Repository适配器 - 离线优先
 */
export class TodoRepositoryAdapter {
  
  /**
   * 创建待办事项（离线优先）
   */
  async create(data: CreateTodoRequest): Promise<Todo> {
    try {
      // 总是先保存到本地
      const localTodo = await todoLocalRepository.create(data)
      
      // 如果在线，尝试立即同步到服务器
      if (networkService.isOnline()) {
        try {
          const serverResponse = await todoApi.createTodo(data)
          const serverTodo = serverResponse.data.data!
          
          // 更新本地数据为服务器返回的数据
          await todoLocalRepository.markSynced(localTodo.id, {
            ...serverTodo,
            localStatus: SyncStatus.SYNCED,
            localUpdatedAt: new Date().toISOString(),
            isLocalOnly: false
          } as LocalTodo)
          
          return serverTodo
          
        } catch (error) {
          console.error('同步到服务器失败，将在后台重试:', error)
          // 本地数据仍然有效，返回本地版本
        }
      }
      
      // 返回本地创建的数据（移除本地特有字段）
      return this.localToRemote(localTodo)
      
    } catch (error) {
      console.error('创建待办事项失败:', error)
      throw error  
    }
  }

  /**
   * 获取待办事项详情
   */
  async findById(id: string): Promise<Todo | null> {
    try {
      // 优先从本地获取
      const localTodo = await todoLocalRepository.findById(id)
      
      if (localTodo) {
        // 如果在线且数据较旧，尝试从服务器更新
        if (networkService.isOnline() && this.shouldRefreshFromServer(localTodo)) {
          try {
            const serverResponse = await todoApi.getTodoById(id)
            const serverTodo = serverResponse.data.data!
            
            // 缓存服务器数据
            await todoLocalRepository.cacheServerData([{
              ...serverTodo,
              localStatus: SyncStatus.SYNCED,
              localUpdatedAt: new Date().toISOString(),
              isLocalOnly: false
            } as LocalTodo])
            
            return serverTodo
            
          } catch (error) {
            console.error('从服务器获取数据失败，使用本地数据:', error)
          }
        }
        
        return this.localToRemote(localTodo)
      }
      
      // 本地没有数据且在线时，尝试从服务器获取
      if (networkService.isOnline()) {
        try {
          const serverResponse = await todoApi.getTodoById(id)
          const serverTodo = serverResponse.data.data!
          
          // 缓存到本地
          await todoLocalRepository.cacheServerData([{
            ...serverTodo,
            localStatus: SyncStatus.SYNCED,
            localUpdatedAt: new Date().toISOString(),
            isLocalOnly: false
          } as LocalTodo])
          
          return serverTodo
          
        } catch (error) {
          console.error('从服务器获取数据失败:', error)
        }
      }
      
      return null
      
    } catch (error) {
      console.error('获取待办事项失败:', error)
      throw error
    }
  }

  /**
   * 获取待办事项列表（分页）
   */
  async findAll(filters?: TodoFilters, options?: QueryOptions): Promise<PaginatedResult<Todo>> {
    try {
      // 总是先从本地获取数据（即时响应）
      const localResult = await todoLocalRepository.getLocalData(options)
      
      // 如果在线，尝试获取服务器数据进行后台更新
      if (networkService.isOnline()) {
        this.backgroundSync(filters, options).catch(error => {
          console.error('后台同步失败:', error)
        })
      }
      
      // 转换本地数据格式并返回
      return {
        ...localResult,
        data: localResult.data.map(todo => this.localToRemote(todo))
      }
      
    } catch (error) {
      console.error('获取待办事项列表失败:', error)
      throw error
    }
  }

  /**
   * 更新待办事项
   */
  async update(id: string, data: UpdateTodoRequest): Promise<Todo> {
    try {
      // 先更新本地数据
      const localTodo = await todoLocalRepository.update(id, data)
      
      // 如果在线，尝试同步到服务器
      if (networkService.isOnline()) {
        try {
          const serverResponse = await todoApi.updateTodo(id, data)
          const serverTodo = serverResponse.data.data!
          
          // 标记为已同步
          await todoLocalRepository.markSynced(id, {
            ...serverTodo,
            localStatus: SyncStatus.SYNCED,
            localUpdatedAt: new Date().toISOString(),
            isLocalOnly: false
          } as LocalTodo)
          
          return serverTodo
          
        } catch (error) {
          console.error('同步更新到服务器失败，将在后台重试:', error)
        }
      }
      
      return this.localToRemote(localTodo)
      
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
      // 先从本地删除
      await todoLocalRepository.delete(id)
      
      // 如果在线，尝试从服务器删除
      if (networkService.isOnline()) {
        try {
          await todoApi.deleteTodo(id)
          // 删除成功，清理离线操作队列中的相关记录
          // TODO: 实现队列清理逻辑
          
        } catch (error) {
          console.error('从服务器删除失败，将在后台重试:', error)
        }
      }
      
    } catch (error) {
      console.error('删除待办事项失败:', error)
      throw error
    }
  }

  /**
   * 切换待办事项状态
   */
  async toggle(id: string): Promise<Todo> {
    try {
      // 先更新本地状态
      const localTodo = await todoLocalRepository.toggle(id)
      
      // 如果在线，尝试同步到服务器
      if (networkService.isOnline()) {
        try {
          const serverResponse = await todoApi.toggleTodo(id)
          const serverTodo = serverResponse.data.data!
          
          // 标记为已同步
          await todoLocalRepository.markSynced(id, {
            ...serverTodo,
            localStatus: SyncStatus.SYNCED,
            localUpdatedAt: new Date().toISOString(),
            isLocalOnly: false
          } as LocalTodo)
          
          return serverTodo
          
        } catch (error) {
          console.error('同步状态切换到服务器失败，将在后台重试:', error)
        }
      }
      
      return this.localToRemote(localTodo)
      
    } catch (error) {
      console.error('切换待办事项状态失败:', error)
      throw error
    }
  }

  /**
   * 获取统计数据
   */
  async getStats(): Promise<any> {
    try {
      // 从本地计算统计
      const todos = await todoLocalRepository.findAll()
      
      const stats = {
        total: todos.length,
        completed: todos.filter(t => t.status === 'COMPLETED').length,
        pending: todos.filter(t => t.status === 'PENDING').length,
        overdue: 0, // TODO: 实现过期逻辑
        todayDue: 0 // TODO: 实现今日到期逻辑
      }
      
      // 如果在线，尝试获取服务器统计进行对比
      if (networkService.isOnline()) {
        try {
          const serverResponse = await todoApi.getStats()
          // TODO: 可以用服务器数据进行校验或合并
        } catch (error) {
          console.error('获取服务器统计失败:', error)
        }
      }
      
      return stats
      
    } catch (error) {
      console.error('获取统计数据失败:', error)
      throw error
    }
  }

  /**
   * 后台同步
   */
  private async backgroundSync(filters?: TodoFilters, options?: QueryOptions): Promise<void> {
    try {
      const serverResponse = await todoApi.getTodos({
        ...filters,
        page: options?.pagination?.page || 0,
        size: options?.pagination?.size || 20
      })
      
      const serverTodos = serverResponse.data.data!.content
      
      // 将服务器数据缓存到本地
      const localTodos = serverTodos.map(todo => ({
        ...todo,
        localStatus: SyncStatus.SYNCED,
        localUpdatedAt: new Date().toISOString(),
        isLocalOnly: false
      } as LocalTodo))
      
      await todoLocalRepository.cacheServerData(localTodos)
      
    } catch (error) {
      console.error('后台同步失败:', error)
    }
  }

  /**
   * 判断是否需要从服务器刷新数据
   */
  private shouldRefreshFromServer(localTodo: LocalTodo): boolean {
    // 如果是纯本地数据，不需要刷新
    if (localTodo.isLocalOnly) return false
    
    // 如果数据超过5分钟，尝试刷新
    const fiveMinutesAgo = Date.now() - (5 * 60 * 1000)
    const lastUpdate = new Date(localTodo.localUpdatedAt).getTime()
    
    return lastUpdate < fiveMinutesAgo
  }

  /**
   * 转换本地数据格式为远程格式
   */
  private localToRemote(localTodo: LocalTodo): Todo {
    const { localStatus, localUpdatedAt, isLocalOnly, conflictVersion, ...remoteTodo } = localTodo
    return remoteTodo as Todo
  }
}

/**
 * Category Repository适配器 - 离线优先
 */
export class CategoryRepositoryAdapter {
  
  /**
   * 创建分类（离线优先）
   */
  async create(data: CreateCategoryRequest): Promise<Category> {
    try {
      // 总是先保存到本地
      const localCategory = await categoryLocalRepository.create(data)
      
      // 如果在线，尝试立即同步到服务器
      if (networkService.isOnline()) {
        try {
          const serverResponse = await categoryApi.createCategory(data)
          const serverCategory = serverResponse.data.data!
          
          // 更新本地数据为服务器返回的数据
          await categoryLocalRepository.markSynced(localCategory.id, {
            ...serverCategory,
            localStatus: SyncStatus.SYNCED,
            localUpdatedAt: new Date().toISOString(),
            isLocalOnly: false
          } as LocalCategory)
          
          return serverCategory
          
        } catch (error) {
          console.error('同步到服务器失败，将在后台重试:', error)
        }
      }
      
      // 返回本地创建的数据（移除本地特有字段）
      return this.localToRemote(localCategory)
      
    } catch (error) {
      console.error('创建分类失败:', error)
      throw error  
    }
  }

  /**
   * 获取分类列表
   */
  async findAll(): Promise<Category[]> {
    try {
      // 优先从本地获取
      const localCategories = await categoryLocalRepository.findAll()
      
      // 如果在线，后台同步服务器数据
      if (networkService.isOnline()) {
        this.backgroundSyncCategories().catch(error => {
          console.error('分类后台同步失败:', error)
        })
      }
      
      return localCategories.map(category => this.localToRemote(category))
      
    } catch (error) {
      console.error('获取分类列表失败:', error)
      throw error
    }
  }

  /**
   * 更新分类
   */
  async update(id: string, data: UpdateCategoryRequest): Promise<Category> {
    try {
      // 先更新本地数据
      const localCategory = await categoryLocalRepository.update(id, data)
      
      // 如果在线，尝试同步到服务器
      if (networkService.isOnline()) {
        try {
          const serverResponse = await categoryApi.updateCategory(id, data)
          const serverCategory = serverResponse.data.data!
          
          // 标记为已同步
          await categoryLocalRepository.markSynced(id, {
            ...serverCategory,
            localStatus: SyncStatus.SYNCED,
            localUpdatedAt: new Date().toISOString(),
            isLocalOnly: false
          } as LocalCategory)
          
          return serverCategory
          
        } catch (error) {
          console.error('同步更新到服务器失败，将在后台重试:', error)
        }
      }
      
      return this.localToRemote(localCategory)
      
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
      // 先从本地删除
      await categoryLocalRepository.delete(id)
      
      // 如果在线，尝试从服务器删除
      if (networkService.isOnline()) {
        try {
          await categoryApi.deleteCategory(id)
          
        } catch (error) {
          console.error('从服务器删除失败，将在后台重试:', error)
        }
      }
      
    } catch (error) {
      console.error('删除分类失败:', error)
      throw error
    }
  }

  /**
   * 根据ID获取分类
   */
  async findById(id: string): Promise<Category | null> {
    try {
      const localCategory = await categoryLocalRepository.findById(id)
      
      if (localCategory) {
        return this.localToRemote(localCategory)
      }
      
      // 本地没有数据且在线时，尝试从服务器获取
      if (networkService.isOnline()) {
        try {
          const serverResponse = await categoryApi.getCategoryById(id)
          const serverCategory = serverResponse.data.data!
          
          // 缓存到本地
          await categoryLocalRepository.cacheServerData([{
            ...serverCategory,
            localStatus: SyncStatus.SYNCED,
            localUpdatedAt: new Date().toISOString(),
            isLocalOnly: false
          } as LocalCategory])
          
          return serverCategory
          
        } catch (error) {
          console.error('从服务器获取分类失败:', error)
        }
      }
      
      return null
      
    } catch (error) {
      console.error('获取分类失败:', error)
      throw error
    }
  }

  /**
   * 后台同步分类
   */
  private async backgroundSyncCategories(): Promise<void> {
    try {
      const serverResponse = await categoryApi.getCategories()
      const serverCategories = serverResponse.data.data!
      
      // 将服务器数据缓存到本地
      const localCategories = serverCategories.map(category => ({
        ...category,
        localStatus: SyncStatus.SYNCED,
        localUpdatedAt: new Date().toISOString(),
        isLocalOnly: false
      } as LocalCategory))
      
      await categoryLocalRepository.cacheServerData(localCategories)
      
    } catch (error) {
      console.error('分类后台同步失败:', error)
    }
  }

  /**
   * 转换本地数据格式为远程格式
   */
  private localToRemote(localCategory: LocalCategory): Category {
    const { localStatus, localUpdatedAt, isLocalOnly, conflictVersion, ...remoteCategory } = localCategory
    return remoteCategory as Category
  }
}

// 创建全局适配器实例
export const todoRepository = new TodoRepositoryAdapter()
export const categoryRepository = new CategoryRepositoryAdapter()

// 启动离线队列自动处理
offlineQueueManager.startAutoProcessing()