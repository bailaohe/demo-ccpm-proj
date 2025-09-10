/**
 * 用户相关类型定义
 */

export interface User {
  id: string
  username: string
  email: string
  avatarUrl?: string
  createdAt: string
  updatedAt: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  email: string
  password: string
}

export interface LoginResponse {
  user: User
  token: string
  expiresIn: number
}

export interface UpdateProfileRequest {
  email?: string
  avatarUrl?: string
}