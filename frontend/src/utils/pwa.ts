import { Workbox } from 'workbox-window'

export interface PWAManager {
  register(): Promise<void>
  update(): Promise<void>
  checkForUpdate(): Promise<void>
  onUpdateAvailable(callback: (event: Event) => void): void
  onUpdateReady(callback: (event: Event) => void): void
  showUpdatePrompt(): Promise<boolean>
}

export class PWAService implements PWAManager {
  private wb: Workbox | null = null
  private updateAvailableCallbacks: Array<(event: Event) => void> = []
  private updateReadyCallbacks: Array<(event: Event) => void> = []

  constructor() {
    // 检查 Service Worker 支持
    if ('serviceWorker' in navigator) {
      this.wb = new Workbox('/sw.js')
      this.setupEventListeners()
    }
  }

  private setupEventListeners() {
    if (!this.wb) return

    // 监听更新可用事件
    this.wb.addEventListener('waiting', (event) => {
      console.log('新的Service Worker正在等待激活')
      this.updateAvailableCallbacks.forEach(callback => callback(event))
    })

    // 监听更新就绪事件
    this.wb.addEventListener('controlling', (event) => {
      console.log('新的Service Worker已激活')
      this.updateReadyCallbacks.forEach(callback => callback(event))
      // 刷新页面以使用新的Service Worker
      window.location.reload()
    })

    // 监听安装成功事件
    this.wb.addEventListener('installed', (event) => {
      console.log('Service Worker安装成功')
      if (event.isUpdate) {
        console.log('检测到应用更新')
      } else {
        console.log('应用已缓存并可离线使用')
      }
    })
  }

  async register(): Promise<void> {
    if (!this.wb) {
      console.warn('Service Worker不被支持')
      return
    }

    try {
      const registration = await this.wb.register()
      console.log('Service Worker注册成功:', registration)
    } catch (error) {
      console.error('Service Worker注册失败:', error)
    }
  }

  async update(): Promise<void> {
    if (!this.wb) return

    try {
      await this.wb.messageSkipWaiting()
    } catch (error) {
      console.error('更新Service Worker失败:', error)
    }
  }

  async checkForUpdate(): Promise<void> {
    if (!this.wb || !('serviceWorker' in navigator)) return

    try {
      const registration = await navigator.serviceWorker.getRegistration()
      if (registration) {
        await registration.update()
      }
    } catch (error) {
      console.error('检查更新失败:', error)
    }
  }

  onUpdateAvailable(callback: (event: Event) => void): void {
    this.updateAvailableCallbacks.push(callback)
  }

  onUpdateReady(callback: (event: Event) => void): void {
    this.updateReadyCallbacks.push(callback)
  }

  async showUpdatePrompt(): Promise<boolean> {
    return new Promise((resolve) => {
      // 这里可以显示一个更新提示对话框
      // 现在简单用confirm，实际项目中应该用自定义UI组件
      const shouldUpdate = confirm('发现新版本，是否立即更新？')
      resolve(shouldUpdate)
    })
  }
}

// 全局PWA服务实例
export const pwaService = new PWAService()