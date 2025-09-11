import { Platform, platformDetector } from './platform'
import type { RouteLocationNormalized, Router } from 'vue-router'

/**
 * 页面生命周期钩子
 */
export interface PageLifecycleHooks {
  onLoad?: (query?: Record<string, any>) => void
  onShow?: () => void
  onReady?: () => void
  onHide?: () => void
  onUnload?: () => void
  onPullDownRefresh?: () => void
  onReachBottom?: () => void
  onPageScroll?: (scrollTop: number) => void
  onShareAppMessage?: () => ShareContent
  onShareTimeline?: () => ShareContent
}

/**
 * 分享内容
 */
export interface ShareContent {
  title?: string
  desc?: string
  path?: string
  imageUrl?: string
}

/**
 * 路由配置
 */
export interface RouteConfig {
  path: string
  name?: string
  component: any
  meta?: {
    title?: string
    requiresAuth?: boolean
    keepAlive?: boolean
    tabBar?: boolean
  }
}

/**
 * 导航选项
 */
export interface NavigationOptions {
  url: string
  query?: Record<string, any>
  replace?: boolean
  animate?: boolean
}

/**
 * 统一路由管理器接口
 */
export interface IRouterManager {
  // 路由导航
  push(options: NavigationOptions): Promise<void>
  replace(options: NavigationOptions): Promise<void>
  back(delta?: number): Promise<void>
  
  // 页面管理
  getCurrentPages(): any[]
  getCurrentRoute(): any
  
  // 生命周期管理
  registerPageLifecycle(hooks: PageLifecycleHooks): void
  
  // 标签页管理
  switchTab(url: string): Promise<void>
  
  // 页面栈管理
  reLaunch(url: string): Promise<void>
}

/**
 * H5路由管理器
 */
class H5RouterManager implements IRouterManager {
  private router: Router | null = null
  private lifecycleHooks: PageLifecycleHooks = {}

  constructor(router?: Router) {
    this.router = router || null
  }

  setRouter(router: Router) {
    this.router = router
  }

  async push(options: NavigationOptions): Promise<void> {
    if (!this.router) {
      throw new Error('Router not initialized')
    }

    const { url, query, replace = false } = options
    
    if (replace) {
      await this.router.replace({
        path: url,
        query
      })
    } else {
      await this.router.push({
        path: url,
        query
      })
    }
  }

  async replace(options: NavigationOptions): Promise<void> {
    return this.push({ ...options, replace: true })
  }

  async back(delta: number = 1): Promise<void> {
    if (this.router) {
      this.router.go(-delta)
    } else if (typeof window !== 'undefined') {
      window.history.go(-delta)
    }
  }

  getCurrentPages(): any[] {
    // H5环境下返回当前路由信息
    if (this.router) {
      return [this.router.currentRoute.value]
    }
    return []
  }

  getCurrentRoute(): any {
    return this.router?.currentRoute.value || null
  }

  registerPageLifecycle(hooks: PageLifecycleHooks): void {
    this.lifecycleHooks = { ...this.lifecycleHooks, ...hooks }
    
    // 在H5环境下，模拟页面生命周期
    if (typeof window !== 'undefined') {
      // 页面显示/隐藏
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.lifecycleHooks.onHide?.()
        } else {
          this.lifecycleHooks.onShow?.()
        }
      })

      // 页面滚动
      window.addEventListener('scroll', () => {
        this.lifecycleHooks.onPageScroll?.(window.pageYOffset)
      })

      // 页面加载完成
      if (document.readyState === 'complete') {
        this.lifecycleHooks.onReady?.()
      } else {
        window.addEventListener('load', () => {
          this.lifecycleHooks.onReady?.()
        })
      }
    }
  }

  async switchTab(url: string): Promise<void> {
    await this.push({ url, replace: true })
  }

  async reLaunch(url: string): Promise<void> {
    if (this.router) {
      // 清除路由历史，重新启动到指定页面
      await this.router.replace(url)
    }
  }
}

/**
 * 微信小程序路由管理器
 */
class WechatMiniRouterManager implements IRouterManager {
  private lifecycleHooks: PageLifecycleHooks = {}

