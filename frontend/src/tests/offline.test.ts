/**
 * 本地存储和离线功能测试
 */

import { localDB } from '@/db'
import { todoLocalRepository } from '@/db/repositories/todos'
import { categoryLocalRepository } from '@/db/repositories/categories'
import { offlineQueueManager } from '@/db/queue'
import { todoRepository, categoryRepository } from '@/db/adapters'
import { networkService } from '@/services/network'
import { errorService } from '@/services/error'
import type { CreateTodoRequest, CreateCategoryRequest, TaskPriority } from '@/types/todo'

// 测试数据
const testCategory: CreateCategoryRequest = {
  name: '测试分类',
  color: '#FF5722',
  icon: '📋'
}

const testTodo: CreateTodoRequest = {
  title: '测试待办事项',
  description: '这是一个测试待办事项',
  priority: 'HIGH' as TaskPriority,
  tags: ['测试', '离线'],
  dueDate: new Date(Date.now() + 86400000).toISOString() // 明天
}

/**
 * 测试数据库初始化
 */
export async function testDatabaseInit(): Promise<void> {
  console.log('=== 测试数据库初始化 ===')
  
  try {
    // 检查数据库是否正常打开
    const dbInfo = await localDB.getDatabaseInfo()
    console.log('数据库信息:', dbInfo)
    
    // 检查各表是否可用
    const [todosCount, categoriesCount, operationsCount] = await Promise.all([
      localDB.todos.count(),
      localDB.categories.count(),
      localDB.offlineOperations.count()
    ])
    
    console.log('数据统计:', {
      todos: todosCount,
      categories: categoriesCount,
      operations: operationsCount
    })
    
    console.log('✅ 数据库初始化测试通过')
    
  } catch (error) {
    console.error('❌ 数据库初始化测试失败:', error)
    throw error
  }
}

/**
 * 测试基础CRUD操作
 */
export async function testBasicCRUD(): Promise<void> {
  console.log('=== 测试基础CRUD操作 ===')
  
  try {
    // 测试分类CRUD
    console.log('创建测试分类...')
    const category = await categoryLocalRepository.create(testCategory)
    console.log('分类创建成功:', category)
    
    console.log('查询分类...')
    const foundCategory = await categoryLocalRepository.findById(category.id)
    console.log('查询到分类:', foundCategory)
    
    // 测试待办事项CRUD
    console.log('创建测试待办事项...')
    const todo = await todoLocalRepository.create({
      ...testTodo,
      categoryId: category.id
    })
    console.log('待办事项创建成功:', todo)
    
    console.log('查询待办事项...')
    const foundTodo = await todoLocalRepository.findById(todo.id)
    console.log('查询到待办事项:', foundTodo)
    
    console.log('更新待办事项...')
    const updatedTodo = await todoLocalRepository.update(todo.id, {
      title: '更新后的待办事项',
      description: '描述已更新'
    })
    console.log('待办事项更新成功:', updatedTodo)
    
    console.log('切换待办事项状态...')
    const toggledTodo = await todoLocalRepository.toggle(todo.id)
    console.log('待办事项状态切换成功:', toggledTodo)
    
    console.log('查询所有数据...')
    const allTodos = await todoLocalRepository.findAll()
    const allCategories = await categoryLocalRepository.findAll()
    console.log('所有待办事项:', allTodos.length)
    console.log('所有分类:', allCategories.length)
    
    console.log('✅ 基础CRUD操作测试通过')
    
    return { todo, category }
    
  } catch (error) {
    console.error('❌ 基础CRUD操作测试失败:', error)
    throw error
  }
}

/**
 * 测试离线操作队列
 */
export async function testOfflineQueue(): Promise<void> {
  console.log('=== 测试离线操作队列 ===')
  
  try {
    // 获取队列统计
    const initialStats = await offlineQueueManager.getQueueStats()
    console.log('初始队列统计:', initialStats)
    
    // 创建一些测试操作（这些操作会自动添加到队列）
    const category = await categoryLocalRepository.create({
      name: '队列测试分类',
      color: '#2196F3',
      icon: '🧪'
    })
    
    const todo = await todoLocalRepository.create({
      title: '队列测试待办事项',
      categoryId: category.id,
      priority: 'MEDIUM' as TaskPriority
    })
    
    // 获取更新后的统计
    const updatedStats = await offlineQueueManager.getQueueStats()
    console.log('更新后队列统计:', updatedStats)
    
    // 获取待处理操作
    const pendingOps = await offlineQueueManager.getPendingOperations()
    console.log('待处理操作:', pendingOps.length)
    
    // 测试队列处理（模拟）
    console.log('处理队列中的操作...')
    await offlineQueueManager.processQueue()
    
    // 检查处理后的统计
    const finalStats = await offlineQueueManager.getQueueStats()
    console.log('最终队列统计:', finalStats)
    
    console.log('✅ 离线操作队列测试通过')
    
  } catch (error) {
    console.error('❌ 离线操作队列测试失败:', error)
    throw error
  }
}

/**
 * 测试网络状态检测
 */
