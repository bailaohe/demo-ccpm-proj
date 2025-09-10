import { request } from './request'
import type { Todo, CreateTodoRequest, UpdateTodoRequest, TodoFilters, TodoStats } from '@/types/todo'
import type { PaginatedResponse, PaginationParams } from '@/types/api'

/**
 * 待办事项相关API
 */
export const todoApi = {
  /**
   * 获取待办事项列表
   */
  getTodos: (params?: TodoFilters & PaginationParams) => {
    return request.get<PaginatedResponse<Todo>>('/api/tasks', { params })
  },

  /**
   * 创建待办事项
   */
  createTodo: (data: CreateTodoRequest) => {
    return request.post<Todo>('/api/tasks', data)
  },

  /**
   * 获取待办事项详情
   */
  getTodoById: (id: string) => {
    return request.get<Todo>(`/api/tasks/${id}`)
  },

  /**
   * 更新待办事项
   */
  updateTodo: (id: string, data: UpdateTodoRequest) => {
    return request.put<Todo>(`/api/tasks/${id}`, data)
  },

  /**
   * 删除待办事项
   */
  deleteTodo: (id: string) => {
    return request.delete(`/api/tasks/${id}`)
  },

  /**
   * 切换待办事项状态
   */
  toggleTodo: (id: string) => {
    return request.patch<Todo>(`/api/tasks/${id}/toggle`)
  },

  /**
   * 获取待办事项统计
   */
  getStats: () => {
    return request.get<TodoStats>('/api/tasks/stats')
  }
}