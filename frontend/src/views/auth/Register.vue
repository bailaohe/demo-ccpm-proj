<template>
  <div class="register-page">
    <van-nav-bar
      title="用户注册"
      left-arrow
      @click-left="$router.back()"
    />
    
    <div class="register-form">
      <div class="logo">
        <h1>📝</h1>
        <h2>待办事项</h2>
      </div>

      <van-form @submit="handleRegister">
        <van-cell-group inset>
          <van-field
            v-model="form.username"
            name="username"
            label="用户名"
            placeholder="请输入用户名"
            :rules="[{ required: true, message: '请输入用户名' }]"
            left-icon="user-o"
          />
          
          <van-field
            v-model="form.email"
            name="email"
            label="邮箱"
            placeholder="请输入邮箱"
            :rules="[
              { required: true, message: '请输入邮箱' },
              { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '邮箱格式不正确' }
            ]"
            left-icon="envelop-o"
          />
          
          <van-field
            v-model="form.password"
            type="password"
            name="password"
            label="密码"
            placeholder="请输入密码"
            :rules="[
              { required: true, message: '请输入密码' },
              { min: 6, message: '密码至少6位' }
            ]"
            left-icon="lock"
          />
          
          <van-field
            v-model="form.confirmPassword"
            type="password"
            name="confirmPassword"
            label="确认密码"
            placeholder="请再次输入密码"
            :rules="[
              { required: true, message: '请确认密码' },
              { validator: validateConfirmPassword }
            ]"
            left-icon="lock"
          />
        </van-cell-group>

        <div class="submit-section">
          <van-button
            round
            block
            type="primary"
            native-type="submit"
            :loading="loading"
            class="register-btn"
          >
            注册
          </van-button>
        </div>
      </van-form>

      <div class="login-link">
        <span>已有账号？</span>
        <router-link to="/login" class="link">立即登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast } from 'vant'
import { authApi } from '@/api/auth'

const router = useRouter()

const loading = ref(false)
const form = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const validateConfirmPassword = (value: string) => {
  if (value !== form.password) {
    return '两次密码输入不一致'
  }
  return true
}

const handleRegister = async () => {
  loading.value = true
  
  try {
    await authApi.register({
      username: form.username,
      email: form.email,
      password: form.password
    })
    
    showSuccessToast('注册成功！')
    
    // 注册成功后跳转到登录页
    setTimeout(() => {
      router.push('/login')
    }, 1500)
    
  } catch (error: any) {
    showToast({
      message: error.response?.data?.message || '注册失败，请重试',
      type: 'fail'
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.register-form {
  padding: 2rem 1rem;
}

.logo {
  text-align: center;
  margin-bottom: 2rem;
  color: white;
}

.logo h1 {
  font-size: 3rem;
  margin: 0;
}

.logo h2 {
  font-size: 1.5rem;
  margin: 0.5rem 0 0 0;
  font-weight: 300;
}

.submit-section {
  padding: 1.5rem;
}

.register-btn {
  height: 3rem;
  background: #667eea;
  border: none;
}

.login-link {
  text-align: center;
  padding-top: 1rem;
  color: rgba(255, 255, 255, 0.8);
}

.link {
  color: #ffd700;
  text-decoration: none;
  margin-left: 0.5rem;
}

:deep(.van-cell-group) {
  margin: 0;
  border-radius: 0.5rem;
}

:deep(.van-field__left-icon) {
  margin-right: 0.5rem;
}
</style>