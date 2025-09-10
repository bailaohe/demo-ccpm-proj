<template>
  <div class="login-page">
    <AppHeader title="登录" show-back-button />
    
    <div class="login-content">
      <!-- Logo区域 -->
      <div class="logo-section">
        <div class="logo">
          <van-icon name="orders-o" size="48" color="#1989fa" />
        </div>
        <h1>待办事项</h1>
        <p>高效管理您的日常任务</p>
      </div>
      
      <!-- 登录表单 -->
      <van-form @submit="handleLogin">
        <van-cell-group inset>
          <van-field
            v-model="form.username"
            name="username"
            label="用户名"
            placeholder="请输入用户名"
            :rules="[{ required: true, message: '请输入用户名' }]"
            left-icon="manager-o"
            clearable
          />
          
          <van-field
            v-model="form.password"
            name="password"
            label="密码"
            type="password"
            placeholder="请输入密码"
            :rules="[{ required: true, message: '请输入密码' }]"
            left-icon="lock"
            clearable
          />
        </van-cell-group>
        
        <div class="form-actions">
          <van-button
            round
            block
            type="primary"
            native-type="submit"
            :loading="loading"
            loading-text="登录中..."
          >
            登录
          </van-button>
        </div>
      </van-form>
      
      <!-- 注册链接 -->
      <div class="register-link">
        <span>还没有账号？</span>
        <van-button type="primary" plain size="small" @click="goToRegister">
          立即注册
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'
import { useAuthStore } from '@/stores/auth'
import AppHeader from '@/components/common/AppHeader.vue'
import type { LoginRequest } from '@/types/user'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const loading = ref(false)
const form = reactive<LoginRequest>({
  username: '',
  password: ''
})

const handleLogin = async () => {
  if (loading.value) return
  
  loading.value = true
  
  try {
    await authStore.login(form)
    
    showToast({
      type: 'success',
      message: '登录成功'
    })
    
    // 重定向到目标页面或默认页面
    const redirect = route.query.redirect as string
    router.replace(redirect || '/todos')
    
  } catch (error: any) {
    showToast({
      type: 'fail',
      message: error.message || '登录失败'
    })
  } finally {
    loading.value = false
  }
}

const goToRegister = () => {
  const redirect = route.query.redirect as string
  router.push({
    path: '/register',
    query: redirect ? { redirect } : {}
  })
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-content {
  padding: 20px;
  padding-top: calc(46px + 40px); /* 导航栏高度 + padding */
}

.logo-section {
  text-align: center;
  margin-bottom: 40px;
}

.logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  background: white;
  border-radius: 50%;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  margin-bottom: 16px;
}

.logo-section h1 {
  font-size: 28px;
  font-weight: 600;
  color: white;
  margin: 0 0 8px 0;
}

.logo-section p {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
}

.van-cell-group {
  margin-bottom: 24px;
}

.form-actions {
  padding: 0 16px;
  margin-bottom: 24px;
}

.register-link {
  text-align: center;
  padding: 0 16px;
}

.register-link span {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  margin-right: 8px;
}
</style>