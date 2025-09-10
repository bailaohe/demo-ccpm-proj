import { Platform, platformDetector } from './platform'

/**
 * 统一API接口定义
 */
export interface IUnifiedAPI {
  // 系统信息
  getSystemInfo(): Promise<SystemInfo>
  
  // 网络请求
  request(options: RequestOptions): Promise<RequestResponse>
  
  // 导航相关
  navigateTo(options: NavigateOptions): Promise<void>
  navigateBack(options?: NavigateBackOptions): Promise<void>
  redirectTo(options: NavigateOptions): Promise<void>
  
  // 交互反馈
  showToast(options: ToastOptions): Promise<void>
  showModal(options: ModalOptions): Promise<ModalResponse>
  showLoading(options: LoadingOptions): Promise<void>
  hideLoading(): Promise<void>
  
  // 分享功能
  share(options: ShareOptions): Promise<void>
  
  // 登录相关
  login(): Promise<LoginResponse>
  getUserInfo(): Promise<UserInfo>
  
  // 设备能力
  vibrate(duration?: number): Promise<void>
  setClipboardData(data: string): Promise<void>
  getClipboardData(): Promise<string>
  
  // 支付功能
  requestPayment(options: PaymentOptions): Promise<PaymentResponse>
}

/**
 * 类型定义
 */
export interface SystemInfo {
  platform: string
  version: string
  screenWidth: number
  screenHeight: number
  windowWidth: number
  windowHeight: number
  pixelRatio: number
  statusBarHeight: number
  safeArea: SafeArea
}

export interface SafeArea {
  top: number
  right: number
  bottom: number
  left: number
  width: number
  height: number
}

export interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  data?: any
  header?: Record<string, string>
  timeout?: number
}

export interface RequestResponse {
  data: any
  statusCode: number
  header: Record<string, string>
}

export interface NavigateOptions {
  url: string
}

export interface NavigateBackOptions {
  delta?: number
}

export interface ToastOptions {
  title: string
  icon?: 'success' | 'error' | 'loading' | 'none'
  duration?: number
}

export interface ModalOptions {
  title?: string
  content: string
  showCancel?: boolean
  cancelText?: string
  confirmText?: string
}

export interface ModalResponse {
  confirm: boolean
  cancel: boolean
}

export interface LoadingOptions {
  title?: string
  mask?: boolean
}

export interface ShareOptions {
  title?: string
  desc?: string
  path?: string
  imageUrl?: string
}

export interface LoginResponse {
  code?: string
  errMsg: string
}

export interface UserInfo {
  nickName: string
  avatarUrl: string
  gender: number
  country: string
  province: string
  city: string
  language: string
}

export interface PaymentOptions {
  timeStamp: string
  nonceStr: string
  package: string
  signType: string
  paySign: string
}

export interface PaymentResponse {
  errMsg: string
}

/**
 * H5平台API适配器
 */
class H5APIAdapter implements IUnifiedAPI {
  async getSystemInfo(): Promise<SystemInfo> {
    return {
      platform: 'h5',
      version: navigator.userAgent,
      screenWidth: screen.width,
      screenHeight: screen.height,
      windowWidth: window.innerWidth,
      windowHeight: window.innerHeight,
      pixelRatio: window.devicePixelRatio || 1,
      statusBarHeight: 0,
      safeArea: {
        top: 0,
        right: window.innerWidth,
        bottom: window.innerHeight,
        left: 0,
        width: window.innerWidth,
        height: window.innerHeight
      }
    }
  }

