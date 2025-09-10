<template>
  <div class="multi-platform-demo">
    <van-nav-bar title="多端适配演示" left-arrow @click-left="$router.back()" />
    
    <div class="demo-content">
      <!-- 平台信息展示 -->
      <van-cell-group title="平台信息">
        <van-cell title="当前平台" :value="platformInfo.platform" />
        <van-cell title="是否小程序" :value="platformInfo.isMiniProgram ? '是' : '否'" />
        <van-cell title="是否移动端" :value="platformInfo.isMobile ? '是' : '否'" />
        <van-cell title="是否桌面端" :value="platformInfo.isDesktop ? '是' : '否'" />
      </van-cell-group>

      <!-- 平台能力展示 -->
      <van-cell-group title="平台能力">
        <van-cell title="网络功能" :value="capabilities.hasNetwork ? '支持' : '不支持'" />
        <van-cell title="本地存储" :value="capabilities.hasLocalStorage ? '支持' : '不支持'" />
        <van-cell title="震动功能" :value="capabilities.canVibrate ? '支持' : '不支持'" />
        <van-cell title="分享功能" :value="capabilities.canShare ? '支持' : '不支持'" />
        <van-cell title="登录功能" :value="capabilities.canLogin ? '支持' : '不支持'" />
        <van-cell title="支付功能" :value="capabilities.canPay ? '支持' : '不支持'" />
        <van-cell title="相机功能" :value="capabilities.hasCamera ? '支持' : '不支持'" />
        <van-cell title="位置服务" :value="capabilities.hasLocation ? '支持' : '不支持'" />
      </van-cell-group>

      <!-- 功能测试 -->
      <van-cell-group title="功能测试">
        <van-cell title="存储测试" is-link @click="testStorage" />
        <van-cell title="网络请求测试" is-link @click="testRequest" />
        <van-cell title="路由导航测试" is-link @click="testNavigation" />
        <van-cell title="震动测试" is-link @click="testVibrate" />
        <van-cell title="剪贴板测试" is-link @click="testClipboard" />
        <van-cell title="分享测试" is-link @click="testShare" />
        <van-cell title="登录测试" is-link @click="testLogin" />
      </van-cell-group>

      <!-- 网络状态 -->
      <van-cell-group title="网络状态">
        <van-cell title="网络连接" :value="isOnline ? '已连接' : '已断开'" />
        <van-cell title="最后更新" :value="lastUpdate" />
      </van-cell-group>

      <!-- 测试结果 -->
      <van-cell-group title="测试结果" v-if="testResults.length > 0">
        <van-cell 
          v-for="(result, index) in testResults" 
          :key="index"
          :title="result.name"
          :value="result.status"
          :label="result.message"
        />
      </van-cell-group>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { platformDetector } from '@/utils/platform'
import { unifiedStorage } from '@/utils/unified-storage'
import { unifiedRequest } from '@/utils/unified-request'
import { unifiedRouter } from '@/utils/unified-router'
import { platformFeatures, showToast } from '@/utils/platform-features'

// 响应式数据
const platformInfo = ref(platformDetector.getPlatformInfo())
const capabilities = ref(platformDetector.capabilities)
const isOnline = ref(true)
const lastUpdate = ref('')
const testResults = ref<Array<{
  name: string
  status: string
  message: string
}>>([])

// 网络状态监听
let unsubscribeNetworkStatus: (() => void) | null = null

onMounted(() => {
  updateLastUpdate()
  
  // 监听网络状态变化
  if (unifiedRequest.onNetworkStatusChange) {
    unsubscribeNetworkStatus = unifiedRequest.onNetworkStatusChange((online) => {
      isOnline.value = online
      updateLastUpdate()
    })
  }
  
  // 初始网络状态
  isOnline.value = unifiedRequest.isOnline()
})

onUnmounted(() => {
  if (unsubscribeNetworkStatus) {
    unsubscribeNetworkStatus()
  }
})

function updateLastUpdate() {
  lastUpdate.value = new Date().toLocaleTimeString()
}

function addTestResult(name: string, status: 'success' | 'error', message: string) {
  testResults.value.unshift({
    name,
    status: status === 'success' ? '✅ 成功' : '❌ 失败',
    message
  })
  
  // 只保留最近10条结果
  if (testResults.value.length > 10) {
    testResults.value = testResults.value.slice(0, 10)
  }
}

