<template>
  <div class="profile-page">
    <van-nav-bar title="个人中心" left-arrow @click-left="$router.back()" />

    <div class="profile-content">
      <!-- 用户信息卡片 -->
      <div class="user-card">
        <div class="user-avatar">
          <van-image
            :src="userInfo.avatar || defaultAvatar"
            fit="cover"
            round
            width="4rem"
            height="4rem"
          />
        </div>
        <div class="user-info">
          <h3>{{ userInfo.username || '未知用户' }}</h3>
          <p>{{ userInfo.email || '暂无邮箱' }}</p>
        </div>
        <van-button 
          type="primary" 
          size="small"
          @click="showEditDialog = true"
        >
          编辑
        </van-button>
      </div>

      <!-- 统计信息 -->
      <div class="stats-section">
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-number">{{ stats.totalTasks }}</div>
            <div class="stat-label">总任务</div>
          </div>
          <div class="stat-item">
            <div class="stat-number">{{ stats.completedTasks }}</div>
            <div class="stat-label">已完成</div>
          </div>
          <div class="stat-item">
            <div class="stat-number">{{ stats.pendingTasks }}</div>
            <div class="stat-label">进行中</div>
          </div>
          <div class="stat-item">
            <div class="stat-number">{{ stats.categories }}</div>
            <div class="stat-label">分类</div>
          </div>
        </div>
      </div>

      <!-- 功能菜单 -->
      <van-cell-group inset>
        <van-cell
          title="数据统计"
          icon="chart-trending-o"
          is-link
          @click="$router.push('/statistics')"
        />
        <van-cell
          title="设置"
          icon="setting-o"
          is-link
          @click="$router.push('/settings')"
        />
        <van-cell
          title="帮助与反馈"
          icon="question-o"
          is-link
          @click="showHelp"
        />
        <van-cell
          title="关于应用"
          icon="info-o"
          is-link
          @click="showAbout"
        />
      </van-cell-group>

      <!-- 退出登录 -->
      <div class="logout-section">
        <van-button 
          type="danger" 
          block 
          @click="handleLogout"
        >
          退出登录
        </van-button>
      </div>
    </div>

    <!-- 编辑用户信息对话框 -->
    <van-dialog
      v-model:show="showEditDialog"
      title="编辑个人信息"
      show-cancel-button
      @confirm="handleUpdateProfile"
    >
      <div class="edit-form">
        <van-field
          v-model="editForm.username"
          label="用户名"
          placeholder="请输入用户名"
          required
        />
        <van-field
          v-model="editForm.email"
          label="邮箱"
          placeholder="请输入邮箱"
          type="email"
        />
      </div>
    </van-dialog>

    <!-- 关于对话框 -->
    <van-dialog
      v-model:show="showAboutDialog"
      title="关于应用"
      :message="aboutMessage"
      show-cancel-button
      confirm-button-text="访问GitHub"
      @confirm="openGitHub"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast, showConfirmDialog } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { useTodoStore } from '@/stores/todo'
import { useCategoryStore } from '@/stores/category'

const router = useRouter()
const authStore = useAuthStore()
const todoStore = useTodoStore()
const categoryStore = useCategoryStore()

// 响应式数据
const showEditDialog = ref(false)
const showAboutDialog = ref(false)

const editForm = reactive({
  username: '',
  email: ''
})

const defaultAvatar = 'https://img.yzcdn.cn/vant/cat.jpeg'

const aboutMessage = `待办事项管理应用 v1.0.0

一个现代化的 Local First 待办事项管理应用，支持：
• 离线优先的数据存储
• PWA 渐进式网页应用
• 多端兼容（H5/微信小程序）
• 实时数据同步
• 丰富的手势操作

开源地址：https://github.com/bailaohe/demo-ccpm-proj`

// 计算属性
const userInfo = computed(() => authStore.user || {})

const stats = computed(() => {
  const todos = todoStore.todos
  const totalTasks = todos.length
  const completedTasks = todos.filter(t => t.status === 'completed').length
  const pendingTasks = todos.filter(t => t.status === 'pending').length
  const categories = categoryStore.categories.length

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    categories
  }
})

// 方法
const handleUpdateProfile = async () => {
  if (!editForm.username.trim()) {
    showToast('请输入用户名')
    return
  }

  try {
    await authStore.updateProfile({
      username: editForm.username.trim(),
      email: editForm.email.trim()
    })
    
    showSuccessToast('个人信息更新成功')
    showEditDialog.value = false
  } catch (error: any) {
    showToast({
      message: error.message || '更新失败',
      type: 'fail'
    })
  }
}

const handleLogout = async () => {
  const result = await showConfirmDialog({
    title: '确认退出',
    message: '退出后需要重新登录，确定要退出吗？'
  })

  if (result) {
    try {
      await authStore.logout()
      showSuccessToast('已退出登录')
      router.replace('/login')
    } catch (error: any) {
      showToast({
        message: error.message || '退出失败',
        type: 'fail'
      })
    }
  }
}

const showHelp = () => {
  showToast({
    message: '如有问题请联系开发者',
    duration: 2000
  })
}

const showAbout = () => {
  showAboutDialog.value = true
}

const openGitHub = () => {
  window.open('https://github.com/bailaohe/demo-ccpm-proj', '_blank')
}

const loadData = async () => {
  try {
    // 加载用户数据
    await Promise.all([
      todoStore.fetchTodos(),
      categoryStore.fetchCategories()
    ])
  } catch (error: any) {
    console.error('加载数据失败:', error)
  }
}

// 生命周期
onMounted(async () => {
  // 初始化编辑表单
  editForm.username = userInfo.value.username || ''
  editForm.email = userInfo.value.email || ''
  
  // 加载统计数据
  await loadData()
})
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.profile-content {
  padding: 1rem;
}

.user-card {
  background: white;
  border-radius: 1rem;
  padding: 1.5rem;
  display: flex;
  align-items: center;
  margin-bottom: 1rem;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.user-avatar {
  margin-right: 1rem;
}

.user-info {
  flex: 1;
}

.user-info h3 {
  margin: 0 0 0.25rem 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #333;
}

.user-info p {
  margin: 0;
  color: #666;
  font-size: 0.875rem;
}

.stats-section {
  background: white;
  border-radius: 1rem;
  padding: 1.5rem;
  margin-bottom: 1rem;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}

.stat-item {
  text-align: center;
}

.stat-number {
  font-size: 1.5rem;
  font-weight: 600;
  color: #1989fa;
  margin-bottom: 0.25rem;
}

.stat-label {
  font-size: 0.75rem;
  color: #666;
}

.logout-section {
  margin-top: 2rem;
  padding: 0 1rem;
}

.edit-form {
  padding: 1rem;
}

:deep(.van-cell-group) {
  margin-bottom: 1rem;
}

:deep(.van-button--danger) {
  background: #ee0a24;
  border-color: #ee0a24;
}

:deep(.van-nav-bar) {
  background: transparent;
  color: white;
}

:deep(.van-nav-bar .van-icon) {
  color: white;
}

:deep(.van-nav-bar__title) {
  color: white;
}
</style>