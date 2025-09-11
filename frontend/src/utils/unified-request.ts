import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { Platform, platformDetector } from './platform'
import { unifiedStorage } from './unified-storage'
import { unifiedAPI, type RequestOptions, type RequestResponse } from './unified-api'
import type { ApiResponse } from '@/types/api'

/**
 * 统一HTTP客户端接口
 */
export interface IHttpClient {
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<ApiResponse<T>>>
  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<ApiResponse<T>>>
  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<ApiResponse<T>>>
  patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<ApiResponse<T>>>
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<ApiResponse<T>>>
}

/**
 * 网络状态管理
 */
class NetworkStatusManager {
  private isOnline: boolean = true
  private listeners: Set<(isOnline: boolean) => void> = new Set()

  constructor() {
    this.initNetworkMonitoring()
  }

  private initNetworkMonitoring() {
    const platform = platformDetector.platform

    if (platform === Platform.H5 || platform === Platform.DESKTOP) {
      // H5环境网络监听
      window.addEventListener('online', () => {
        this.updateOnlineStatus(true)
      })
      
      window.addEventListener('offline', () => {
        this.updateOnlineStatus(false)
      })
      
      this.isOnline = navigator.onLine
    } else if (platform === Platform.WECHAT_MINI) {
      // 微信小程序网络监听
      wx.onNetworkStatusChange((res: any) => {
        this.updateOnlineStatus(res.isConnected)
      })
      
      // 获取初始网络状态
      wx.getNetworkType({
        success: (res: any) => {
          this.isOnline = res.networkType !== 'none'
        }
      })
    }
  }

  private updateOnlineStatus(isOnline: boolean) {
    if (this.isOnline !== isOnline) {
      this.isOnline = isOnline
      this.listeners.forEach(listener => listener(isOnline))
    }
  }

  getNetworkStatus(): boolean {
    return this.isOnline
  }

  onNetworkStatusChange(listener: (isOnline: boolean) => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

/**
 * H5 HTTP客户端适配器
 */
class H5HttpClientAdapter implements IHttpClient {
  private instance: typeof axios

  constructor() {
    this.instance = axios.create({
      baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    this.setupInterceptors()
  }

  private async setupInterceptors() {
    // 请求拦截器
    this.instance.interceptors.request.use(
      async (config) => {
        // 添加认证token
        const token = await unifiedStorage.getItem('token')
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      },
      (error) => {
        return Promise.reject(error)
      }
    )

    // 响应拦截器
    this.instance.interceptors.response.use(
      (response: AxiosResponse<ApiResponse>) => {
        const { data } = response
        if (data.success) {
          return response
        } else {
          return Promise.reject(new Error(data.message || '请求失败'))
        }
      },
      async (error) => {
        if (error.response) {
          const { status, data } = error.response
          
          switch (status) {
            case 401:
              // 未授权，清除token
              await unifiedStorage.removeItem('token')
              await unifiedStorage.removeItem('user')
              break
            case 403:
              error.message = '没有权限访问此资源'
              break
            case 404:
              error.message = '请求的资源不存在'
              break
            case 500:
              error.message = '服务器内部错误'
              break
            default:
              error.message = data?.message || `请求失败 (${status})`
          }
        } else if (error.request) {
          error.message = '网络连接失败，请检查网络设置'
        } else {
          error.message = error.message || '请求配置错误'
        }
        
        return Promise.reject(error)
      }
    )
  }

  public get<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.get(url, config)
  }

  public post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.post(url, data, config)
  }

  public put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.put(url, data, config)
  }

  public patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.patch(url, data, config)
  }

  public delete<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.delete(url, config)
  }
}

/**
 * 小程序HTTP客户端适配器
 */
class MiniProgramHttpClientAdapter implements IHttpClient {
  private baseURL: string

  constructor() {
    this.baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
  }

  private async makeRequest<T>(
    url: string,
    method: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    const token = await unifiedStorage.getItem('token')
    const headers = {
      'Content-Type': 'application/json',
      ...config?.headers
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const requestOptions: RequestOptions = {
      url: url.startsWith('http') ? url : `${this.baseURL}${url}`,
      method: method as any,
      data,
      header: headers,
      timeout: config?.timeout || 10000
    }

    try {
      const response = await unifiedAPI.request(requestOptions)
      
      // 转换为axios格式的响应
      const axiosResponse: AxiosResponse<ApiResponse<T>> = {
        data: response.data,
        status: response.statusCode,
        statusText: response.statusCode === 200 ? 'OK' : 'Error',
        headers: response.header,
        config: config as any,
        request: {}
      }

      // 检查业务逻辑成功状态
      if (response.data && typeof response.data === 'object' && 'success' in response.data) {
        if (response.data.success) {
          return axiosResponse
        } else {
          throw new Error(response.data.message || '请求失败')
        }
      }

      return axiosResponse
    } catch (error: any) {
      // 处理特定错误
      if (error.statusCode === 401) {
        await unifiedStorage.removeItem('token')
        await unifiedStorage.removeItem('user')
      }

      // 重新抛出错误，保持与axios格式一致
      const axiosError = new Error(error.message || '网络请求失败')
      ;(axiosError as any).response = {
        status: error.statusCode || 0,
        data: error.data
      }
      throw axiosError
    }
  }

  public async get<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.makeRequest<T>(url, 'GET', undefined, config)
  }

