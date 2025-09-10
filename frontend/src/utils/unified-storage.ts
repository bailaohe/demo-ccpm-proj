import { Platform, platformDetector } from './platform'

/**
 * 统一存储接口
 */
export interface IStorage {
  setItem<T>(key: string, value: T): Promise<void>
  getItem<T>(key: string, defaultValue?: T): Promise<T | null>
  removeItem(key: string): Promise<void>
  clear(): Promise<void>
  hasItem(key: string): Promise<boolean>
  keys(): Promise<string[]>
  getSize(): Promise<number>
}

/**
 * H5存储适配器
 */
class H5StorageAdapter implements IStorage {
  async setItem<T>(key: string, value: T): Promise<void> {
    try {
      const serializedValue = JSON.stringify(value)
      localStorage.setItem(key, serializedValue)
    } catch (error) {
      console.error(`H5存储设置失败: ${key}`, error)
      throw error
    }
  }

  async getItem<T>(key: string, defaultValue?: T): Promise<T | null> {
    try {
      const item = localStorage.getItem(key)
      if (item === null) {
        return defaultValue || null
      }
      return JSON.parse(item)
    } catch (error) {
      console.error(`H5存储获取失败: ${key}`, error)
      return defaultValue || null
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.error(`H5存储移除失败: ${key}`, error)
      throw error
    }
  }

  async clear(): Promise<void> {
    try {
      localStorage.clear()
    } catch (error) {
      console.error('H5存储清除失败', error)
      throw error
    }
  }

  async hasItem(key: string): Promise<boolean> {
    return localStorage.getItem(key) !== null
  }

  async keys(): Promise<string[]> {
    try {
      return Object.keys(localStorage)
    } catch (error) {
      console.error('H5存储获取键名失败', error)
      return []
    }
  }

  async getSize(): Promise<number> {
    try {
      let total = 0
      for (const key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          total += localStorage[key].length + key.length
        }
      }
      return total
    } catch (error) {
      console.error('H5存储计算大小失败', error)
      return 0
    }
  }
}

/**
 * 微信小程序存储适配器
 */
class WechatMiniStorageAdapter implements IStorage {
  async setItem<T>(key: string, value: T): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        wx.setStorage({
          key,
          data: value,
          success: () => resolve(),
          fail: (error: any) => {
            console.error(`微信存储设置失败: ${key}`, error)
            reject(error)
          }
        })
      } catch (error) {
        console.error(`微信存储设置异常: ${key}`, error)
        reject(error)
      }
    })
  }

  async getItem<T>(key: string, defaultValue?: T): Promise<T | null> {
    return new Promise((resolve) => {
      try {
        wx.getStorage({
          key,
          success: (res: any) => resolve(res.data),
          fail: () => resolve(defaultValue || null)
        })
      } catch (error) {
        console.error(`微信存储获取失败: ${key}`, error)
        resolve(defaultValue || null)
      }
    })
  }

  async removeItem(key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        wx.removeStorage({
          key,
          success: () => resolve(),
          fail: (error: any) => {
            console.error(`微信存储移除失败: ${key}`, error)
            reject(error)
          }
        })
      } catch (error) {
        console.error(`微信存储移除异常: ${key}`, error)
        reject(error)
      }
    })
  }

  async clear(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        wx.clearStorage({
          success: () => resolve(),
          fail: (error: any) => {
            console.error('微信存储清除失败', error)
            reject(error)
          }
        })
      } catch (error) {
        console.error('微信存储清除异常', error)
        reject(error)
      }
    })
  }

  async hasItem(key: string): Promise<boolean> {
    try {
      const value = await this.getItem(key)
      return value !== null
    } catch {
      return false
    }
  }

  async keys(): Promise<string[]> {
    return new Promise((resolve) => {
      try {
        wx.getStorageInfo({
          success: (res: any) => resolve(res.keys || []),
          fail: () => resolve([])
        })
      } catch (error) {
        console.error('微信存储获取键名失败', error)
        resolve([])
      }
    })
  }

  async getSize(): Promise<number> {
    return new Promise((resolve) => {
      try {
        wx.getStorageInfo({
          success: (res: any) => resolve(res.currentSize || 0),
          fail: () => resolve(0)
        })
      } catch (error) {
        console.error('微信存储计算大小失败', error)
        resolve(0)
      }
    })
  }
}

/**
 * 支付宝小程序存储适配器
 */
class AlipayMiniStorageAdapter implements IStorage {
  async setItem<T>(key: string, value: T): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        my.setStorage({
          key,
          data: value,
          success: () => resolve(),
          fail: (error: any) => {
            console.error(`支付宝存储设置失败: ${key}`, error)
            reject(error)
          }
        })
      } catch (error) {
        console.error(`支付宝存储设置异常: ${key}`, error)
        reject(error)
      }
    })
  }

  async getItem<T>(key: string, defaultValue?: T): Promise<T | null> {
    return new Promise((resolve) => {
      try {
        my.getStorage({
          key,
          success: (res: any) => resolve(res.data),
          fail: () => resolve(defaultValue || null)
        })
      } catch (error) {
        console.error(`支付宝存储获取失败: ${key}`, error)
        resolve(defaultValue || null)
      }
    })
  }

  async removeItem(key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        my.removeStorage({
          key,
          success: () => resolve(),
          fail: (error: any) => {
            console.error(`支付宝存储移除失败: ${key}`, error)
            reject(error)
          }
        })
      } catch (error) {
        console.error(`支付宝存储移除异常: ${key}`, error)
        reject(error)
      }
    })
  }

  async clear(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        my.clearStorage({
          success: () => resolve(),
          fail: (error: any) => {
            console.error('支付宝存储清除失败', error)
            reject(error)
          }
        })
      } catch (error) {
        console.error('支付宝存储清除异常', error)
        reject(error)
      }
    })
  }

  async hasItem(key: string): Promise<boolean> {
    try {
      const value = await this.getItem(key)
      return value !== null
    } catch {
      return false
    }
  }

  async keys(): Promise<string[]> {
    return new Promise((resolve) => {
      try {
        my.getStorageInfo({
          success: (res: any) => resolve(res.keys || []),
          fail: () => resolve([])
        })
      } catch (error) {
        console.error('支付宝存储获取键名失败', error)
        resolve([])
      }
    })
  }

  async getSize(): Promise<number> {
    return new Promise((resolve) => {
      try {
        my.getStorageInfo({
          success: (res: any) => resolve(res.currentSize || 0),
          fail: () => resolve(0)
        })
      } catch (error) {
        console.error('支付宝存储计算大小失败', error)
        resolve(0)
      }
    })
  }
}

