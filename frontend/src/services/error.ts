/**
 * 错误处理和用户提示服务
 */

import type { NetworkStatus } from '@/types/local'

// 错误类型枚举
export enum ErrorType {
  NETWORK = 'NETWORK',
  STORAGE = 'STORAGE', 
  SYNC = 'SYNC',
  VALIDATION = 'VALIDATION',
  PERMISSION = 'PERMISSION',
  UNKNOWN = 'UNKNOWN'
}

// 错误级别
export enum ErrorLevel {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL'
}

// 错误信息接口
export interface AppError {
  id: string
  type: ErrorType
  level: ErrorLevel
  message: string
  description?: string
  timestamp: number
  context?: any
  resolved?: boolean
  actions?: ErrorAction[]
}

// 错误处理动作
export interface ErrorAction {
  label: string
  action: () => void | Promise<void>
  style?: 'primary' | 'secondary' | 'danger'
}

// 提示消息接口
export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
  persistent?: boolean
  actions?: ErrorAction[]
}

class ErrorHandlingService {
  private errors: Map<string, AppError> = new Map()
  private toasts: Map<string, ToastMessage> = new Map()
  private listeners: Array<(errors: AppError[]) => void> = []
  private toastListeners: Array<(toasts: ToastMessage[]) => void> = []
  
  /**
   * 处理错误
   */
  handleError(error: any, context?: any): string {
    const appError = this.createAppError(error, context)
    this.errors.set(appError.id, appError)
    
    // 根据错误级别决定处理方式
    switch (appError.level) {
      case ErrorLevel.INFO:
        this.showToast({
          type: 'info',
          title: appError.message,
          message: appError.description,
          duration: 3000
        })
        break
        
      case ErrorLevel.WARNING:
        this.showToast({
          type: 'warning',
          title: appError.message,
          message: appError.description,
          duration: 5000
        })
        break
        
      case ErrorLevel.ERROR:
        this.showToast({
          type: 'error',
          title: appError.message,
          message: appError.description,
          duration: 8000,
          actions: appError.actions
        })
        break
        
      case ErrorLevel.CRITICAL:
        this.showToast({
          type: 'error',
          title: appError.message,
          message: appError.description,
          persistent: true,
          actions: appError.actions
        })
        break
    }
    
    this.notifyErrorListeners()
    console.error('应用错误:', appError)
    
    return appError.id
  }

  /**
   * 创建应用错误对象
   */
  private createAppError(error: any, context?: any): AppError {
    const id = this.generateId()
    const timestamp = Date.now()
    
    // 解析错误类型和消息
    let type = ErrorType.UNKNOWN
    let level = ErrorLevel.ERROR
    let message = '未知错误'
    let description = ''
    let actions: ErrorAction[] = []
    
    if (error instanceof Error) {
      message = error.message
      
      // 根据错误消息判断类型
      if (error.message.includes('网络') || error.message.includes('fetch')) {
        type = ErrorType.NETWORK
        message = '网络连接失败'
        description = '请检查网络连接后重试'
        level = ErrorLevel.WARNING
        
        actions = [{
          label: '重试',
          action: async () => {
            // TODO: 实现重试逻辑
            this.resolveError(id)
          }
        }]
      } else if (error.message.includes('IndexedDB') || error.message.includes('存储')) {
        type = ErrorType.STORAGE
        message = '本地存储失败'
        description = '数据可能无法保存，请尝试清理浏览器缓存'
        level = ErrorLevel.ERROR
        
        actions = [{
          label: '清理缓存',
          action: async () => {
            // TODO: 实现缓存清理
            this.resolveError(id)
          }
        }]
      } else if (error.message.includes('同步')) {
        type = ErrorType.SYNC
        message = '数据同步失败'
        description = '本地数据已保存，将在网络恢复后自动同步'
        level = ErrorLevel.WARNING
      }
    }
    
    // 处理特定的上下文错误
    if (context?.operation === 'create' && type === ErrorType.NETWORK) {
      message = '创建失败'
      description = '数据已保存到本地，网络恢复后将自动同步'
      level = ErrorLevel.INFO
    }
    
    return {
      id,
      type,
      level,
      message,
      description,
      timestamp,
      context,
      resolved: false,
      actions
    }
  }