  async request(options: RequestOptions): Promise<RequestResponse> {
    const { url, method = 'GET', data, header = {}, timeout = 10000 } = options
    
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)
    
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...header
        },
        body: data ? JSON.stringify(data) : undefined,
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      const responseData = await response.json()
      
      return {
        data: responseData,
        statusCode: response.status,
        header: Object.fromEntries(response.headers.entries())
      }
    } catch (error) {
      clearTimeout(timeoutId)
      throw error
    }
  }

  async navigateTo(options: NavigateOptions): Promise<void> {
    if (typeof window !== 'undefined' && window.history) {
      window.history.pushState(null, '', options.url)
    }
  }

  async navigateBack(options?: NavigateBackOptions): Promise<void> {
    if (typeof window !== 'undefined' && window.history) {
      const delta = options?.delta || 1
      window.history.go(-delta)
    }
  }

  async redirectTo(options: NavigateOptions): Promise<void> {
    if (typeof window !== 'undefined') {
      window.location.href = options.url
    }
  }

  async showToast(options: ToastOptions): Promise<void> {
    // H5环境下使用简单的提示实现
    console.log('Toast:', options.title)
    // 可以集成第三方Toast库
  }

  async showModal(options: ModalOptions): Promise<ModalResponse> {
    const result = confirm(`${options.title || ''}\n${options.content}`)
    return {
      confirm: result,
      cancel: !result
    }
  }

  async showLoading(options: LoadingOptions): Promise<void> {
    console.log('Loading:', options.title || 'Loading...')
  }

  async hideLoading(): Promise<void> {
    console.log('Hide Loading')
  }

  async share(options: ShareOptions): Promise<void> {
    if (navigator.share) {
      await navigator.share({
        title: options.title,
        text: options.desc,
        url: options.path
      })
    } else {
      console.log('Share not supported in this environment')
    }
  }

  async login(): Promise<LoginResponse> {
    return {
      errMsg: 'login:fail (not supported in H5)'
    }
  }

  async getUserInfo(): Promise<UserInfo> {
    throw new Error('getUserInfo not supported in H5')
  }

  async vibrate(duration: number = 400): Promise<void> {
    if (navigator.vibrate) {
      navigator.vibrate(duration)
    }
  }

  async setClipboardData(data: string): Promise<void> {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(data)
    }
  }

  async getClipboardData(): Promise<string> {
    if (navigator.clipboard) {
      return await navigator.clipboard.readText()
    }
    return ''
  }

  async requestPayment(options: PaymentOptions): Promise<PaymentResponse> {
    throw new Error('Payment not supported in H5')
  }
}

/**
 * 微信小程序API适配器
 */
class WechatMiniAPIAdapter implements IUnifiedAPI {
  async getSystemInfo(): Promise<SystemInfo> {
    return new Promise((resolve, reject) => {
      wx.getSystemInfo({
        success: (res: any) => {
          resolve({
            platform: res.platform,
            version: res.version,
            screenWidth: res.screenWidth,
            screenHeight: res.screenHeight,
            windowWidth: res.windowWidth,
            windowHeight: res.windowHeight,
            pixelRatio: res.pixelRatio,
            statusBarHeight: res.statusBarHeight,
            safeArea: res.safeArea || {
              top: 0,
              right: res.windowWidth,
              bottom: res.windowHeight,
              left: 0,
              width: res.windowWidth,
              height: res.windowHeight
            }
          })
        },
        fail: reject
      })
    })
  }

  async request(options: RequestOptions): Promise<RequestResponse> {
    return new Promise((resolve, reject) => {
      wx.request({
        ...options,
        success: (res: any) => {
          resolve({
            data: res.data,
            statusCode: res.statusCode,
            header: res.header
          })
        },
        fail: reject
      })
    })
  }

