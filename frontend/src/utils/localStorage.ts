/**
 * localStorage 工具函数
 * 提供类型安全的本地存储操作
 */

interface StorageOptions {
  expires?: number // 过期时间（毫秒）
}

interface StorageData<T = any> {
  value: T
  expires?: number
  timestamp: number
}

/**
 * localStorage 封装类
 */
class LocalStorage {
  private prefix: string

  constructor(prefix = 'todo_') {
    this.prefix = prefix
  }

  private getKey(key: string): string {
    return `${this.prefix}${key}`
  }

  /**
   * 设置存储项
   */
  setItem<T>(key: string, value: T, options?: StorageOptions): void {
    try {
      const data: StorageData<T> = {
        value,
        timestamp: Date.now(),
        expires: options?.expires ? Date.now() + options.expires : undefined
      }
      
      localStorage.setItem(this.getKey(key), JSON.stringify(data))
    } catch (error) {
      console.warn('localStorage setItem failed:', error)
    }
  }

  /**
   * 获取存储项
   */
  getItem<T>(key: string, defaultValue?: T): T | undefined {
    try {
      const item = localStorage.getItem(this.getKey(key))
      if (!item) {
        return defaultValue
      }

      const data: StorageData<T> = JSON.parse(item)
      
      // 检查是否过期
      if (data.expires && Date.now() > data.expires) {
        this.removeItem(key)
        return defaultValue
      }

      return data.value
    } catch (error) {
      console.warn('localStorage getItem failed:', error)
      return defaultValue
    }
  }

  /**
   * 移除存储项
   */
  removeItem(key: string): void {
    try {
      localStorage.removeItem(this.getKey(key))
    } catch (error) {
      console.warn('localStorage removeItem failed:', error)
    }
  }

  /**
   * 清空所有带前缀的存储项
   */
  clear(): void {
    try {
      const keys = Object.keys(localStorage).filter(key => 
        key.startsWith(this.prefix)
      )
      keys.forEach(key => localStorage.removeItem(key))
    } catch (error) {
      console.warn('localStorage clear failed:', error)
    }
  }

  /**
   * 检查存储项是否存在
   */
  hasItem(key: string): boolean {
    try {
      return localStorage.getItem(this.getKey(key)) !== null
    } catch (error) {
      console.warn('localStorage hasItem failed:', error)
      return false
    }
  }

  /**
   * 获取所有带前缀的存储项键名
   */
  keys(): string[] {
    try {
      return Object.keys(localStorage)
        .filter(key => key.startsWith(this.prefix))
        .map(key => key.replace(this.prefix, ''))
    } catch (error) {
      console.warn('localStorage keys failed:', error)
      return []
    }
  }

  /**
   * 获取存储大小（估算）
   */
  size(): number {
    try {
      let size = 0
      for (const key in localStorage) {
        if (key.startsWith(this.prefix)) {
          size += (localStorage[key] || '').length + key.length
        }
      }
      return size
    } catch (error) {
      console.warn('localStorage size failed:', error)
      return 0
    }
  }
}

// 创建默认实例
const storage = new LocalStorage()

/**
 * 响应式 localStorage Hook
 */
export function useLocalStorage<T>(
  key: string,
  defaultValue?: T,
  options?: StorageOptions
) {
  // 获取初始值
  const initialValue = storage.getItem<T>(key, defaultValue)
  
  // 设置值
  const setValue = (value: T) => {
    storage.setItem(key, value, options)
  }

  // 移除值
  const removeValue = () => {
    storage.removeItem(key)
  }

  return {
    value: initialValue,
    setValue,
    removeValue
  }
}

export default storage
export { LocalStorage }