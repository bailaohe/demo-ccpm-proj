<template>
  <div class="home-page">
    <!-- 简化的顶部导航 -->
    <van-nav-bar title="待办事项管理" fixed placeholder />
    
    <!-- 主要内容 -->
    <div class="home-content">
      <!-- 欢迎卡片 -->
      <div class="welcome-card">
        <div class="welcome-text">
          <h2>欢迎使用待办事项</h2>
          <p>高效管理您的日常任务</p>
        </div>
        <div class="welcome-actions">
          <van-button type="primary" round @click="goToLogin" style="margin-right: 12px;">
            登录
          </van-button>
          <van-button type="success" round @click="goToRegister">
            注册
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

const router = useRouter()

const goToLogin = () => {
  router.push('/login')
}

const goToRegister = () => {
  router.push('/register')
}

const goToTodos = () => {
  router.push('/todos')
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding-bottom: 20px;
}

.home-content {
  padding: 20px;
  padding-top: 80px; /* 为固定导航栏留出空间 */
}

.welcome-card {
  background: white;
  border-radius: 16px;
  padding: 32px 24px;
  margin-bottom: 32px;
  text-align: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
}

.welcome-text h2 {
  font-size: 28px;
  font-weight: 600;
  color: #323233;
  margin: 0 0 12px 0;
  line-height: 1.3;
}

.welcome-text p {
  font-size: 16px;
  color: #646566;
  margin: 0 0 24px 0;
  line-height: 1.5;
}

.welcome-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 24px;
}

.welcome-actions .van-button {
  min-width: 100px;
}

.features {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.feature-item {
  background: white;
  border-radius: 16px;
  padding: 24px 20px;
  text-align: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.feature-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
}

.feature-item .van-icon {
  margin-bottom: 12px;
}

.feature-item h3 {
  font-size: 18px;
  font-weight: 600;
  color: #323233;
  margin: 12px 0 8px 0;
  line-height: 1.3;
}

.feature-item p {
  font-size: 14px;
  color: #969799;
  margin: 0;
  line-height: 1.5;
}

/* 响应式设计 */
@media (max-width: 480px) {
  .home-content {
    padding: 16px;
    padding-top: 70px;
  }
  
  .welcome-card {
    padding: 24px 20px;
    margin-bottom: 24px;
  }
  
  .welcome-text h2 {
    font-size: 24px;
  }
  
  .welcome-text p {
    font-size: 14px;
  }
  
  .features {
    gap: 16px;
  }
  
  .feature-item {
    padding: 20px 16px;
  }
  
  .feature-item h3 {
    font-size: 16px;
  }
  
  .feature-item p {
    font-size: 12px;
  }
  
  .welcome-actions {
    flex-direction: column;
    align-items: center;
  }
  
  .welcome-actions .van-button {
    width: 100%;
    max-width: 200px;
  }
}
</style>