  async navigateTo(options: NavigateOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.navigateTo({
        ...options,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async navigateBack(options?: NavigateBackOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.navigateBack({
        ...options,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async redirectTo(options: NavigateOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.redirectTo({
        ...options,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async showToast(options: ToastOptions): Promise<void> {
    return new Promise((resolve) => {
      wx.showToast({
        ...options,
        complete: () => resolve()
      })
    })
  }

  async showModal(options: ModalOptions): Promise<ModalResponse> {
    return new Promise((resolve) => {
      wx.showModal({
        ...options,
        success: (res: any) => {
          resolve({
            confirm: res.confirm,
            cancel: res.cancel
          })
        },
        fail: () => {
          resolve({ confirm: false, cancel: true })
        }
      })
    })
  }

  async showLoading(options: LoadingOptions): Promise<void> {
    return new Promise((resolve) => {
      wx.showLoading({
        ...options,
        complete: () => resolve()
      })
    })
  }

  async hideLoading(): Promise<void> {
    return new Promise((resolve) => {
      wx.hideLoading({
        complete: () => resolve()
      })
    })
  }

  async share(options: ShareOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.shareAppMessage({
        ...options,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async login(): Promise<LoginResponse> {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res: any) => {
          resolve({
            code: res.code,
            errMsg: res.errMsg
          })
        },
        fail: reject
      })
    })
  }

  async getUserInfo(): Promise<UserInfo> {
    return new Promise((resolve, reject) => {
      wx.getUserInfo({
        success: (res: any) => {
          resolve(res.userInfo)
        },
        fail: reject
      })
    })
  }

  async vibrate(duration: number = 400): Promise<void> {
    return new Promise((resolve) => {
      if (duration <= 15) {
        wx.vibrateShort({
          complete: () => resolve()
        })
      } else {
        wx.vibrateLong({
          complete: () => resolve()
        })
      }
    })
  }

  async setClipboardData(data: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.setClipboardData({
        data,
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async getClipboardData(): Promise<string> {
    return new Promise((resolve, reject) => {
      wx.getClipboardData({
        success: (res: any) => resolve(res.data),
        fail: reject
      })
    })
  }

  async requestPayment(options: PaymentOptions): Promise<PaymentResponse> {
    return new Promise((resolve, reject) => {
      wx.requestPayment({
        ...options,
        success: (res: any) => resolve(res),
        fail: reject
      })
    })
  }
}

/**
 * API适配器工厂
 */
class APIAdapterFactory {
  private adapters: Map<Platform, IUnifiedAPI> = new Map()

  constructor() {
    // 注册适配器
    this.adapters.set(Platform.H5, new H5APIAdapter())
    this.adapters.set(Platform.DESKTOP, new H5APIAdapter())
    this.adapters.set(Platform.APP, new H5APIAdapter())
    this.adapters.set(Platform.WECHAT_MINI, new WechatMiniAPIAdapter())
    
    // 其他平台暂时使用H5适配器
    this.adapters.set(Platform.ALIPAY_MINI, new H5APIAdapter())
    this.adapters.set(Platform.BAIDU_MINI, new H5APIAdapter())
    this.adapters.set(Platform.TOUTIAO_MINI, new H5APIAdapter())
    this.adapters.set(Platform.QQ_MINI, new H5APIAdapter())
  }

  /**
   * 获取当前平台的API适配器
   */
  getAdapter(): IUnifiedAPI {
    const platform = platformDetector.platform
    const adapter = this.adapters.get(platform)
    
    if (!adapter) {
      console.warn(`未找到平台 ${platform} 的API适配器，使用默认适配器`)
      return new H5APIAdapter()
    }
    
    return adapter
  }

  /**
   * 注册新的适配器
   */
  registerAdapter(platform: Platform, adapter: IUnifiedAPI) {
    this.adapters.set(platform, adapter)
  }
}

/**
 * 统一API管理器
 */
class UnifiedAPI implements IUnifiedAPI {
  private factory: APIAdapterFactory
  private adapter: IUnifiedAPI

  constructor() {
    this.factory = new APIAdapterFactory()
    this.adapter = this.factory.getAdapter()
  }

  async getSystemInfo(): Promise<SystemInfo> {
    return this.adapter.getSystemInfo()
  }

  async request(options: RequestOptions): Promise<RequestResponse> {
    return this.adapter.request(options)
  }

  async navigateTo(options: NavigateOptions): Promise<void> {
    return this.adapter.navigateTo(options)
  }

  async navigateBack(options?: NavigateBackOptions): Promise<void> {
    return this.adapter.navigateBack(options)
  }

  async redirectTo(options: NavigateOptions): Promise<void> {
    return this.adapter.redirectTo(options)
  }

  async showToast(options: ToastOptions): Promise<void> {
    return this.adapter.showToast(options)
  }

  async showModal(options: ModalOptions): Promise<ModalResponse> {
    return this.adapter.showModal(options)
  }

  async showLoading(options: LoadingOptions): Promise<void> {
    return this.adapter.showLoading(options)
  }

  async hideLoading(): Promise<void> {
    return this.adapter.hideLoading()
  }

  async share(options: ShareOptions): Promise<void> {
    return this.adapter.share(options)
  }

  async login(): Promise<LoginResponse> {
    return this.adapter.login()
  }

  async getUserInfo(): Promise<UserInfo> {
    return this.adapter.getUserInfo()
  }

  async vibrate(duration?: number): Promise<void> {
    return this.adapter.vibrate(duration)
  }

  async setClipboardData(data: string): Promise<void> {
    return this.adapter.setClipboardData(data)
  }

  async getClipboardData(): Promise<string> {
    return this.adapter.getClipboardData()
  }

  async requestPayment(options: PaymentOptions): Promise<PaymentResponse> {
    return this.adapter.requestPayment(options)
  }

  /**
   * 重新初始化适配器
   */
  reinitialize() {
    this.adapter = this.factory.getAdapter()
  }
}

// 导出统一API实例
export const unifiedAPI = new UnifiedAPI()