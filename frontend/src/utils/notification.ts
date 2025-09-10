export interface NotificationOptions {
  title: string
  body?: string
  icon?: string
  badge?: string
  tag?: string
  requireInteraction?: boolean
  silent?: boolean
  data?: any
  actions?: NotificationAction[]
}

export interface NotificationManager {
  requestPermission(): Promise<boolean>
  showNotification(options: NotificationOptions): Promise<void>
  scheduleReminder(taskId: string, dueDate: Date, title: string, body?: string): void
  cancelReminder(taskId: string): void
  isSupported(): boolean
  getPermission(): NotificationPermission
}

export class NotificationService implements NotificationManager {
  private scheduledReminders = new Map<string, number>()

  constructor() {
    // 监听通知点击事件
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'NOTIFICATION_CLICK') {
          this.handleNotificationClick(event.data.payload)
        }
      })
    }
  }

  isSupported(): boolean {
    return 'Notification' in window
  }

  getPermission(): NotificationPermission {
    if (!this.isSupported()) return 'denied'
    return Notification.permission
  }

  async requestPermission(): Promise<boolean> {
    if (!this.isSupported()) {
      console.warn('浏览器不支持通知功能')
      return false
    }

    if (this.getPermission() === 'granted') {
      return true
    }

    try {
      const permission = await Notification.requestPermission()
      return permission === 'granted'
    } catch (error) {
      console.error('请求通知权限失败:', error)
      return false
    }
  }

  async showNotification(options: NotificationOptions): Promise<void> {
    if (!this.isSupported() || this.getPermission() !== 'granted') {
      console.warn('无法显示通知：权限被拒绝或不支持')
      return
    }

    try {
      // 如果有Service Worker，使用Service Worker显示通知
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration()
        if (registration) {
          await registration.showNotification(options.title, {
            body: options.body,
            icon: options.icon || '/icons/icon-192x192.png',
            badge: options.badge || '/icons/icon-72x72.png',
            tag: options.tag,
            requireInteraction: options.requireInteraction,
            silent: options.silent,
            data: options.data,
            actions: options.actions?.map(action => ({
              action: action.action,
              title: action.title,
              icon: action.icon
            })) || []
          })
          return
        }
      }

      // 回退到普通通知
      const notification = new Notification(options.title, {
        body: options.body,
        icon: options.icon || '/icons/icon-192x192.png',
        tag: options.tag,
        requireInteraction: options.requireInteraction,
        silent: options.silent,
        data: options.data
      })

      // 添加点击事件处理
      notification.onclick = () => {
        this.handleNotificationClick(options.data)
        notification.close()
      }

    } catch (error) {
      console.error('显示通知失败:', error)
    }
  }

  scheduleReminder(taskId: string, dueDate: Date, title: string, body?: string): void {
    // 取消之前的提醒
    this.cancelReminder(taskId)

    const now = Date.now()
    const reminderTime = dueDate.getTime() - now

    // 如果时间已过期，不设置提醒
    if (reminderTime <= 0) {
      return
    }

    // 设置提醒 - 在到期前15分钟提醒
    const advanceTime = 15 * 60 * 1000 // 15分钟
    const scheduleTime = Math.max(0, reminderTime - advanceTime)

    const timerId = window.setTimeout(() => {
      this.showNotification({
        title: `任务提醒: ${title}`,
        body: body || '任务即将到期，请及时处理',
        tag: `task-reminder-${taskId}`,
        requireInteraction: true,
        data: { type: 'task-reminder', taskId },
        actions: [
          { action: 'complete', title: '标记完成' },
          { action: 'snooze', title: '稍后提醒' },
          { action: 'view', title: '查看详情' }
        ]
      })
      this.scheduledReminders.delete(taskId)
    }, scheduleTime)

    this.scheduledReminders.set(taskId, timerId)
  }

  cancelReminder(taskId: string): void {
    const timerId = this.scheduledReminders.get(taskId)
    if (timerId) {
      clearTimeout(timerId)
      this.scheduledReminders.delete(taskId)
    }
  }

  private handleNotificationClick(data: any): void {
    // 聚焦到应用窗口
    if (window.focus) {
      window.focus()
    }

    // 根据通知数据执行相应操作
    if (data?.type === 'task-reminder' && data.taskId) {
      // 导航到任务详情页面
      const router = document.querySelector('#app')?.__vue__?.$router
      if (router) {
        router.push(`/task/${data.taskId}`)
      }
    }
  }

  // 显示成功通知
  async showSuccess(title: string, body?: string): Promise<void> {
    await this.showNotification({
      title,
      body,
      icon: '/icons/icon-192x192.png',
      tag: 'success',
      silent: false
    })
  }

  // 显示错误通知
  async showError(title: string, body?: string): Promise<void> {
    await this.showNotification({
      title,
      body,
      icon: '/icons/icon-192x192.png',
      tag: 'error',
      requireInteraction: true
    })
  }

  // 显示信息通知
  async showInfo(title: string, body?: string): Promise<void> {
    await this.showNotification({
      title,
      body,
      icon: '/icons/icon-192x192.png',
      tag: 'info'
    })
  }
}

// 全局通知服务实例
export const notificationService = new NotificationService()