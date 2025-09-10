import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { todoApi } from '@/api/todos'
import type { Todo, CreateTodoRequest, UpdateTodoRequest, TodoFilters, TodoStats, TaskStatus } from '@/types/todo'

/**
 * 待办事项状态管理
 */
export const useTodosStore = defineStore('todos', () => {
  // 状态
  const todos = ref<Todo[]>([])
  const stats = ref<TodoStats>({
    total: 0,
    completed: 0,
    pending: 0,
    overdue: 0,
    todayDue: 0
  })
  const loading = ref(false)
  const error = ref<string | null>(null)
  const filters = ref<TodoFilters>({
    status: undefined,
    categoryId: undefined,
    priority: undefined,
    tags: undefined
  })

  // 分页状态
  const currentPage = ref(0)
  const totalPages = ref(0)
  const hasMore = ref(true)

  // 计算属性
  const pendingTodos = computed(() => 
    todos.value.filter(todo => todo.status === TaskStatus.PENDING)
  )
  
  const completedTodos = computed(() => 
    todos.value.filter(todo => todo.status === TaskStatus.COMPLETED)
  )

  const filteredTodos = computed(() => {
    let result = todos.value
    
    if (filters.value.status) {
      result = result.filter(todo => todo.status === filters.value.status)
    }
    
    if (filters.value.categoryId) {
      result = result.filter(todo => todo.categoryId === filters.value.categoryId)
    }
    
    if (filters.value.priority) {
      result = result.filter(todo => todo.priority === filters.value.priority)
    }
    
    if (filters.value.tags && filters.value.tags.length > 0) {
      result = result.filter(todo => 
        filters.value.tags!.some(tag => todo.tags.includes(tag))
      )
    }
    
    return result
  })

  // 获取待办事项列表
  const fetchTodos = async (refresh = false) => {
    if (refresh) {
      currentPage.value = 0
      hasMore.value = true
    }
    
    if (!hasMore.value && !refresh) return

    loading.value = true
    error.value = null
    
    try {
      const response = await todoApi.getTodos({
        ...filters.value,
        page: currentPage.value,
        size: 20
      })
      
      const { content, totalPages: total, last } = response.data.data!
      
      if (refresh) {
        todos.value = content
      } else {
        todos.value.push(...content)
      }
      
      totalPages.value = total
      hasMore.value = !last
      currentPage.value++
      
    } catch (err: any) {
      error.value = err.message || '获取待办事项失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 创建待办事项
  const createTodo = async (todoData: CreateTodoRequest) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await todoApi.createTodo(todoData)
      const newTodo = response.data.data!
      
      // 将新待办事项添加到列表开头
      todos.value.unshift(newTodo)
      
      // 更新统计
      await fetchStats()
      
      return newTodo
    } catch (err: any) {
      error.value = err.message || '创建待办事项失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 更新待办事项
  const updateTodo = async (id: string, updateData: UpdateTodoRequest) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await todoApi.updateTodo(id, updateData)
      const updatedTodo = response.data.data!
      
      // 更新列表中的待办事项
      const index = todos.value.findIndex(todo => todo.id === id)
      if (index !== -1) {
        todos.value[index] = updatedTodo
      }
      
      return updatedTodo
    } catch (err: any) {
      error.value = err.message || '更新待办事项失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 删除待办事项
  const deleteTodo = async (id: string) => {
    loading.value = true
    error.value = null
    
    try {
      await todoApi.deleteTodo(id)
      
      // 从列表中移除
      todos.value = todos.value.filter(todo => todo.id !== id)
      
      // 更新统计
      await fetchStats()
      
    } catch (err: any) {
      error.value = err.message || '删除待办事项失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 切换待办事项状态
  const toggleTodo = async (id: string) => {
    try {
      const response = await todoApi.toggleTodo(id)
      const updatedTodo = response.data.data!
      
      // 更新列表中的待办事项
      const index = todos.value.findIndex(todo => todo.id === id)
      if (index !== -1) {
        todos.value[index] = updatedTodo
      }
      
      // 更新统计
      await fetchStats()
      
      return updatedTodo
    } catch (err: any) {
      error.value = err.message || '更新状态失败'
      throw err
    }
  }

  // 获取统计数据
  const fetchStats = async () => {
    try {
      const response = await todoApi.getStats()
      stats.value = response.data.data!
    } catch (err: any) {
      console.error('获取统计数据失败:', err)
    }
  }

  // 设置过滤条件
  const setFilters = (newFilters: Partial<TodoFilters>) => {
    filters.value = { ...filters.value, ...newFilters }
  }

  // 清除过滤条件
  const clearFilters = () => {
    filters.value = {
      status: undefined,
      categoryId: undefined,
      priority: undefined,
      tags: undefined
    }
  }

  // 刷新数据
  const refresh = async () => {
    await Promise.all([
      fetchTodos(true),
      fetchStats()
    ])
  }

  // 清除错误
  const clearError = () => {
    error.value = null
  }

  return {
    // 状态
    todos,
    stats,
    loading,
    error,
    filters,
    currentPage,
    totalPages,
    hasMore,
    // 计算属性
    pendingTodos,
    completedTodos,
    filteredTodos,
    // 方法
    fetchTodos,
    createTodo,
    updateTodo,
    deleteTodo,
    toggleTodo,
    fetchStats,
    setFilters,
    clearFilters,
    refresh,
    clearError
  }
})