  public async post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.makeRequest<T>(url, 'POST', data, config)
  }

  public async put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.makeRequest<T>(url, 'PUT', data, config)
  }

  public async patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.makeRequest<T>(url, 'PATCH', data, config)
  }

  public async delete<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.makeRequest<T>(url, 'DELETE', undefined, config)
  }
}

/**
 * HTTP客户端工厂
 */
class HttpClientFactory {
  private clients: Map<Platform, IHttpClient> = new Map()

  constructor() {
    // 注册HTTP客户端适配器
    this.clients.set(Platform.H5, new H5HttpClientAdapter())
    this.clients.set(Platform.DESKTOP, new H5HttpClientAdapter())
    this.clients.set(Platform.APP, new H5HttpClientAdapter())
    
    // 小程序环境使用统一的小程序适配器
    const miniAdapter = new MiniProgramHttpClientAdapter()
    this.clients.set(Platform.WECHAT_MINI, miniAdapter)
    this.clients.set(Platform.ALIPAY_MINI, miniAdapter)
    this.clients.set(Platform.BAIDU_MINI, miniAdapter)
    this.clients.set(Platform.TOUTIAO_MINI, miniAdapter)
    this.clients.set(Platform.QQ_MINI, miniAdapter)
  }

  /**
   * 获取当前平台的HTTP客户端
   */
  getClient(): IHttpClient {
    const platform = platformDetector.platform
    const client = this.clients.get(platform)
    
    if (!client) {
      console.warn(`未找到平台 ${platform} 的HTTP客户端，使用默认客户端`)
      return new H5HttpClientAdapter()
    }
    
    return client
  }

  /**
   * 注册新的客户端
   */
  registerClient(platform: Platform, client: IHttpClient) {
    this.clients.set(platform, client)
  }
}

/**
 * 统一HTTP客户端
 */
export class UnifiedHttpClient implements IHttpClient {
  private factory: HttpClientFactory
  private client: IHttpClient
  private networkManager: NetworkStatusManager

  constructor() {
    this.factory = new HttpClientFactory()
    this.client = this.factory.getClient()
    this.networkManager = new NetworkStatusManager()
  }

  /**
   * 检查网络状态
   */
  private checkNetworkStatus(): boolean {
    return this.networkManager.getNetworkStatus()
  }

  /**
   * 网络状态监听
   */
  onNetworkStatusChange(listener: (isOnline: boolean) => void) {
    return this.networkManager.onNetworkStatusChange(listener)
  }

  /**
   * 获取网络状态
   */
  isOnline(): boolean {
    return this.networkManager.getNetworkStatus()
  }

  public async get<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    if (!this.checkNetworkStatus()) {
      throw new Error('网络连接不可用')
    }
    return this.client.get<T>(url, config)
  }

  public async post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    if (!this.checkNetworkStatus()) {
      throw new Error('网络连接不可用')
    }
    return this.client.post<T>(url, data, config)
  }

  public async put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    if (!this.checkNetworkStatus()) {
      throw new Error('网络连接不可用')
    }
    return this.client.put<T>(url, data, config)
  }

  public async patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    if (!this.checkNetworkStatus()) {
      throw new Error('网络连接不可用')
    }
    return this.client.patch<T>(url, data, config)
  }

  public async delete<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    if (!this.checkNetworkStatus()) {
      throw new Error('网络连接不可用')
    }
    return this.client.delete<T>(url, config)
  }

  /**
   * 重新初始化客户端
   */
  reinitialize() {
    this.client = this.factory.getClient()
  }
}

// 导出统一HTTP客户端实例
export const unifiedRequest = new UnifiedHttpClient()

// 向后兼容：保持原有接口
export class HttpClient implements IHttpClient {
  public async get<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return unifiedRequest.get<T>(url, config)
  }

  public async post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return unifiedRequest.post<T>(url, data, config)
  }

  public async put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return unifiedRequest.put<T>(url, data, config)
  }

  public async patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return unifiedRequest.patch<T>(url, data, config)
  }

  public async delete<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return unifiedRequest.delete<T>(url, config)
  }
}

// 导出HTTP客户端实例
export const request = new HttpClient()

// 导出网络状态管理器
export const networkStatusManager = new NetworkStatusManager()