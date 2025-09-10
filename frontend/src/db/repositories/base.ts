/**
 * Repository基础接口定义
 */

import type { TodoFilters } from '@/types/todo'

// 基础Repository接口
export interface BaseRepository<T, CreateDto, UpdateDto> {
  // 基础CRUD操作
  create(data: CreateDto): Promise<T>
  findById(id: string): Promise<T | null>
  findAll(filters?: any): Promise<T[]>
  update(id: string, data: UpdateDto): Promise<T>
  delete(id: string): Promise<void>
  
  // 批量操作
  createMany(data: CreateDto[]): Promise<T[]>
  updateMany(updates: Array<{ id: string; data: UpdateDto }>): Promise<T[]>
  deleteMany(ids: string[]): Promise<void>
  
  // 查询操作
  count(filters?: any): Promise<number>
  exists(id: string): Promise<boolean>
}

// 分页参数
export interface PaginationOptions {
  page?: number
  size?: number
  offset?: number
  limit?: number
}

// 排序参数
export interface SortOptions {
  field: string
  direction: 'asc' | 'desc'
}

// 查询选项
export interface QueryOptions {
  pagination?: PaginationOptions
  sort?: SortOptions[]
  filters?: any
}

// 分页结果
export interface PaginatedResult<T> {
  data: T[]
  total: number
  page: number
  size: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

// 同步Repository接口
export interface SyncRepository<T> {
  // 获取待同步数据
  getPendingSync(): Promise<T[]>
  
  // 标记为已同步
  markSynced(id: string, serverData?: T): Promise<void>
  
  // 标记同步失败
  markSyncFailed(id: string, error: string): Promise<void>
  
  // 检测冲突
  detectConflicts(): Promise<T[]>
  
  // 解决冲突
  resolveConflict(id: string, resolution: 'local' | 'server' | 'merge', mergedData?: T): Promise<void>
}

// 离线Repository接口 
export interface OfflineRepository<T, CreateDto, UpdateDto> extends BaseRepository<T, CreateDto, UpdateDto> {
  // 离线状态检查
  isOffline(): boolean
  
  // 获取本地数据
  getLocalData(options?: QueryOptions): Promise<PaginatedResult<T>>
  
  // 缓存服务器数据
  cacheServerData(data: T[]): Promise<void>
  
  // 清除缓存
  clearCache(): Promise<void>
  
  // 获取缓存统计
  getCacheStats(): Promise<{
    totalItems: number
    lastUpdated: number
    cacheSize: number
  }>
}