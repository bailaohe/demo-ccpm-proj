import { request } from './request'
import type { Category, CreateCategoryRequest, UpdateCategoryRequest } from '@/types/category'

/**
 * 分类相关API
 */
export const categoryApi = {
  /**
   * 获取分类列表
   */
  getCategories: () => {
    return request.get<Category[]>('/api/categories')
  },

  /**
   * 创建分类
   */
  createCategory: (data: CreateCategoryRequest) => {
    return request.post<Category>('/api/categories', data)
  },

  /**
   * 获取分类详情
   */
  getCategoryById: (id: string) => {
    return request.get<Category>(`/api/categories/${id}`)
  },

  /**
   * 更新分类
   */
  updateCategory: (id: string, data: UpdateCategoryRequest) => {
    return request.put<Category>(`/api/categories/${id}`, data)
  },

  /**
   * 删除分类
   */
  deleteCategory: (id: string) => {
    return request.delete(`/api/categories/${id}`)
  }
}