  /**
   * 显示Toast提示
   */
  showToast(toast: Omit<ToastMessage, 'id'>): string {
    const id = this.generateId()
    const message: ToastMessage = {
      id,
      ...toast
    }
    
    this.toasts.set(id, message)
    this.notifyToastListeners()
    
    // 自动移除非持久化消息
    if (!message.persistent && message.duration) {
      setTimeout(() => {
        this.removeToast(id)
      }, message.duration)
    }
    
    return id
  }

  /**
   * 显示成功提示
   */
  showSuccess(title: string, message?: string, duration = 3000): string {
    return this.showToast({
      type: 'success',
      title,
      message,
      duration
    })
  }

  /**
   * 显示警告提示
   */
  showWarning(title: string, message?: string, duration = 5000): string {
    return this.showToast({
      type: 'warning',
      title,
      message,
      duration
    })
  }

  /**
   * 显示信息提示
   */
  showInfo(title: string, message?: string, duration = 3000): string {
    return this.showToast({
      type: 'info',
      title,
      message,
      duration
    })
  }

  /**
   * 处理网络状态变化
   */
  handleNetworkStatusChange(status: NetworkStatus): void {
    if (status.isOnline) {
      this.showSuccess('网络已连接', '正在同步离线数据...')
      
      // 清理网络相关的错误
      for (const [id, error] of this.errors) {
        if (error.type === ErrorType.NETWORK && !error.resolved) {
          this.resolveError(id)
        }
      }
    } else {
      this.showWarning('网络已断开', '应用将在离线模式下运行')
    }
  }

  /**
   * 处理同步状态
   */
  handleSyncStatus(pendingCount: number, failedCount: number): void {
    if (pendingCount > 0) {
      this.showInfo(`数据同步中`, `${pendingCount} 个操作等待同步`)
    }
    
    if (failedCount > 0) {
      this.showWarning(`同步失败`, `${failedCount} 个操作同步失败，将自动重试`)
    }
  }

  /**
   * 处理存储空间警告
   */
  handleStorageWarning(usedPercent: number): void {
    if (usedPercent > 80) {
      this.showWarning(
        '存储空间不足', 
        `已使用 ${usedPercent}% 的本地存储空间，建议清理数据`,
        0,
        [{
          label: '清理数据',
          action: async () => {
            // TODO: 实现数据清理
          }
        }]
      )
    }
  }

  /**
   * 解决错误
   */
  resolveError(errorId: string): void {
    const error = this.errors.get(errorId)
    if (error) {
      error.resolved = true
      this.notifyErrorListeners()
    }
  }

  /**
   * 移除Toast
   */
  removeToast(toastId: string): void {
    this.toasts.delete(toastId)
    this.notifyToastListeners()
  }

  /**
   * 获取所有错误
   */
  getErrors(): AppError[] {
    return Array.from(this.errors.values())
  }

  /**
   * 获取未解决的错误
   */
  getUnresolvedErrors(): AppError[] {
    return Array.from(this.errors.values()).filter(error => !error.resolved)
  }

  /**
   * 获取所有Toast
   */
  getToasts(): ToastMessage[] {
    return Array.from(this.toasts.values())
  }

  /**
   * 清理已解决的错误
   */
  clearResolvedErrors(): void {
    for (const [id, error] of this.errors) {
      if (error.resolved) {
        this.errors.delete(id)
      }
    }
    this.notifyErrorListeners()
  }

  /**
   * 清理所有错误
   */
  clearAllErrors(): void {
    this.errors.clear()
    this.notifyErrorListeners()
  }

