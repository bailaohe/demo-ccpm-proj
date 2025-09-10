/**
 * 平台检测和适配工具
 */

// 定义支持的平台类型
export enum Platform {
  H5 = 'h5',
  WECHAT_MINI = 'wechat-mini',
  ALIPAY_MINI = 'alipay-mini',
  BAIDU_MINI = 'baidu-mini',
  TOUTIAO_MINI = 'toutiao-mini',
  QQ_MINI = 'qq-mini',
  DESKTOP = 'desktop',
  APP = 'app'
}

// 平台能力接口
export interface PlatformCapabilities {
  // 网络相关
  hasNetwork: boolean
  canCache: boolean
  
  // 存储相关
  hasLocalStorage: boolean
  hasSessionStorage: boolean
  
  // 界面相关
  canFullscreen: boolean
  hasStatusBar: boolean
  hasTabBar: boolean
  
  // 设备相关
  canVibrate: boolean
  hasCamera: boolean
  hasLocation: boolean
  
  // 分享相关
  canShare: boolean
  canLogin: boolean
  
  // 支付相关
  canPay: boolean
}

/**
 * 平台检测器
 */
class PlatformDetector {
  private _platform: Platform | null = null
  private _capabilities: PlatformCapabilities | null = null

  /**
   * 获取当前平台
   */
  get platform(): Platform {
    if (this._platform) {
      return this._platform
    }

    this._platform = this.detectPlatform()
    return this._platform
  }

  /**
   * 获取平台能力
   */
  get capabilities(): PlatformCapabilities {
    if (this._capabilities) {
      return this._capabilities
    }

    this._capabilities = this.detectCapabilities()
    return this._capabilities
  }

  /**
   * 检测当前平台
   */
  private detectPlatform(): Platform {
    // 检测小程序环境
    if (typeof wx !== 'undefined' && wx.getSystemInfoSync) {
      return Platform.WECHAT_MINI
    }

    if (typeof my !== 'undefined' && my.getSystemInfo) {
      return Platform.ALIPAY_MINI
    }

    if (typeof swan !== 'undefined' && swan.getSystemInfo) {
      return Platform.BAIDU_MINI
    }

    if (typeof tt !== 'undefined' && tt.getSystemInfo) {
      return Platform.TOUTIAO_MINI
    }

    if (typeof qq !== 'undefined' && qq.getSystemInfo) {
      return Platform.QQ_MINI
    }

    // 检测桌面环境
    if (typeof window !== 'undefined') {
      const userAgent = window.navigator.userAgent.toLowerCase()
      
      // 检测是否为桌面环境
      if (!/mobile|android|iphone|ipad|phone|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(userAgent)) {
        return Platform.DESKTOP
      }

      // 检测是否在APP内
      if (/app/i.test(userAgent)) {
        return Platform.APP
      }

      // 默认为H5
      return Platform.H5
    }

    // 默认平台
    return Platform.H5
  }

  /**
   * 检测平台能力
   */
  private detectCapabilities(): PlatformCapabilities {
    const platform = this.platform
    
    // 基础能力配置
    const baseCapabilities: PlatformCapabilities = {
      hasNetwork: true,
      canCache: true,
      hasLocalStorage: false,
      hasSessionStorage: false,
      canFullscreen: false,
      hasStatusBar: false,
      hasTabBar: false,
      canVibrate: false,
      hasCamera: false,
      hasLocation: false,
      canShare: false,
      canLogin: false,
      canPay: false
    }

    switch (platform) {
      case Platform.H5:
        return {
          ...baseCapabilities,
          hasLocalStorage: typeof localStorage !== 'undefined',
          hasSessionStorage: typeof sessionStorage !== 'undefined',
          canFullscreen: document.fullscreenEnabled || 
                        (document as any).webkitFullscreenEnabled ||
                        (document as any).mozFullScreenEnabled,
          canVibrate: 'vibrate' in navigator,
          hasCamera: 'getUserMedia' in navigator.mediaDevices,
          hasLocation: 'geolocation' in navigator,
          canShare: 'share' in navigator
        }

      case Platform.WECHAT_MINI:
        return {
          ...baseCapabilities,
          hasLocalStorage: true, // 微信小程序有 wx.setStorageSync
          hasStatusBar: true,
          hasTabBar: true,
          canVibrate: true,
          hasCamera: true,
          hasLocation: true,
          canShare: true,
          canLogin: true,
          canPay: true
        }

      case Platform.ALIPAY_MINI:
        return {
          ...baseCapabilities,
          hasLocalStorage: true,
          hasStatusBar: true,
          hasTabBar: true,
          canVibrate: true,
          hasCamera: true,
          hasLocation: true,
          canShare: true,
          canLogin: true,
          canPay: true
        }

      case Platform.BAIDU_MINI:
      case Platform.TOUTIAO_MINI:
      case Platform.QQ_MINI:
        return {
          ...baseCapabilities,
          hasLocalStorage: true,
          hasStatusBar: true,
          hasTabBar: true,
          canVibrate: true,
          hasCamera: true,
          hasLocation: true,
          canShare: true,
          canLogin: true
        }

      case Platform.DESKTOP:
        return {
          ...baseCapabilities,
          hasLocalStorage: true,
          hasSessionStorage: true,
          canFullscreen: true,
          canShare: 'share' in navigator
        }

      case Platform.APP:
        return {
          ...baseCapabilities,
          hasLocalStorage: true,
          canVibrate: true,
          hasCamera: true,
          hasLocation: true,
          canShare: true
        }

      default:
        return baseCapabilities
    }
  }

  /**
   * 判断是否为小程序环境
   */
  isMiniProgram(): boolean {
    return [
      Platform.WECHAT_MINI,
      Platform.ALIPAY_MINI,
      Platform.BAIDU_MINI,
      Platform.TOUTIAO_MINI,
      Platform.QQ_MINI
    ].includes(this.platform)
  }

  /**
   * 判断是否为移动端
   */
  isMobile(): boolean {
    return [
      Platform.H5,
      Platform.WECHAT_MINI,
      Platform.ALIPAY_MINI,
      Platform.BAIDU_MINI,
      Platform.TOUTIAO_MINI,
      Platform.QQ_MINI,
      Platform.APP
    ].includes(this.platform)
  }

  /**
   * 判断是否为桌面端
   */
  isDesktop(): boolean {
    return this.platform === Platform.DESKTOP
  }

  /**
   * 判断是否支持特定能力
   */
  hasCapability(capability: keyof PlatformCapabilities): boolean {
    return this.capabilities[capability]
  }

  /**
   * 获取平台信息
   */
  getPlatformInfo() {
    return {
      platform: this.platform,
      capabilities: this.capabilities,
      isMiniProgram: this.isMiniProgram(),
      isMobile: this.isMobile(),
      isDesktop: this.isDesktop()
    }
  }

  /**
   * 重置检测结果（用于测试）
   */
  reset() {
    this._platform = null
    this._capabilities = null
  }
}

// 导出平台检测器实例
export const platformDetector = new PlatformDetector()

// 便捷方法
export const getCurrentPlatform = () => platformDetector.platform
export const getPlatformCapabilities = () => platformDetector.capabilities
export const isMiniProgram = () => platformDetector.isMiniProgram()
export const isMobile = () => platformDetector.isMobile()
export const isDesktop = () => platformDetector.isDesktop()
export const hasCapability = (capability: keyof PlatformCapabilities) => 
  platformDetector.hasCapability(capability)

// TypeScript 全局声明
declare global {
  const wx: any
  const my: any
  const swan: any
  const tt: any
  const qq: any
}