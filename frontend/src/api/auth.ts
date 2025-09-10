import { request } from './request'
import type { User, LoginRequest, RegisterRequest, LoginResponse, UpdateProfileRequest } from '@/types/user'

/**
 * 用户认证相关API
 */
export const authApi = {
  /**
   * 用户登录
   */
  login: (data: LoginRequest) => {
    return request.post<LoginResponse>('/api/auth/login', data)
  },

  /**
   * 用户注册
   */
  register: (data: RegisterRequest) => {
    return request.post<LoginResponse>('/api/auth/register', data)
  },

  /**
   * 获取当前用户信息
   */
  getProfile: () => {
    return request.get<User>('/api/user/profile')
  },

  /**
   * 更新用户资料
   */
  updateProfile: (data: UpdateProfileRequest) => {
    return request.put<User>('/api/user/profile', data)
  },

  /**
   * 用户登出
   */
  logout: () => {
    return request.post('/api/auth/logout')
  }
}