/**
 * 同步相关类型定义
 */

import type { Todo } from './todo'
import type { Category } from './category'
import type { OfflineOperation, SyncStatus } from './local'

// 同步策略
export enum SyncStrategy {
  /** 最后写入获胜 */
  LAST_WRITE_WINS = 'LAST_WRITE_WINS',
  /** 用户手动选择 */
  USER_CHOICE = 'USER_CHOICE',
  /** 智能合并 */
  SMART_MERGE = 'SMART_MERGE',
  /** 服务端优先 */
  SERVER_AUTHORITATIVE = 'SERVER_AUTHORITATIVE'
}

// 冲突类型
export enum ConflictType {
  /** 修改冲突 */
  MODIFY_CONFLICT = 'MODIFY_CONFLICT',
  /** 删除冲突 */
  DELETE_CONFLICT = 'DELETE_CONFLICT',
  /** 创建冲突 */
  CREATE_CONFLICT = 'CREATE_CONFLICT'
}

// 同步请求
export interface SyncRequest {
  /** 最后同步时间戳 */
  lastSyncTime: number
  /** 待同步操作 */
  operations: OfflineOperation[]
  /** 设备ID */
  deviceId: string
  /** 客户端版本 */
  clientVersion: string
  /** 页面大小 */
  pageSize?: number
  /** 页码 */
  page?: number
}

// 数据更新
export interface DataUpdate {
  id: string
  type: 'task' | 'category'
  operation: 'CREATE' | 'UPDATE' | 'DELETE'
  data: any
  version: number
  timestamp: number
  userId: string
}

// 冲突项
export interface ConflictItem {
  id: string
  entityType: 'task' | 'category'
  entityId: string
  conflictType: ConflictType
  localData: any
  remoteData: any
  localVersion: number
  remoteVersion: number
  timestamp: number
  description: string
}

// 同步响应
export interface SyncResponse {
  /** 数据更新 */
  updates: DataUpdate[]
  /** 冲突项 */
  conflicts: ConflictItem[]
  /** 服务端当前时间 */
  serverTime: number
  /** 本次同步ID */
  syncId: string
  /** 是否还有更多数据 */
  hasMore: boolean
  /** 下一页页码 */
  nextPage?: number
  /** 同步统计 */
  stats: {
    updatesCount: number
    conflictsCount: number
    processedOperations: number
  }
}

// 冲突解决结果
export interface ConflictResolution {
  conflictId: string
  strategy: SyncStrategy
  selectedData: any
  mergedData?: any
  timestamp: number
}

// 同步进度
export interface SyncProgress {
  /** 同步ID */
  syncId: string
  /** 当前阶段 */
  phase: 'uploading' | 'downloading' | 'resolving_conflicts' | 'completing'
  /** 进度百分比 0-100 */
  progress: number
  /** 当前操作描述 */
  currentOperation: string
  /** 已处理数量 */
  processed: number
  /** 总数量 */
  total: number
  /** 开始时间 */
  startTime: number
  /** 预计剩余时间（毫秒） */
  estimatedTimeRemaining?: number
}

// 同步状态
export interface SyncState {
  /** 是否正在同步 */
  isSyncing: boolean
  /** 最后同步时间 */
  lastSyncTime: number
  /** 最后同步结果 */
  lastSyncResult?: 'success' | 'partial' | 'failed'
  /** 待处理冲突数 */
  pendingConflicts: number
  /** 待同步操作数 */
  pendingOperations: number
  /** 同步进度 */
  progress?: SyncProgress
  /** 错误信息 */
  error?: string
}

// 同步配置
export interface SyncConfig {
  /** 自动同步间隔（毫秒） */
  autoSyncInterval: number
  /** 是否启用自动同步 */
  enableAutoSync: boolean
  /** 批量同步大小 */
  batchSize: number
  /** 最大重试次数 */
  maxRetries: number
  /** 默认冲突解决策略 */
  defaultConflictStrategy: SyncStrategy
  /** 网络超时时间（毫秒） */
  networkTimeout: number
  /** 是否在WiFi下才自动同步 */
  wifiOnlySync: boolean
}

// WebSocket 消息类型
export enum WebSocketMessageType {
  /** 数据变更通知 */
  DATA_CHANGE = 'DATA_CHANGE',
  /** 同步请求 */
  SYNC_REQUEST = 'SYNC_REQUEST',
  /** 同步响应 */
  SYNC_RESPONSE = 'SYNC_RESPONSE',
  /** 冲突通知 */
  CONFLICT_NOTIFICATION = 'CONFLICT_NOTIFICATION',
  /** 连接状态 */
  CONNECTION_STATUS = 'CONNECTION_STATUS',
  /** 心跳 */
  HEARTBEAT = 'HEARTBEAT'
}

// WebSocket 消息
export interface WebSocketMessage {
  type: WebSocketMessageType
  data: any
  timestamp: number
  messageId: string
  userId: string
}

// 数据变更通知
export interface DataChangeNotification {
  entityType: 'task' | 'category'
  entityId: string
  operation: 'CREATE' | 'UPDATE' | 'DELETE'
  data: any
  version: number
  timestamp: number
  userId: string
  deviceId: string
}

// 同步性能统计
export interface SyncPerformanceStats {
  /** 平均同步时间（毫秒） */
  averageSyncTime: number
  /** 成功率 */
  successRate: number
  /** 最近10次同步时间 */
  recentSyncTimes: number[]
  /** 数据传输量统计 */
  dataTransfer: {
    uploaded: number
    downloaded: number
  }
  /** 冲突统计 */
  conflicts: {
    total: number
    resolved: number
    pending: number
  }
}