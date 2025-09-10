<template>
  <div id="app">
    <RouterView />
    
    <!-- 全局Toast -->
    <van-toast />
    
    <!-- 全局Dialog -->
    <van-dialog />
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<style>
/* 全局样式重置 */
* {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: #323233;
  background-color: #f7f8fa;
}

#app {
  min-height: 100vh;
}

/* Vant组件样式覆盖 */
.van-nav-bar {
  background-color: #fff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.van-tabbar {
  box-shadow: 0 -2px 4px rgba(0, 0, 0, 0.1);
}

/* 自定义变量 */
:root {
  --van-primary-color: #1989fa;
  --van-success-color: #07c160;
  --van-warning-color: #ff976a;
  --van-danger-color: #ee0a24;
  --van-text-color: #323233;
  --van-text-color-2: #646566;
  --van-text-color-3: #969799;
  --van-background-color: #f7f8fa;
  --van-background-color-light: #fafafa;
}
</style>
