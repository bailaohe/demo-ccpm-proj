/**
 * 本地存储工具类
 */
class Storage {
  /**
   * 设置存储项
   */
  setItem<T>(key: string, value: T): void {
    try {
      const serializedValue = JSON.stringify(value)
      localStorage.setItem(key, serializedValue)
    } catch (error) {
      console.error(`设置存储项失败: ${key}`, error)
    }
  }

  /**
   * 获取存储项
   */
  getItem<T>(key: string, defaultValue?: T): T | null {
    try {
      const item = localStorage.getItem(key)
      if (item === null) {
        return defaultValue || null
      }
      return JSON.parse(item)
    } catch (error) {
      console.error(`获取存储项失败: ${key}`, error)
      return defaultValue || null
    }
  }

  /**
   * 移除存储项
   */
  removeItem(key: string): void {
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.error(`移除存储项失败: ${key}`, error)
    }
  }

  /**
   * 清除所有存储项
   */
  clear(): void {
    try {
      localStorage.clear()
    } catch (error) {
      console.error('清除存储失败', error)
    }
  }

  /**
   * 检查存储项是否存在
   */
  hasItem(key: string): boolean {
    return localStorage.getItem(key) !== null
  }

  /**
   * 获取所有键名
   */
  keys(): string[] {
    try {
      return Object.keys(localStorage)
    } catch (error) {
      console.error('获取存储键名失败', error)
      return []
    }
  }

  /**
   * 获取存储大小（字节）
   */
  getSize(): number {
    try {
      let total = 0
      for (const key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          total += localStorage[key].length + key.length
        }
      }
      return total
    } catch (error) {
      console.error('计算存储大小失败', error)
      return 0
    }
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