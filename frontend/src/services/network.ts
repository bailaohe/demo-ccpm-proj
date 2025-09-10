/**
 * 网络状态检测和管理服务
 */

import type { NetworkStatus } from '@/types/local'

export class NetworkService {
  private status: NetworkStatus = {
    isOnline: navigator.onLine,
    lastOnlineTime: navigator.onLine ? Date.now() : 0
  }
  
  private listeners: Array<(status: NetworkStatus) => void> = []
  private checkInterval: number | null = null
  private checkUrl = '/api/ping' // 健康检查端点
  
  constructor() {
    this.init()
  }

  /**
   * 初始化网络状态监听
   */
  private init(): void {
    // 监听浏览器网络事件
    window.addEventListener('online', this.handleOnline.bind(this))
    window.addEventListener('offline', this.handleOffline.bind(this))
    
    // 定期检查网络连接质量
    this.startPeriodicCheck()
  }

  /**
   * 处理上线事件
   */
  private handleOnline(): void {
    console.log('浏览器网络状态：在线')
    this.updateStatus({
      isOnline: true,
      lastOnlineTime: Date.now()
    })
  }

  /**
   * 处理离线事件
   */
  private handleOffline(): void {
    console.log('浏览器网络状态：离线')
    this.updateStatus({
      isOnline: false,
      lastOnlineTime: this.status.lastOnlineTime
    })
  }

  /**
   * 更新网络状态
   */
  private updateStatus(newStatus: Partial<NetworkStatus>): void {
    const oldStatus = { ...this.status }
    this.status = { ...this.status, ...newStatus }
    
    // 状态发生变化时通知监听器
    if (oldStatus.isOnline !== this.status.isOnline) {
      this.notifyListeners()
      
      if (this.status.isOnline) {
        console.log('网络已连接')
      } else {
        console.log('网络已断开')
      }
    }
  }

  /**
   * 通知所有监听器
   */
  private notifyListeners(): void {
    for (const listener of this.listeners) {
      try {
        listener({ ...this.status })
      } catch (error) {
        console.error('网络状态监听器执行失败:', error)
      }
    }
  }

  /**
   * 开始定期检查
   */
  private startPeriodicCheck(): void {
    // 每30秒检查一次网络连接
    this.checkInterval = setInterval(() => {
      this.checkNetworkConnection()
    }, 30000)
  }