  /**
   * 清理所有Toast
   */
  clearAllToasts(): void {
    this.toasts.clear()
    this.notifyToastListeners()
  }

  /**
   * 添加错误监听器
   */
  addErrorListener(listener: (errors: AppError[]) => void): () => void {
    this.listeners.push(listener)
    
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  }

  /**
   * 添加Toast监听器
   */
  addToastListener(listener: (toasts: ToastMessage[]) => void): () => void {
    this.toastListeners.push(listener)
    
    return () => {
      const index = this.toastListeners.indexOf(listener)
      if (index > -1) {
        this.toastListeners.splice(index, 1)
      }
    }
  }

  /**
   * 通知错误监听器
   */
  private notifyErrorListeners(): void {
    const errors = this.getErrors()
    for (const listener of this.listeners) {
      try {
        listener(errors)
      } catch (error) {
        console.error('错误监听器执行失败:', error)
      }
    }
  }

  /**
   * 通知Toast监听器
   */
  private notifyToastListeners(): void {
    const toasts = this.getToasts()
    for (const listener of this.toastListeners) {
      try {
        listener(toasts)
      } catch (error) {
        console.error('Toast监听器执行失败:', error)
      }
    }
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
  }

  /**
   * 获取错误统计
   */
  getErrorStats(): {
    total: number
    unresolved: number
    byType: Record<ErrorType, number>
    byLevel: Record<ErrorLevel, number>
  } {
    const errors = this.getErrors()
    const unresolved = this.getUnresolvedErrors()
    
    const byType: Record<ErrorType, number> = {
      [ErrorType.NETWORK]: 0,
      [ErrorType.STORAGE]: 0,
      [ErrorType.SYNC]: 0,
      [ErrorType.VALIDATION]: 0,
      [ErrorType.PERMISSION]: 0,
      [ErrorType.UNKNOWN]: 0
    }
    
    const byLevel: Record<ErrorLevel, number> = {
      [ErrorLevel.INFO]: 0,
      [ErrorLevel.WARNING]: 0,
      [ErrorLevel.ERROR]: 0,
      [ErrorLevel.CRITICAL]: 0
    }
    
    for (const error of errors) {
      byType[error.type]++
      byLevel[error.level]++
    }
    
    return {
      total: errors.length,
      unresolved: unresolved.length,
      byType,
      byLevel
    }
  }
}

// 创建全局错误处理服务实例
export const errorService = new ErrorHandlingService()

// Vue 组合式函数
export function useErrorHandling() {
  const { ref, onMounted, onUnmounted } = require('vue')
  
  const errors = ref<AppError[]>([])
  const toasts = ref<ToastMessage[]>([])
  
  let removeErrorListener: (() => void) | null = null
  let removeToastListener: (() => void) | null = null
  
  onMounted(() => {
    removeErrorListener = errorService.addErrorListener((newErrors) => {
      errors.value = newErrors
    })
    
    removeToastListener = errorService.addToastListener((newToasts) => {
      toasts.value = newToasts
    })
    
    // 初始化数据
    errors.value = errorService.getErrors()
    toasts.value = errorService.getToasts()
  })
  
  onUnmounted(() => {
    if (removeErrorListener) removeErrorListener()
    if (removeToastListener) removeToastListener()
  })
  
  return {
    errors,
    toasts,
    handleError: (error: any, context?: any) => errorService.handleError(error, context),
    showSuccess: (title: string, message?: string) => errorService.showSuccess(title, message),
    showWarning: (title: string, message?: string) => errorService.showWarning(title, message),
    showInfo: (title: string, message?: string) => errorService.showInfo(title, message),
    resolveError: (id: string) => errorService.resolveError(id),
    removeToast: (id: string) => errorService.removeToast(id),
    clearAllErrors: () => errorService.clearAllErrors(),
    clearAllToasts: () => errorService.clearAllToasts(),
    getErrorStats: () => errorService.getErrorStats()
  }
}