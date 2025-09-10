/**
 * 分类相关类型定义
 */

export interface Category {
  id: string
  name: string
  color: string
  icon: string
  createdAt: string
  updatedAt: string
}

export interface CreateCategoryRequest {
  name: string
  color: string
  icon: string
}

export interface UpdateCategoryRequest {
  name?: string
  color?: string
  icon?: string
}