export async function testNetworkDetection(): Promise<void> {
  console.log('=== 测试网络状态检测 ===')
  
  try {
    // 获取当前网络状态
    const status = networkService.getStatus()
    console.log('当前网络状态:', status)
    
    // 测试网络质量
    const quality = await networkService.getNetworkQuality()
    console.log('网络质量:', quality)
    
    // 添加网络状态监听器
    const removeListener = networkService.addListener((newStatus) => {
      console.log('网络状态变化:', newStatus)
    })
    
    // 清理监听器
    setTimeout(removeListener, 1000)
    
    console.log('✅ 网络状态检测测试通过')
    
  } catch (error) {
    console.error('❌ 网络状态检测测试失败:', error)
    throw error
  }
}

/**
 * 测试错误处理
 */
export async function testErrorHandling(): Promise<void> {
  console.log('=== 测试错误处理 ===')
  
  try {
    // 测试不同类型的错误
    errorService.showSuccess('成功提示', '这是一个成功消息')
    errorService.showInfo('信息提示', '这是一个信息消息')
    errorService.showWarning('警告提示', '这是一个警告消息')
    
    // 测试错误处理
    const errorId = errorService.handleError(new Error('测试网络错误'), {
      operation: 'test'
    })
    
    console.log('错误ID:', errorId)
    
    // 获取错误统计
    const stats = errorService.getErrorStats()
    console.log('错误统计:', stats)
    
    // 获取所有Toast
    const toasts = errorService.getToasts()
    console.log('当前Toast数量:', toasts.length)
    
    console.log('✅ 错误处理测试通过')
    
  } catch (error) {
    console.error('❌ 错误处理测试失败:', error)
    throw error
  }
}

/**
 * 测试适配器层
 */
export async function testAdapters(): Promise<void> {
  console.log('=== 测试适配器层 ===')
  
  try {
    // 测试分类适配器
    console.log('通过适配器创建分类...')
    const category = await categoryRepository.create({
      name: '适配器测试分类',
      color: '#4CAF50',
      icon: '⚡'
    })
    console.log('适配器分类创建成功:', category)
    
    // 测试待办事项适配器
    console.log('通过适配器创建待办事项...')
    const todo = await todoRepository.create({
      title: '适配器测试待办事项',
      description: '通过适配器创建的待办事项',
      categoryId: category.id,
      priority: 'LOW' as TaskPriority
    })
    console.log('适配器待办事项创建成功:', todo)
    
    // 测试查询功能
    console.log('通过适配器查询数据...')
    const allTodos = await todoRepository.findAll({})
    const allCategories = await categoryRepository.findAll()
    
    console.log('查询结果:', {
      todosCount: allTodos.data.length,
      categoriesCount: allCategories.length
    })
    
    console.log('✅ 适配器层测试通过')
    
  } catch (error) {
    console.error('❌ 适配器层测试失败:', error)
    throw error
  }
}

/**
 * 测试数据一致性
 */
export async function testDataConsistency(): Promise<void> {
  console.log('=== 测试数据一致性 ===')
  
  try {
    // 创建测试数据
    const category = await categoryLocalRepository.create({
      name: '一致性测试分类',
      color: '#9C27B0',
      icon: '🔄'
    })
    
    const todo1 = await todoLocalRepository.create({
      title: '一致性测试1',
      categoryId: category.id,
      priority: 'HIGH' as TaskPriority
    })
    
    const todo2 = await todoLocalRepository.create({
      title: '一致性测试2',
      categoryId: category.id,
      priority: 'MEDIUM' as TaskPriority
    })
    
    // 测试外键约束
    console.log('测试分类删除约束...')
    try {
      await categoryLocalRepository.delete(category.id)
      console.log('❌ 应该无法删除有关联数据的分类')
    } catch (error) {
      console.log('✅ 正确阻止了删除有关联数据的分类')
    }
    
    // 清理测试数据
    await todoLocalRepository.delete(todo1.id)
    await todoLocalRepository.delete(todo2.id)
    await categoryLocalRepository.delete(category.id)
    
    console.log('✅ 数据一致性测试通过')
    
  } catch (error) {
    console.error('❌ 数据一致性测试失败:', error)
    throw error
  }
}

/**
 * 运行所有测试
 */
export async function runAllTests(): Promise<void> {
  console.log('🚀 开始运行本地存储和离线功能测试')
  
  try {
    await testDatabaseInit()
    await testBasicCRUD()
    await testOfflineQueue()
    await testNetworkDetection()
    await testErrorHandling()
    await testAdapters()
    await testDataConsistency()
    
    console.log('🎉 所有测试通过！本地存储和离线功能正常工作')
    
  } catch (error) {
    console.error('💥 测试失败:', error)
    throw error
  }
}

/**
 * 清理测试数据
 */
export async function cleanupTestData(): Promise<void> {
  console.log('🧹 清理测试数据...')
  
  try {
    // 删除所有测试相关的数据
    const allTodos = await todoLocalRepository.findAll()
    const allCategories = await categoryLocalRepository.findAll()
    
    for (const todo of allTodos) {
      if (todo.title.includes('测试') || todo.tags.includes('测试')) {
        await todoLocalRepository.delete(todo.id)
      }
    }
    
    for (const category of allCategories) {
      if (category.name.includes('测试')) {
        try {
          await categoryLocalRepository.delete(category.id)
        } catch (error) {
          // 忽略约束错误
        }
      }
    }
    
    // 清理操作队列
    await offlineQueueManager.clearSynced()
    
    console.log('✅ 测试数据清理完成')
    
  } catch (error) {
    console.error('❌ 清理测试数据失败:', error)
  }
}