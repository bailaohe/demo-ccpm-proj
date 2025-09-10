<template>
  <div class="not-found">
    <van-nav-bar title="页面未找到" left-arrow @click-left="goBack" />
    
    <div class="content">
      <van-empty description="页面未找到">
        <template #image>
          <div class="error-code">404</div>
        </template>
      </van-empty>
      
      <div class="actions">
        <van-button type="primary" @click="goHome">返回首页</van-button>
        <van-button @click="goBack" style="margin-left: 16px">返回上页</van-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

function goHome() {
  router.push('/')
}

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    goHome()
  }
}
</script>

<style scoped>
.not-found {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.content {
  padding: 60px 20px;
  text-align: center;
}

.error-code {
  font-size: 120px;
  font-weight: bold;
  color: #ddd;
  line-height: 1;
}

.actions {
  margin-top: 32px;
}
</style>