  /**
   * 停止定期检查
   */
  private stopPeriodicCheck(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval)
      this.checkInterval = null
    }
  }

  /**
   * 检查网络连接
   */
  private async checkNetworkConnection(): Promise<void> {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000) // 5秒超时
      
      const response = await fetch(this.checkUrl, {
        method: 'HEAD',
        cache: 'no-cache',
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      
      const isOnline = response.ok
      const connectionType = this.getConnectionType()
      
      this.updateStatus({
        isOnline,
        connectionType,
        lastOnlineTime: isOnline ? Date.now() : this.status.lastOnlineTime
      })
      
    } catch (error) {
      console.log('网络连接检查失败:', error)
      this.updateStatus({
        isOnline: false,
        connectionType: 'unknown'
      })
    }
  }

  /**
   * 获取连接类型
   */
  private getConnectionType(): string {
    const connection = (navigator as any).connection 
      || (navigator as any).mozConnection 
      || (navigator as any).webkitConnection
      
    if (connection) {
      return connection.effectiveType || connection.type || 'unknown'
    }
    
    return 'unknown'
  }

  /**
   * 获取当前网络状态
   */
  getStatus(): NetworkStatus {
    return { ...this.status }
  }

  /**
   * 检查是否在线
   */
  isOnline(): boolean {
    return this.status.isOnline
  }

  /**
   * 检查是否离线
   */
  isOffline(): boolean {
    return !this.status.isOnline
  }

  /**
   * 获取离线时长（毫秒）
   */
  getOfflineDuration(): number {
    if (this.status.isOnline) return 0
    return Date.now() - this.status.lastOnlineTime
  }

  /**
   * 添加状态监听器
   */
  addListener(listener: (status: NetworkStatus) => void): () => void {
    this.listeners.push(listener)
    
    // 返回取消监听的函数
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  }

  /**
   * 移除状态监听器
   */
  removeListener(listener: (status: NetworkStatus) => void): void {
    const index = this.listeners.indexOf(listener)
    if (index > -1) {
      this.listeners.splice(index, 1)
    }
  }

  /**
   * 清除所有监听器
   */
  clearListeners(): void {
    this.listeners = []
  }

  /**
   * 手动触发网络状态检查
   */
  async checkStatus(): Promise<NetworkStatus> {
    await this.checkNetworkConnection()
    return this.getStatus()
  }

  /**
   * 等待网络连接
   */
  async waitForConnection(timeout = 30000): Promise<boolean> {
    if (this.isOnline()) return true
    
    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        removeListener()
        resolve(false)
      }, timeout)
      
      const removeListener = this.addListener((status) => {
        if (status.isOnline) {
          clearTimeout(timeoutId)
          removeListener()
          resolve(true)
        }
      })
    })
  }

  /**
   * 测试网络延迟
   */
  async measureLatency(): Promise<number> {
    if (!this.isOnline()) return -1
    
    try {
      const start = performance.now()
      
      await fetch(this.checkUrl, {
        method: 'HEAD',
        cache: 'no-cache'
      })
      
      const end = performance.now()
      return Math.round(end - start)
      
    } catch (error) {
      console.error('测量网络延迟失败:', error)
      return -1
    }
  }

  /**
   * 获取网络质量评估
   */
  async getNetworkQuality(): Promise<{
    status: 'excellent' | 'good' | 'poor' | 'offline'
    latency: number
    description: string
  }> {
    if (!this.isOnline()) {
      return {
        status: 'offline',
        latency: -1,
        description: '网络已断开'
      }
    }
    
    const latency = await this.measureLatency()
    
    if (latency === -1) {
      return {
        status: 'offline',
        latency: -1,
        description: '网络连接失败'
      }
    }
    
    if (latency < 100) {
      return {
        status: 'excellent',
        latency,
        description: '网络连接优秀'
      }
    }
    
    if (latency < 300) {
      return {
        status: 'good',
        latency,
        description: '网络连接良好'
      }
    }
    
    return {
      status: 'poor',
      latency,
      description: '网络连接较差'
    }
  }

  /**
   * 设置检查URL
   */
  setCheckUrl(url: string): void {
    this.checkUrl = url
  }

  /**
   * 销毁服务
   */
  destroy(): void {
    window.removeEventListener('online', this.handleOnline.bind(this))
    window.removeEventListener('offline', this.handleOffline.bind(this))
    
    this.stopPeriodicCheck()
    this.clearListeners()
  }

  /**
   * 获取网络统计信息
   */
  getNetworkStats(): {
    currentStatus: NetworkStatus
    totalOnlineTime: number
    totalOfflineTime: number
    connectionChanges: number
  } {
    // 这里可以扩展统计功能
    return {
      currentStatus: this.getStatus(),
      totalOnlineTime: 0, // TODO: 实现统计逻辑
      totalOfflineTime: 0, // TODO: 实现统计逻辑
      connectionChanges: 0 // TODO: 实现统计逻辑
    }
  }
}

// 创建全局网络服务实例
export const networkService = new NetworkService()

// Vue 组合式函数
export function useNetwork() {
  const { ref, onMounted, onUnmounted } = require('vue')
  
  const status = ref<NetworkStatus>(networkService.getStatus())
  
  let removeListener: (() => void) | null = null
  
  onMounted(() => {
    removeListener = networkService.addListener((newStatus) => {
      status.value = newStatus
    })
  })
  
  onUnmounted(() => {
    if (removeListener) {
      removeListener()
    }
  })
  
  return {
    status,
    isOnline: () => networkService.isOnline(),
    isOffline: () => networkService.isOffline(),
    checkStatus: () => networkService.checkStatus(),
    waitForConnection: (timeout?: number) => networkService.waitForConnection(timeout),
    measureLatency: () => networkService.measureLatency(),
    getNetworkQuality: () => networkService.getNetworkQuality()
  }
}