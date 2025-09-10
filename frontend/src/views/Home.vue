<template>
  <div class="home-page">
    <!-- 顶部导航 -->
    <AppHeader title="待办事项" />
    
    <!-- 主要内容 -->
    <div class="home-content">
      <!-- 欢迎卡片 -->
      <div class="welcome-card">
        <div class="welcome-text">
          <h2>欢迎使用待办事项</h2>
          <p>高效管理您的日常任务</p>
        </div>
        <div class="welcome-actions" v-if="!authStore.isAuthenticated">
          <van-button type="primary" round @click="goToLogin">
            立即开始
          </van-button>
        </div>
        <div class="welcome-actions" v-else>
          <van-button type="primary" round @click="goToTodos">
            查看待办
          </van-button>
        </div>
      </div>
      
      <!-- 功能介绍 -->
      <div class="features">
        <div class="feature-item">
          <van-icon name="orders-o" size="32" color="#1989fa" />
          <h3>任务管理</h3>
          <p>轻松创建和管理您的待办事项</p>
        </div>
        
        <div class="feature-item">
          <van-icon name="apps-o" size="32" color="#07c160" />
          <h3>分类整理</h3>
          <p>按分类组织您的任务，条理更清晰</p>
        </div>
        
        <div class="feature-item">
          <van-icon name="bar-chart-o" size="32" color="#ff976a" />
          <h3>数据统计</h3>
          <p>查看任务完成情况和效率统计</p>
        </div>
        
        <div class="feature-item">
          <van-icon name="shield-o" size="32" color="#ee0a24" />
          <h3>数据安全</h3>
          <p>您的数据安全可靠，支持多端同步</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppHeader from '@/components/common/AppHeader.vue'

const router = useRouter()
const authStore = useAuthStore()

const goToLogin = () => {
  router.push('/login')
}

const goToTodos = () => {
  router.push('/todos')
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.home-content {
  padding: 20px;
  padding-top: calc(46px + 20px); /* 导航栏高度 + padding */
}

.welcome-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 24px;
  text-align: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.welcome-text h2 {
  font-size: 24px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 8px 0;
}

.welcome-text p {
  font-size: 14px;
  color: #646566;
  margin: 0 0 20px 0;
}

.welcome-actions {
  margin-top: 20px;
}

.features {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.feature-item {
  background: white;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.feature-item h3 {
  font-size: 16px;
  font-weight: 500;
  color: #323233;
  margin: 12px 0 8px 0;
}

.feature-item p {
  font-size: 12px;
  color: #969799;
  margin: 0;
  line-height: 1.4;
}
</style>