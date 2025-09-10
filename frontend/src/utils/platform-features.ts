import { Platform, platformDetector } from './platform'
import { unifiedAPI, ShareOptions, LoginResponse, UserInfo, PaymentOptions, PaymentResponse } from './unified-api'
import { unifiedStorage } from './unified-storage'

/**
 * 平台特定功能接口
 */
export interface IPlatformFeatures {
  // 登录相关
  login(): Promise<LoginResult>
  logout(): Promise<void>
  getUserProfile(): Promise<UserProfile | null>
  checkLoginStatus(): Promise<boolean>
  
  // 分享功能
  shareToFriends(options: ShareContent): Promise<void>
  shareToTimeline(options: ShareContent): Promise<void>
  
  // 支付功能
  pay(options: PaymentOptions): Promise<PaymentResult>
  
  // 设备功能
  vibrate(duration?: number): Promise<void>
  setClipboard(text: string): Promise<void>
  getClipboard(): Promise<string>
  
  // 系统功能
  showToast(message: string, type?: 'success' | 'error' | 'loading'): Promise<void>
  showModal(title: string, content: string): Promise<boolean>
  showActionSheet(items: string[]): Promise<number>
  
  // 相机和相册
  chooseImage(options?: ImageOptions): Promise<string[]>
  previewImage(urls: string[], current?: number): Promise<void>
  
  // 位置服务
  getLocation(): Promise<LocationInfo>
  openLocation(latitude: number, longitude: number, name?: string): Promise<void>
  
  // 扫码功能
  scanCode(): Promise<ScanResult>
}

/**
 * 类型定义
 */
export interface LoginResult {
  success: boolean
  code?: string
  userInfo?: UserProfile
  token?: string
  error?: string
}

export interface UserProfile {
  id?: string
  nickname: string
  avatar: string
  gender?: number
  country?: string
  province?: string
  city?: string
  language?: string
}

export interface ShareContent {
  title: string
  desc?: string
  link?: string
  imgUrl?: string
  path?: string
}

export interface PaymentResult {
  success: boolean
  error?: string
}

export interface ImageOptions {
  count?: number
  sizeType?: ('original' | 'compressed')[]
  sourceType?: ('album' | 'camera')[]
}

export interface LocationInfo {
  latitude: number
  longitude: number
  accuracy: number
  altitude?: number
  speed?: number
  address?: string
}

export interface ScanResult {
  result: string
  scanType: string
  charSet?: string
  path?: string
}

/**
 * H5平台功能实现
 */
class H5PlatformFeatures implements IPlatformFeatures {
  async login(): Promise<LoginResult> {
    // H5环境下可以实现第三方登录（如微信、QQ等）
    // 这里提供一个基础实现
    return {
      success: false,
      error: 'H5环境暂不支持此登录方式'
    }
  }

  async logout(): Promise<void> {
    await unifiedStorage.removeItem('token')
    await unifiedStorage.removeItem('user')
  }

  async getUserProfile(): Promise<UserProfile | null> {
    return await unifiedStorage.getItem<UserProfile>('user')
  }

  async checkLoginStatus(): Promise<boolean> {
    const token = await unifiedStorage.getItem('token')
    return !!token
  }

  async shareToFriends(options: ShareContent): Promise<void> {
    if (navigator.share) {
      await navigator.share({
        title: options.title,
        text: options.desc,
        url: options.link
      })
    } else {
      // 降级处理：复制链接到剪贴板
      const shareText = `${options.title}\n${options.desc || ''}\n${options.link || ''}`
      await this.setClipboard(shareText)
      await this.showToast('分享链接已复制到剪贴板')
    }
  }

  async shareToTimeline(options: ShareContent): Promise<void> {
    // H5环境下与分享给朋友相同
    return this.shareToFriends(options)
  }

  async pay(options: PaymentOptions): Promise<PaymentResult> {
    return {
      success: false,
      error: 'H5环境暂不支持此支付方式'
    }
  }

  async vibrate(duration: number = 400): Promise<void> {
    if (navigator.vibrate) {
      navigator.vibrate(duration)
    }
  }

