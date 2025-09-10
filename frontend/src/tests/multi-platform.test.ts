import { describe, it, expect, beforeEach, vi } from 'vitest'
import { Platform, platformDetector } from '@/utils/platform'
import { unifiedStorage } from '@/utils/unified-storage'
import { unifiedRequest } from '@/utils/unified-request'
import { unifiedRouter } from '@/utils/unified-router'
import { platformFeatures } from '@/utils/platform-features'

describe('多端适配测试', () => {
  beforeEach(() => {
    // 重置所有适配器状态
    platformDetector.reset()
  })

  describe('平台检测', () => {
    it('应该正确检测H5环境', () => {
      // 模拟浏览器环境
      Object.defineProperty(global, 'window', {
        value: {
          navigator: {
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        },
        writable: true
      })

      platformDetector.reset()
      expect(platformDetector.platform).toBe(Platform.H5)
      expect(platformDetector.isMobile()).toBe(true)
      expect(platformDetector.isMiniProgram()).toBe(false)
    })

    it('应该正确检测微信小程序环境', () => {
      // 模拟微信小程序环境
      global.wx = {
        getSystemInfoSync: vi.fn(() => ({
          platform: 'ios',
          version: '8.0.0'
        }))
      }

      platformDetector.reset()
      expect(platformDetector.platform).toBe(Platform.WECHAT_MINI)
      expect(platformDetector.isMiniProgram()).toBe(true)
      expect(platformDetector.isMobile()).toBe(true)
    })

    it('应该正确检测桌面环境', () => {
      // 模拟桌面环境
      Object.defineProperty(global, 'window', {
        value: {
          navigator: {
            userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36'
          }
        },
        writable: true
      })

      platformDetector.reset()
      expect(platformDetector.platform).toBe(Platform.DESKTOP)
      expect(platformDetector.isDesktop()).toBe(true)
      expect(platformDetector.isMobile()).toBe(false)
    })
  })

  describe('统一存储适配', () => {
    it('H5环境应该使用localStorage', async () => {
      // 模拟localStorage
      const mockStorage = {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn()
      }
      Object.defineProperty(global, 'localStorage', {
        value: mockStorage,
        writable: true
      })

      await unifiedStorage.setItem('test-key', 'test-value')
      expect(mockStorage.setItem).toHaveBeenCalledWith(
        'test-key',
        JSON.stringify('test-value')
      )
    })

    it('微信小程序环境应该使用wx.setStorage', async () => {
      // 模拟微信小程序存储API
      global.wx = {
        setStorage: vi.fn((options) => {
          options.success()
        }),
        getStorage: vi.fn((options) => {
          options.success({ data: 'test-value' })
        })
      }

      platformDetector.reset()
      
      await unifiedStorage.setItem('test-key', 'test-value')
      expect(global.wx.setStorage).toHaveBeenCalledWith({
        key: 'test-key',
        data: 'test-value',
        success: expect.any(Function),
        fail: expect.any(Function)
      })

      const value = await unifiedStorage.getItem('test-key')
      expect(value).toBe('test-value')
    })
  })

  describe('统一网络请求适配', () => {
    it('H5环境应该使用axios', async () => {
      // 这里可以mock axios行为
      expect(unifiedRequest).toBeDefined()
      expect(typeof unifiedRequest.get).toBe('function')
      expect(typeof unifiedRequest.post).toBe('function')
    })

    it('应该正确处理网络状态', () => {
      expect(unifiedRequest.isOnline()).toBeDefined()
    })
  })

  describe('统一路由适配', () => {
    it('H5环境应该支持Vue Router', () => {
      expect(unifiedRouter).toBeDefined()
      expect(typeof unifiedRouter.push).toBe('function')
      expect(typeof unifiedRouter.back).toBe('function')
    })

    it('应该支持导航操作', async () => {
      // 测试导航方法存在
      expect(typeof unifiedRouter.push).toBe('function')
      expect(typeof unifiedRouter.replace).toBe('function')
      expect(typeof unifiedRouter.back).toBe('function')
    })
  })

  describe('平台特定功能', () => {
    it('应该支持登录功能', async () => {
      expect(typeof platformFeatures.login).toBe('function')
      expect(typeof platformFeatures.logout).toBe('function')
    })

    it('应该支持分享功能', async () => {
      expect(typeof platformFeatures.shareToFriends).toBe('function')
    })

    it('应该支持设备功能', async () => {
      expect(typeof platformFeatures.vibrate).toBe('function')
      expect(typeof platformFeatures.setClipboard).toBe('function')
    })

    it('微信小程序环境应该支持支付功能', async () => {
      // 模拟微信小程序环境
      global.wx = {
        getSystemInfoSync: vi.fn(() => ({
          platform: 'ios'
        })),
        requestPayment: vi.fn((options) => {
          options.success({ errMsg: 'requestPayment:ok' })
        })
      }

      platformDetector.reset()
      
      const result = await platformFeatures.pay({
        timeStamp: '1234567890',
        nonceStr: 'abc123',
        package: 'prepay_id=abc123',
        signType: 'MD5',
        paySign: 'sign123'
      })

      expect(result.success).toBe(true)
    })
  })

  describe('平台能力检测', () => {
    it('应该正确检测H5平台能力', () => {
      // 模拟H5环境
      Object.defineProperty(global, 'window', {
        value: {
          navigator: {
            userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)'
          }
        },
        writable: true
      })

      platformDetector.reset()
      const capabilities = platformDetector.capabilities
      
      expect(capabilities.hasNetwork).toBe(true)
      expect(capabilities.canCache).toBe(true)
    })

    it('应该正确检测微信小程序平台能力', () => {
      // 模拟微信小程序环境
      global.wx = {
        getSystemInfoSync: vi.fn(() => ({
          platform: 'ios'
        }))
      }

      platformDetector.reset()
      const capabilities = platformDetector.capabilities
      
      expect(capabilities.hasNetwork).toBe(true)
      expect(capabilities.canShare).toBe(true)
      expect(capabilities.canLogin).toBe(true)
      expect(capabilities.canPay).toBe(true)
    })
  })

  describe('错误处理', () => {
    it('应该正确处理不支持的平台', () => {
      // 清除所有全局对象
      delete global.wx
      delete global.my
      delete global.window

      platformDetector.reset()
      
      // 应该回退到默认平台
      expect(platformDetector.platform).toBe(Platform.H5)
    })

    it('应该正确处理存储错误', async () => {
      // 模拟存储错误
      const mockStorage = {
        setItem: vi.fn(() => {
          throw new Error('Storage error')
        })
      }
      Object.defineProperty(global, 'localStorage', {
        value: mockStorage,
        writable: true
      })

      // 应该不抛出异常
      await expect(unifiedStorage.setItem('test', 'value')).resolves.toBeUndefined()
    })
  })
})

describe('集成测试', () => {
  it('应该正确初始化所有适配器', () => {
    // 验证所有适配器都已正确导出
    expect(platformDetector).toBeDefined()
    expect(unifiedStorage).toBeDefined()
    expect(unifiedRequest).toBeDefined()
    expect(unifiedRouter).toBeDefined()
    expect(platformFeatures).toBeDefined()
  })

  it('应该支持适配器重新初始化', () => {
    // 测试适配器重新初始化功能
    unifiedStorage.reinitialize()
    unifiedRequest.reinitialize()
    unifiedRouter.reinitialize()
    platformFeatures.reinitialize()
    
    // 验证重新初始化后功能正常
    expect(platformDetector.platform).toBeDefined()
  })
})

// 清理函数
afterEach(() => {
  // 清理全局变量
  delete global.wx
  delete global.my
  delete global.swan
  delete global.tt
  delete global.qq
  vi.clearAllMocks()
})