/**
 * 存储适配器工厂
 */
class StorageAdapterFactory {
  private adapters: Map<Platform, IStorage> = new Map()

  constructor() {
    // 注册适配器
    this.adapters.set(Platform.H5, new H5StorageAdapter())
    this.adapters.set(Platform.DESKTOP, new H5StorageAdapter())
    this.adapters.set(Platform.APP, new H5StorageAdapter())
    this.adapters.set(Platform.WECHAT_MINI, new WechatMiniStorageAdapter())
    this.adapters.set(Platform.ALIPAY_MINI, new AlipayMiniStorageAdapter())
    
    // 其他小程序平台暂时使用微信小程序的适配器
    this.adapters.set(Platform.BAIDU_MINI, new WechatMiniStorageAdapter())
    this.adapters.set(Platform.TOUTIAO_MINI, new WechatMiniStorageAdapter())
    this.adapters.set(Platform.QQ_MINI, new WechatMiniStorageAdapter())
  }

  /**
   * 获取当前平台的存储适配器
   */
  getAdapter(): IStorage {
    const platform = platformDetector.platform
    const adapter = this.adapters.get(platform)
    
    if (!adapter) {
      console.warn(`未找到平台 ${platform} 的存储适配器，使用默认适配器`)
      return new H5StorageAdapter()
    }
    
    return adapter
  }

  /**
   * 注册新的适配器
   */
  registerAdapter(platform: Platform, adapter: IStorage) {
    this.adapters.set(platform, adapter)
  }
}

/**
 * 统一存储管理器
 */
class UnifiedStorage implements IStorage {
  private factory: StorageAdapterFactory
  private adapter: IStorage

  constructor() {
    this.factory = new StorageAdapterFactory()
    this.adapter = this.factory.getAdapter()
  }

  async setItem<T>(key: string, value: T): Promise<void> {
    return this.adapter.setItem(key, value)
  }

  async getItem<T>(key: string, defaultValue?: T): Promise<T | null> {
    return this.adapter.getItem(key, defaultValue)
  }

  async removeItem(key: string): Promise<void> {
    return this.adapter.removeItem(key)
  }

  async clear(): Promise<void> {
    return this.adapter.clear()
  }

  async hasItem(key: string): Promise<boolean> {
    return this.adapter.hasItem(key)
  }

  async keys(): Promise<string[]> {
    return this.adapter.keys()
  }

  async getSize(): Promise<number> {
    return this.adapter.getSize()
  }

  /**
   * 批量操作
   */
  async setItems(items: Record<string, any>): Promise<void> {
    const promises = Object.entries(items).map(([key, value]) =>
      this.setItem(key, value)
    )
    await Promise.all(promises)
  }

  async getItems<T>(keys: string[]): Promise<Record<string, T | null>> {
    const promises = keys.map(async key => ({
      key,
      value: await this.getItem<T>(key)
    }))
    const results = await Promise.all(promises)
    
    return results.reduce((acc, { key, value }) => {
      acc[key] = value
      return acc
    }, {} as Record<string, T | null>)
  }

  async removeItems(keys: string[]): Promise<void> {
    const promises = keys.map(key => this.removeItem(key))
    await Promise.all(promises)
  }

  /**
   * 重新初始化适配器（平台切换时使用）
   */
  reinitialize() {
    this.adapter = this.factory.getAdapter()
  }
}

// 导出统一存储实例
export const unifiedStorage = new UnifiedStorage()

// 向后兼容：保持原有存储接口
export class Storage {
  async setItem<T>(key: string, value: T): Promise<void> {
    return unifiedStorage.setItem(key, value)
  }

  async getItem<T>(key: string, defaultValue?: T): Promise<T | null> {
    return unifiedStorage.getItem(key, defaultValue)
  }

  async removeItem(key: string): Promise<void> {
    return unifiedStorage.removeItem(key)
  }

  async clear(): Promise<void> {
    return unifiedStorage.clear()
  }

  async hasItem(key: string): Promise<boolean> {
    return unifiedStorage.hasItem(key)
  }

  async keys(): Promise<string[]> {
    return unifiedStorage.keys()
  }

  async getSize(): Promise<number> {
    return unifiedStorage.getSize()
  }
}

// 导出新的存储实例
export const storage = new Storage()

// 预定义的存储键名
export const StorageKeys = {
  TOKEN: 'token',
  USER: 'user',
  THEME: 'theme',
  LANGUAGE: 'language',
  SETTINGS: 'settings',
  TODOS: 'todos',
  CATEGORIES: 'categories',
  SYNC_DATA: 'sync_data'
} as const