  async push(options: NavigationOptions): Promise<void> {
    const { url, query } = options
    let targetUrl = url
    
    if (query && Object.keys(query).length > 0) {
      const queryString = new URLSearchParams(query).toString()
      targetUrl = `${url}?${queryString}`
    }

    return new Promise((resolve, reject) => {
      wx.navigateTo({
        url: targetUrl,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async replace(options: NavigationOptions): Promise<void> {
    const { url, query } = options
    let targetUrl = url
    
    if (query && Object.keys(query).length > 0) {
      const queryString = new URLSearchParams(query).toString()
      targetUrl = `${url}?${queryString}`
    }

    return new Promise((resolve, reject) => {
      wx.redirectTo({
        url: targetUrl,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async back(delta: number = 1): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.navigateBack({
        delta,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  getCurrentPages(): any[] {
    return getCurrentPages()
  }

  getCurrentRoute(): any {
    const pages = getCurrentPages()
    return pages[pages.length - 1] || null
  }

  registerPageLifecycle(hooks: PageLifecycleHooks): void {
    this.lifecycleHooks = { ...this.lifecycleHooks, ...hooks }
    
    // 微信小程序中的生命周期需要在页面配置中设置
    // 这里提供一个全局的生命周期管理
    const app = getApp()
    if (app) {
      // 保存生命周期钩子供页面使用
      app.globalData = app.globalData || {}
      app.globalData.pageLifecycleHooks = this.lifecycleHooks
    }
  }

  async switchTab(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.switchTab({
        url,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async reLaunch(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.reLaunch({
        url,
        success: () => resolve(),
        fail: reject
      })
    })
  }
}

/**
 * 路由管理器工厂
 */
class RouterManagerFactory {
  private managers: Map<Platform, IRouterManager> = new Map()

  constructor() {
    // 注册管理器
    this.managers.set(Platform.H5, new H5RouterManager())
    this.managers.set(Platform.DESKTOP, new H5RouterManager())
    this.managers.set(Platform.APP, new H5RouterManager())
    this.managers.set(Platform.WECHAT_MINI, new WechatMiniRouterManager())
    
    // 其他小程序平台暂时使用微信的管理器
    this.managers.set(Platform.ALIPAY_MINI, new WechatMiniRouterManager())
    this.managers.set(Platform.BAIDU_MINI, new WechatMiniRouterManager())
    this.managers.set(Platform.TOUTIAO_MINI, new WechatMiniRouterManager())
    this.managers.set(Platform.QQ_MINI, new WechatMiniRouterManager())
  }

  /**
   * 获取当前平台的路由管理器
   */
  getManager(): IRouterManager {
    const platform = platformDetector.platform
    const manager = this.managers.get(platform)
    
    if (!manager) {
      console.warn(`未找到平台 ${platform} 的路由管理器，使用默认管理器`)
      return new H5RouterManager()
    }
    
    return manager
  }

  /**
   * 注册新的管理器
   */
  registerManager(platform: Platform, manager: IRouterManager) {
    this.managers.set(platform, manager)
  }
}

/**
 * 统一路由管理器
 */
class UnifiedRouter implements IRouterManager {
  private factory: RouterManagerFactory
  private manager: IRouterManager

  constructor() {
    this.factory = new RouterManagerFactory()
    this.manager = this.factory.getManager()
  }

  /**
   * 设置Vue Router实例（仅H5环境需要）
   */
  setVueRouter(router: Router) {
    if (platformDetector.platform === Platform.H5 || 
        platformDetector.platform === Platform.DESKTOP) {
      const h5Manager = this.manager as H5RouterManager
      h5Manager.setRouter(router)
    }
  }

  async push(options: NavigationOptions): Promise<void> {
    return this.manager.push(options)
  }

  async replace(options: NavigationOptions): Promise<void> {
    return this.manager.replace(options)
  }

  async back(delta?: number): Promise<void> {
    return this.manager.back(delta)
  }

  getCurrentPages(): any[] {
    return this.manager.getCurrentPages()
  }

  getCurrentRoute(): any {
    return this.manager.getCurrentRoute()
  }

  registerPageLifecycle(hooks: PageLifecycleHooks): void {
    return this.manager.registerPageLifecycle(hooks)
  }

  async switchTab(url: string): Promise<void> {
    return this.manager.switchTab(url)
  }

  async reLaunch(url: string): Promise<void> {
    return this.manager.reLaunch(url)
  }

  /**
   * 重新初始化管理器
   */
  reinitialize() {
    this.manager = this.factory.getManager()
  }
}

/**
 * 页面生命周期Mixin
 */
export function createPageLifecycleMixin(hooks: PageLifecycleHooks) {
  return {
    mounted() {
      // 页面加载
      hooks.onLoad?.()
      hooks.onShow?.()
    },
    activated() {
      // 页面显示（keep-alive）
      hooks.onShow?.()
    },
    deactivated() {
      // 页面隐藏（keep-alive）
      hooks.onHide?.()
    },
    beforeUnmount() {
      // 页面卸载
      hooks.onUnload?.()
    }
  }
}

/**
 * 路由守卫设置
 */
export function setupRouterGuards(router: Router) {
  // 全局前置守卫
  router.beforeEach((to, from, next) => {
    // 设置页面标题
    if (to.meta?.title) {
      document.title = to.meta.title
    }
    
    // 检查认证
    if (to.meta?.requiresAuth) {
      // TODO: 检查用户认证状态
      // const isAuthenticated = checkAuth()
      // if (!isAuthenticated) {
      //   next('/login')
      //   return
      // }
    }
    
    next()
  })

  // 全局后置钩子
  router.afterEach((to, from) => {
    // 路由切换完成后的处理
    console.log(`路由切换: ${from.path} -> ${to.path}`)
  })
}

// 导出统一路由管理器实例
export const unifiedRouter = new UnifiedRouter()

// 便捷方法
export const navigateTo = (options: NavigationOptions) => unifiedRouter.push(options)
export const redirectTo = (options: NavigationOptions) => unifiedRouter.replace(options)
export const navigateBack = (delta?: number) => unifiedRouter.back(delta)
export const switchTab = (url: string) => unifiedRouter.switchTab(url)
export const reLaunch = (url: string) => unifiedRouter.reLaunch(url)
export const getCurrentRoute = () => unifiedRouter.getCurrentRoute()
export const getCurrentPages = () => unifiedRouter.getCurrentPages()