// 存储测试
async function testStorage() {
  try {
    const testKey = 'multi-platform-test'
    const testValue = { timestamp: Date.now(), platform: platformInfo.value.platform }
    
    // 设置存储
    await unifiedStorage.setItem(testKey, testValue)
    
    // 获取存储
    const retrievedValue = await unifiedStorage.getItem(testKey)
    
    if (JSON.stringify(retrievedValue) === JSON.stringify(testValue)) {
      addTestResult('存储测试', 'success', '数据存储和读取成功')
      await showToast('存储测试成功', 'success')
    } else {
      throw new Error('存储数据不匹配')
    }
    
    // 清理测试数据
    await unifiedStorage.removeItem(testKey)
  } catch (error: any) {
    addTestResult('存储测试', 'error', error.message || '存储测试失败')
    await showToast('存储测试失败', 'error')
  }
}

// 网络请求测试
async function testRequest() {
  try {
    // 测试一个简单的GET请求
    const response = await unifiedRequest.get('/api/health')
    addTestResult('网络请求测试', 'success', `状态码: ${response.status}`)
    await showToast('网络请求成功', 'success')
  } catch (error: any) {
    addTestResult('网络请求测试', 'error', error.message || '网络请求失败')
    await showToast('网络请求失败，可能后端服务未启动', 'error')
  }
}

// 路由导航测试
async function testNavigation() {
  try {
    // 获取当前页面信息
    const currentPages = unifiedRouter.getCurrentPages()
    const currentRoute = unifiedRouter.getCurrentRoute()
    
    addTestResult('路由测试', 'success', `当前页面数量: ${currentPages.length}`)
    await showToast('路由功能正常', 'success')
  } catch (error: any) {
    addTestResult('路由测试', 'error', error.message || '路由测试失败')
    await showToast('路由测试失败', 'error')
  }
}

// 震动测试
async function testVibrate() {
  try {
    if (capabilities.value.canVibrate) {
      await platformFeatures.vibrate(200)
      addTestResult('震动测试', 'success', '震动执行成功')
      await showToast('震动测试成功', 'success')
    } else {
      addTestResult('震动测试', 'error', '当前平台不支持震动')
      await showToast('当前平台不支持震动', 'error')
    }
  } catch (error: any) {
    addTestResult('震动测试', 'error', error.message || '震动测试失败')
    await showToast('震动测试失败', 'error')
  }
}

// 剪贴板测试
async function testClipboard() {
  try {
    const testText = `多端适配测试 - ${new Date().toISOString()}`
    
    // 设置剪贴板
    await platformFeatures.setClipboard(testText)
    
    // 读取剪贴板
    const clipboardText = await platformFeatures.getClipboard()
    
    if (clipboardText === testText) {
      addTestResult('剪贴板测试', 'success', '剪贴板读写成功')
      await showToast('剪贴板测试成功', 'success')
    } else {
      addTestResult('剪贴板测试', 'error', '剪贴板数据不匹配')
      await showToast('剪贴板测试失败', 'error')
    }
  } catch (error: any) {
    addTestResult('剪贴板测试', 'error', error.message || '剪贴板测试失败')
    await showToast('剪贴板测试失败', 'error')
  }
}

// 分享测试
async function testShare() {
  try {
    if (capabilities.value.canShare) {
      await platformFeatures.shareToFriends({
        title: '多端适配演示',
        desc: '这是一个多端适配功能的演示页面',
        link: window.location.href
      })
      addTestResult('分享测试', 'success', '分享功能调用成功')
    } else {
      addTestResult('分享测试', 'error', '当前平台不支持分享')
      await showToast('当前平台不支持分享', 'error')
    }
  } catch (error: any) {
    addTestResult('分享测试', 'error', error.message || '分享测试失败')
    await showToast('分享测试失败', 'error')
  }
}

// 登录测试
async function testLogin() {
  try {
    if (capabilities.value.canLogin) {
      const result = await platformFeatures.login()
      if (result.success) {
        addTestResult('登录测试', 'success', '登录功能调用成功')
        await showToast('登录测试成功', 'success')
      } else {
        addTestResult('登录测试', 'error', result.error || '登录失败')
        await showToast(result.error || '登录失败', 'error')
      }
    } else {
      addTestResult('登录测试', 'error', '当前平台不支持此登录方式')
      await showToast('当前平台不支持此登录方式', 'error')
    }
  } catch (error: any) {
    addTestResult('登录测试', 'error', error.message || '登录测试失败')
    await showToast('登录测试失败', 'error')
  }
}
</script>

<style scoped>
.multi-platform-demo {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.demo-content {
  padding: 16px;
}

.van-cell-group {
  margin-bottom: 16px;
}

.van-cell-group:last-child {
  margin-bottom: 0;
}
</style>