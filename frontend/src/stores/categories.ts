import { defineStore } from 'pinia'
import { ref } from 'vue'
import { categoryApi } from '@/api/categories'
import type { Category, CreateCategoryRequest, UpdateCategoryRequest } from '@/types/category'

/**
 * 分类状态管理
 */
export const useCategoriesStore = defineStore('categories', () => {
  // 状态
  const categories = ref<Category[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // 获取分类列表
  const fetchCategories = async () => {
    loading.value = true
    error.value = null
    
    try {
      const response = await categoryApi.getCategories()
      categories.value = response.data.data!
    } catch (err: any) {
      error.value = err.message || '获取分类列表失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 创建分类
  const createCategory = async (categoryData: CreateCategoryRequest) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await categoryApi.createCategory(categoryData)
      const newCategory = response.data.data!
      
      // 添加到列表
      categories.value.push(newCategory)
      
      return newCategory
    } catch (err: any) {
      error.value = err.message || '创建分类失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 更新分类
  const updateCategory = async (id: string, updateData: UpdateCategoryRequest) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await categoryApi.updateCategory(id, updateData)
      const updatedCategory = response.data.data!
      
      // 更新列表中的分类
      const index = categories.value.findIndex(category => category.id === id)
      if (index !== -1) {
        categories.value[index] = updatedCategory
      }
      
      return updatedCategory
    } catch (err: any) {
      error.value = err.message || '更新分类失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 删除分类
  const deleteCategory = async (id: string) => {
    loading.value = true
    error.value = null
    
    try {
      await categoryApi.deleteCategory(id)
      
      // 从列表中移除
      categories.value = categories.value.filter(category => category.id !== id)
      
    } catch (err: any) {
      error.value = err.message || '删除分类失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 根据ID查找分类
  const getCategoryById = (id: string) => {
    return categories.value.find(category => category.id === id)
  }

  // 清除错误
  const clearError = () => {
    error.value = null
  }

  return {
    // 状态
    categories,
    loading,
    error,
    // 方法
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getCategoryById,
    clearError
  }
})