  async setClipboard(text: string): Promise<void> {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
    }
  }

  async getClipboard(): Promise<string> {
    if (navigator.clipboard) {
      return await navigator.clipboard.readText()
    }
    return ''
  }

  async showToast(message: string, type: 'success' | 'error' | 'loading' = 'success'): Promise<void> {
    // 简单的toast实现，实际项目中可以使用UI库的toast组件
    console.log(`Toast [${type}]: ${message}`)
    
    // 可以集成如vant的toast组件
    // Toast({ message, type })
  }

  async showModal(title: string, content: string): Promise<boolean> {
    return confirm(`${title}\n${content}`)
  }

  async showActionSheet(items: string[]): Promise<number> {
    const choice = prompt(`请选择：\n${items.map((item, index) => `${index}: ${item}`).join('\n')}`)
    return parseInt(choice || '-1')
  }

  async chooseImage(options: ImageOptions = {}): Promise<string[]> {
    return new Promise((resolve) => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/*'
      input.multiple = (options.count || 1) > 1
      
      input.onchange = (e) => {
        const files = (e.target as HTMLInputElement).files
        if (files) {
          const urls = Array.from(files).map(file => URL.createObjectURL(file))
          resolve(urls)
        } else {
          resolve([])
        }
      }
      
      input.click()
    })
  }

  async previewImage(urls: string[], current: number = 0): Promise<void> {
    // 简单实现：在新窗口打开图片
    if (urls[current]) {
      window.open(urls[current], '_blank')
    }
  }

  async getLocation(): Promise<LocationInfo> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('浏览器不支持定位功能'))
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude || undefined,
            speed: position.coords.speed || undefined
          })
        },
        (error) => reject(error),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      )
    })
  }

  async openLocation(latitude: number, longitude: number, name?: string): Promise<void> {
    const url = `https://maps.google.com/maps?q=${latitude},${longitude}`
    window.open(url, '_blank')
  }

  async scanCode(): Promise<ScanResult> {
    throw new Error('H5环境暂不支持扫码功能')
  }
}

/**
 * 微信小程序平台功能实现
 */
class WechatMiniPlatformFeatures implements IPlatformFeatures {
  async login(): Promise<LoginResult> {
    try {
      // 第一步：获取登录凭证
      const loginRes = await unifiedAPI.login()
      if (!loginRes.code) {
        return {
          success: false,
          error: '获取登录凭证失败'
        }
      }

      // 第二步：发送凭证到后端服务器换取token
      // 这里需要调用后端API进行登录验证
      // const serverRes = await api.wechatLogin({ code: loginRes.code })
      
      // 暂时模拟成功登录
      const userInfo: UserProfile = {
        id: 'wechat_user_' + Date.now(),
        nickname: '微信用户',
        avatar: 'https://via.placeholder.com/100'
      }

      await unifiedStorage.setItem('user', userInfo)
      await unifiedStorage.setItem('token', 'mock_token_' + Date.now())

      return {
        success: true,
        code: loginRes.code,
        userInfo,
        token: 'mock_token_' + Date.now()
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || '登录失败'
      }
    }
  }

  async logout(): Promise<void> {
    await unifiedStorage.removeItem('token')
    await unifiedStorage.removeItem('user')
  }

  async getUserProfile(): Promise<UserProfile | null> {
    return await unifiedStorage.getItem<UserProfile>('user')
  }

  async checkLoginStatus(): Promise<boolean> {
    const token = await unifiedStorage.getItem('token')
    return !!token
  }

  async shareToFriends(options: ShareContent): Promise<void> {
    const shareOptions: ShareOptions = {
      title: options.title,
      desc: options.desc,
      path: options.path || options.link,
      imageUrl: options.imgUrl
    }
    
    await unifiedAPI.share(shareOptions)
  }

  async shareToTimeline(options: ShareContent): Promise<void> {
    // 微信小程序分享到朋友圈需要特殊处理
    // 通常需要在页面中配置onShareTimeline方法
    throw new Error('分享到朋友圈需要在页面中配置')
  }

  async pay(options: PaymentOptions): Promise<PaymentResult> {
    try {
      const result = await unifiedAPI.requestPayment(options)
      return {
        success: result.errMsg === 'requestPayment:ok'
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  async vibrate(duration: number = 400): Promise<void> {
    await unifiedAPI.vibrate(duration)
  }

  async setClipboard(text: string): Promise<void> {
    await unifiedAPI.setClipboardData(text)
  }

  async getClipboard(): Promise<string> {
    return await unifiedAPI.getClipboardData()
  }

  async showToast(message: string, type: 'success' | 'error' | 'loading' = 'success'): Promise<void> {
    let icon: 'success' | 'error' | 'loading' | 'none' = 'none'
    if (type === 'success') icon = 'success'
    else if (type === 'error') icon = 'error'
    else if (type === 'loading') icon = 'loading'

    await unifiedAPI.showToast({
      title: message,
      icon
    })
  }

  async showModal(title: string, content: string): Promise<boolean> {
    const result = await unifiedAPI.showModal({
      title,
      content
    })
    return result.confirm
  }

  async showActionSheet(items: string[]): Promise<number> {
    return new Promise((resolve, reject) => {
      wx.showActionSheet({
        itemList: items,
        success: (res: any) => resolve(res.tapIndex),
        fail: reject
      })
    })
  }

  async chooseImage(options: ImageOptions = {}): Promise<string[]> {
    return new Promise((resolve, reject) => {
      wx.chooseImage({
        count: options.count || 1,
        sizeType: options.sizeType || ['original', 'compressed'],
        sourceType: options.sourceType || ['album', 'camera'],
        success: (res: any) => resolve(res.tempFilePaths),
        fail: reject
      })
    })
  }

  async previewImage(urls: string[], current: number = 0): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.previewImage({
        urls,
        current: urls[current],
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async getLocation(): Promise<LocationInfo> {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: 'gcj02',
        success: (res: any) => {
          resolve({
            latitude: res.latitude,
            longitude: res.longitude,
            accuracy: res.accuracy,
            altitude: res.altitude,
            speed: res.speed
          })
        },
        fail: reject
      })
    })
  }

  async openLocation(latitude: number, longitude: number, name?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.openLocation({
        latitude,
        longitude,
        name: name || '位置',
        success: () => resolve(),
        fail: reject
      })
    })
  }

  async scanCode(): Promise<ScanResult> {
    return new Promise((resolve, reject) => {
      wx.scanCode({
        success: (res: any) => {
          resolve({
            result: res.result,
            scanType: res.scanType,
            charSet: res.charSet,
            path: res.path
          })
        },
        fail: reject
      })
    })
  }
}

/**
 * 平台功能工厂
 */
class PlatformFeaturesFactory {
  private features: Map<Platform, IPlatformFeatures> = new Map()

  constructor() {
    // 注册平台功能实现
    this.features.set(Platform.H5, new H5PlatformFeatures())
    this.features.set(Platform.DESKTOP, new H5PlatformFeatures())
    this.features.set(Platform.APP, new H5PlatformFeatures())
    this.features.set(Platform.WECHAT_MINI, new WechatMiniPlatformFeatures())
    
    // 其他小程序平台暂时使用H5功能
    this.features.set(Platform.ALIPAY_MINI, new H5PlatformFeatures())
    this.features.set(Platform.BAIDU_MINI, new H5PlatformFeatures())
    this.features.set(Platform.TOUTIAO_MINI, new H5PlatformFeatures())
    this.features.set(Platform.QQ_MINI, new H5PlatformFeatures())
  }

  /**
   * 获取当前平台的功能实例
   */
  getFeatures(): IPlatformFeatures {
    const platform = platformDetector.platform
    const features = this.features.get(platform)
    
    if (!features) {
      console.warn(`未找到平台 ${platform} 的功能实现，使用默认实现`)
      return new H5PlatformFeatures()
    }
    
    return features
  }

  /**
   * 注册新的功能实现
   */
  registerFeatures(platform: Platform, features: IPlatformFeatures) {
    this.features.set(platform, features)
  }
}

/**
 * 统一平台功能管理器
 */
export class UnifiedPlatformFeatures implements IPlatformFeatures {
  private factory: PlatformFeaturesFactory
  private features: IPlatformFeatures

  constructor() {
    this.factory = new PlatformFeaturesFactory()
    this.features = this.factory.getFeatures()
  }

  async login(): Promise<LoginResult> {
    return this.features.login()
  }

  async logout(): Promise<void> {
    return this.features.logout()
  }

  async getUserProfile(): Promise<UserProfile | null> {
    return this.features.getUserProfile()
  }

  async checkLoginStatus(): Promise<boolean> {
    return this.features.checkLoginStatus()
  }

  async shareToFriends(options: ShareContent): Promise<void> {
    return this.features.shareToFriends(options)
  }

  async shareToTimeline(options: ShareContent): Promise<void> {
    return this.features.shareToTimeline(options)
  }

  async pay(options: PaymentOptions): Promise<PaymentResult> {
    return this.features.pay(options)
  }

  async vibrate(duration?: number): Promise<void> {
    return this.features.vibrate(duration)
  }

  async setClipboard(text: string): Promise<void> {
    return this.features.setClipboard(text)
  }

  async getClipboard(): Promise<string> {
    return this.features.getClipboard()
  }

  async showToast(message: string, type?: 'success' | 'error' | 'loading'): Promise<void> {
    return this.features.showToast(message, type)
  }

  async showModal(title: string, content: string): Promise<boolean> {
    return this.features.showModal(title, content)
  }

  async showActionSheet(items: string[]): Promise<number> {
    return this.features.showActionSheet(items)
  }

  async chooseImage(options?: ImageOptions): Promise<string[]> {
    return this.features.chooseImage(options)
  }

  async previewImage(urls: string[], current?: number): Promise<void> {
    return this.features.previewImage(urls, current)
  }

  async getLocation(): Promise<LocationInfo> {
    return this.features.getLocation()
  }

  async openLocation(latitude: number, longitude: number, name?: string): Promise<void> {
    return this.features.openLocation(latitude, longitude, name)
  }

  async scanCode(): Promise<ScanResult> {
    return this.features.scanCode()
  }

  /**
   * 重新初始化功能
   */
  reinitialize() {
    this.features = this.factory.getFeatures()
  }
}

// 导出统一平台功能实例
export const platformFeatures = new UnifiedPlatformFeatures()

// 便捷方法
export const login = () => platformFeatures.login()
export const logout = () => platformFeatures.logout()
export const shareToFriends = (options: ShareContent) => platformFeatures.shareToFriends(options)
export const showToast = (message: string, type?: 'success' | 'error' | 'loading') => 
  platformFeatures.showToast(message, type)
export const showModal = (title: string, content: string) => 
  platformFeatures.showModal(title, content)
export const vibrate = (duration?: number) => platformFeatures.vibrate(duration)