/**
 * 本地存储相关类型定义
 */

import type { Todo } from './todo'
import type { Category } from './category'

// 操作类型
export enum OfflineOperationType {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE', 
  DELETE = 'DELETE',
  TOGGLE = 'TOGGLE'
}

// 实体类型
export enum OfflineEntityType {
  TODO = 'TODO',
  CATEGORY = 'CATEGORY'
}

// 同步状态
export enum SyncStatus {
  PENDING = 'PENDING',
  SYNCED = 'SYNCED',
  FAILED = 'FAILED',
  CONFLICT = 'CONFLICT'
}

// 本地Todo扩展，包含同步信息
export interface LocalTodo extends Todo {
  // 本地同步状态
  localStatus: SyncStatus
  localUpdatedAt: string
  // 是否为本地创建（未同步到服务器）
  isLocalOnly: boolean
  // 冲突版本号（用于冲突解决）
  conflictVersion?: number
}

// 本地Category扩展
export interface LocalCategory extends Category {
  localStatus: SyncStatus
  localUpdatedAt: string
  isLocalOnly: boolean
  conflictVersion?: number
}

// 离线操作记录
export interface OfflineOperation {
  id: string
  type: OfflineOperationType
  entityType: OfflineEntityType
  entityId: string
  // 操作前的数据（用于回滚）
  beforeData?: any
  // 操作后的数据（用于重放）
  afterData?: any
  // 操作的具体数据（创建/更新的内容）
  operationData?: any
  timestamp: number
  status: SyncStatus
  // 重试次数
  retryCount: number
  // 最大重试次数
  maxRetries: number
  // 错误信息
  error?: string
  // 操作描述（用于用户提示）
  description: string
}

// 同步元数据
export interface SyncMetadata {
  id: 'sync_metadata'
  lastSyncTime: number
  serverVersion: string
  clientVersion: string
  // 最后同步的页数（用于增量同步）
  lastSyncPage: number
  // 同步冲突计数
  conflictCount: number
  // 待同步操作计数
  pendingOperationsCount: number
}

// 数据库版本配置
export interface DatabaseVersion {
  version: number
  description: string
  migrationScript?: (db: any) => Promise<void>
}

// 网络状态
export interface NetworkStatus {
  isOnline: boolean
  lastOnlineTime: number
  connectionType?: string
}

// 本地存储统计
export interface LocalStorageStats {
  todosCount: number
  categoriesCount: number
  pendingOperationsCount: number
  storageUsed: number // bytes
  lastUpdated: number
}