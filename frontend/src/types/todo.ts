/**
 * 待办事项相关类型定义
 */

export enum TaskStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED'
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM', 
  HIGH = 'HIGH'
}

export interface Todo {
  id: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  dueDate?: string
  tags: string[]
  categoryId?: string
  userId: string
  createdAt: string
  updatedAt: string
  version: number
}

export interface CreateTodoRequest {
  title: string
  description?: string
  priority?: TaskPriority
  dueDate?: string
  tags?: string[]
  categoryId?: string
}

export interface UpdateTodoRequest {
  title?: string
  description?: string
  priority?: TaskPriority
  dueDate?: string
  tags?: string[]
  categoryId?: string
}

export interface TodoFilters {
  status?: TaskStatus
  categoryId?: string
  priority?: TaskPriority
  tags?: string[]
}

export interface TodoStats {
  total: number
  completed: number
  pending: number
  overdue: number
  todayDue: number
}