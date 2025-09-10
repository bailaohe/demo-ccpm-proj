import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import type { ApiResponse } from '@/types/api'

/**
 * HTTP请求客户端配置
 */
class HttpClient {
  private instance: AxiosInstance

  constructor() {
    // 创建axios实例
    this.instance = axios.create({
      baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // 请求拦截器
    this.instance.interceptors.request.use(
      (config) => {
        // 添加认证token
        const token = localStorage.getItem('token')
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
        // 统一处理成功响应
        const { data } = response
        if (data.success) {
          return response
        } else {
          // API返回success: false的情况
          return Promise.reject(new Error(data.message || '请求失败'))
        }
      },
      (error) => {
        // 统一处理错误响应
        if (error.response) {
          const { status, data } = error.response
          
          switch (status) {
            case 401:
              // 未授权，清除token并跳转到登录页
              localStorage.removeItem('token')
              localStorage.removeItem('user')
              window.location.href = '/login'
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

  // GET请求
  public get<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.get(url, config)
  }

  // POST请求
  public post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.post(url, data, config)
  }

  // PUT请求
  public put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.put(url, data, config)
  }

  // PATCH请求
  public patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.patch(url, data, config)
  }

  // DELETE请求
  public delete<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<ApiResponse<T>>> {
    return this.instance.delete(url, config)
  }
}

// 导出HTTP客户端实例
export const request = new HttpClient()