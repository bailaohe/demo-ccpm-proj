/**
 * API相关类型定义
 */

export interface ApiResponse<T = any> {
  success: boolean
  message: string
  data?: T
  error?: string
  timestamp?: string
}

export interface PaginationParams {
  page?: number
  size?: number
}

export interface PaginatedResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

export interface ErrorResponse {
  success: false
  message: string
  error: string
  timestamp: string
}

export interface SuccessResponse<T> {
  success: true
  message: string
  data: T
  timestamp: string
}