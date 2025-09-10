import { unifiedStorage } from './unified-storage'

/**
 * 本地存储工具类（向后兼容）
 */
class Storage {
  /**
   * 设置存储项
   */
  async setItem<T>(key: string, value: T): Promise<void> {
    try {
      await unifiedStorage.setItem(key, value)
    } catch (error) {
      console.error(`设置存储项失败: ${key}`, error)
    }
  }

  /**
   * 获取存储项
   */
  async getItem<T>(key: string, defaultValue?: T): Promise<T | null> {
    try {
      return await unifiedStorage.getItem(key, defaultValue)
    } catch (error) {
      console.error(`获取存储项失败: ${key}`, error)
      return defaultValue || null
    }
  }

  /**
   * 移除存储项
   */
  async removeItem(key: string): Promise<void> {
    try {
      await unifiedStorage.removeItem(key)
    } catch (error) {
      console.error(`移除存储项失败: ${key}`, error)
    }
  }

  /**
   * 清除所有存储项
   */
  async clear(): Promise<void> {
    try {
      await unifiedStorage.clear()
    } catch (error) {
      console.error('清除存储失败', error)
    }
  }

  /**
   * 检查存储项是否存在
   */
  async hasItem(key: string): Promise<boolean> {
    return await unifiedStorage.hasItem(key)
  }

  /**
   * 获取所有键名
   */
  async keys(): Promise<string[]> {
    try {
      return await unifiedStorage.keys()
    } catch (error) {
      console.error('获取存储键名失败', error)
      return []
    }
  }

  /**
   * 获取存储大小（字节）
   */
  async getSize(): Promise<number> {
    try {
      return await unifiedStorage.getSize()
    } catch (error) {
      console.error('计算存储大小失败', error)
      return 0
    }
  }

  // 同步方法（为了向后兼容，但不推荐使用）
  setItemSync<T>(key: string, value: T): void {
    console.warn('setItemSync is deprecated, use setItem instead')
    this.setItem(key, value)
  }

  getItemSync<T>(key: string, defaultValue?: T): T | null {
    console.warn('getItemSync is deprecated, use getItem instead')
    // 这里只能返回默认值，因为异步操作无法同步返回
    return defaultValue || null
  }
}

// 导出存储实例
export const storage = new Storage()

// 预定义的存储键名
export const StorageKeys = {
  TOKEN: 'token',
  USER: 'user',
  THEME: 'theme',
  LANGUAGE: 'language',
  SETTINGS: 'settings'
} as const