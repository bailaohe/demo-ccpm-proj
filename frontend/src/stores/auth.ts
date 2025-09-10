import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api/auth'
import type { User, LoginRequest, RegisterRequest } from '@/types/user'

/**
 * 用户认证状态管理
 */
export const useAuthStore = defineStore('auth', () => {
  // 状态
  const user = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem('token'))
  const loading = ref(false)
  const error = ref<string | null>(null)

  // 计算属性
  const isAuthenticated = computed(() => !!token.value && !!user.value)

  // 初始化用户信息
  const initUser = () => {
    const savedUser = localStorage.getItem('user')
    if (savedUser && token.value) {
      try {
        user.value = JSON.parse(savedUser)
      } catch (e) {
        console.error('解析用户信息失败:', e)
        logout()
      }
    }
  }

  // 登录
  const login = async (credentials: LoginRequest) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await authApi.login(credentials)
      const { user: userData, token: userToken } = response.data.data!
      
      // 保存用户信息和token
      user.value = userData
      token.value = userToken
      localStorage.setItem('token', userToken)
      localStorage.setItem('user', JSON.stringify(userData))
      
      return userData
    } catch (err: any) {
      error.value = err.message || '登录失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 注册
  const register = async (registerData: RegisterRequest) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await authApi.register(registerData)
      const { user: userData, token: userToken } = response.data.data!
      
      // 保存用户信息和token
      user.value = userData
      token.value = userToken
      localStorage.setItem('token', userToken)
      localStorage.setItem('user', JSON.stringify(userData))
      
      return userData
    } catch (err: any) {
      error.value = err.message || '注册失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 获取用户资料
  const fetchProfile = async () => {
    if (!token.value) return null
    
    try {
      const response = await authApi.getProfile()
      const userData = response.data.data!
      user.value = userData
      localStorage.setItem('user', JSON.stringify(userData))
      return userData
    } catch (err: any) {
      console.error('获取用户资料失败:', err)
      // 如果token无效，自动登出
      if (err.response?.status === 401) {
        logout()
      }
      throw err
    }
  }

  // 更新用户资料
  const updateProfile = async (updateData: { email?: string; avatarUrl?: string }) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await authApi.updateProfile(updateData)
      const userData = response.data.data!
      user.value = userData
      localStorage.setItem('user', JSON.stringify(userData))
      return userData
    } catch (err: any) {
      error.value = err.message || '更新资料失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  // 登出
  const logout = async () => {
    try {
      // 调用登出API（可选）
      if (token.value) {
        await authApi.logout().catch(() => {
          // 忽略登出API错误，继续清理本地状态
        })
      }
    } finally {
      // 清理状态
      user.value = null
      token.value = null
      error.value = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
  }

  // 清除错误
  const clearError = () => {
    error.value = null
  }

  return {
    // 状态
    user,
    token,
    loading,
    error,
    // 计算属性
    isAuthenticated,
    // 方法
    initUser,
    login,
    register,
    fetchProfile,
    updateProfile,
    logout,
    clearError
  }
})