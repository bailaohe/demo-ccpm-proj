<template>
  <div class="stats-page">
    <van-nav-bar title="数据统计" left-arrow @click-left="$router.back()" />

    <div class="stats-content">
      <!-- 概览卡片 -->
      <div class="overview-cards">
        <div class="card">
          <div class="card-number">{{ stats.totalTasks }}</div>
          <div class="card-label">总任务</div>
        </div>
        <div class="card">
          <div class="card-number">{{ stats.completedTasks }}</div>
          <div class="card-label">已完成</div>
        </div>
        <div class="card">
          <div class="card-number">{{ completionRate }}%</div>
          <div class="card-label">完成率</div>
        </div>
      </div>

      <!-- 任务状态分布 -->
      <div class="chart-section">
        <h3>任务状态分布</h3>
        <div class="status-chart">
          <div class="status-item">
            <div class="status-bar">
              <div 
                class="status-fill completed"
                :style="{ width: `${(stats.completedTasks / stats.totalTasks) * 100}%` }"
              ></div>
            </div>
            <div class="status-info">
              <span class="status-label">已完成</span>
              <span class="status-count">{{ stats.completedTasks }}</span>
            </div>
          </div>
          
          <div class="status-item">
            <div class="status-bar">
              <div 
                class="status-fill pending"
                :style="{ width: `${(stats.pendingTasks / stats.totalTasks) * 100}%` }"
              ></div>
            </div>
            <div class="status-info">
              <span class="status-label">进行中</span>
              <span class="status-count">{{ stats.pendingTasks }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 分类统计 -->
      <div class="chart-section" v-if="categoryStats.length > 0">
        <h3>分类统计</h3>
        <div class="category-stats">
          <div 
            v-for="category in categoryStats" 
            :key="category.id"
            class="category-item"
          >
            <div class="category-info">
              <div 
                class="category-color"
                :style="{ backgroundColor: category.color || '#1989fa' }"
              ></div>
              <span class="category-name">{{ category.name }}</span>
            </div>
            <div class="category-count">{{ category.taskCount }}</div>
          </div>
        </div>
      </div>

      <!-- 每日完成趋势 -->
      <div class="chart-section">
        <h3>最近7天完成情况</h3>
        <div class="trend-chart">
          <div 
            v-for="(day, index) in weeklyTrend" 
            :key="index"
            class="trend-day"
          >
            <div class="trend-bar">
              <div 
                class="trend-fill"
                :style="{ height: `${(day.count / maxDailyCount) * 100}%` }"
              ></div>
            </div>
            <div class="trend-label">{{ day.date }}</div>
            <div class="trend-count">{{ day.count }}</div>
          </div>
        </div>
      </div>

      <!-- 数据导出 -->
      <div class="export-section">
        <van-button 
          type="primary" 
          block 
          @click="exportData"
          :loading="exporting"
        >
          导出数据
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast } from 'vant'
import { useTodoStore } from '@/stores/todo'
import { useCategoryStore } from '@/stores/category'

const router = useRouter()
const todoStore = useTodoStore()
const categoryStore = useCategoryStore()

const exporting = ref(false)

// 计算属性
const stats = computed(() => {
  const todos = todoStore.todos
  const totalTasks = todos.length
  const completedTasks = todos.filter(t => t.status === 'completed').length
  const pendingTasks = todos.filter(t => t.status === 'pending').length

  return {
    totalTasks,
    completedTasks,
    pendingTasks
  }
})

const completionRate = computed(() => {
  if (stats.value.totalTasks === 0) return 0
  return Math.round((stats.value.completedTasks / stats.value.totalTasks) * 100)
})

const categoryStats = computed(() => {
  const categories = categoryStore.categories
  const todos = todoStore.todos
  
  return categories.map(category => {
    const taskCount = todos.filter(t => t.categoryId === category.id).length
    return {
      ...category,
      taskCount
    }
  }).filter(c => c.taskCount > 0)
})

const weeklyTrend = computed(() => {
  const todos = todoStore.todos.filter(t => t.status === 'completed')
  const now = new Date()
  const trend = []
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    
    const dayStart = new Date(date)
    dayStart.setHours(0, 0, 0, 0)
    
    const dayEnd = new Date(date)
    dayEnd.setHours(23, 59, 59, 999)
    
    const count = todos.filter(t => {
      const completedAt = new Date(t.updatedAt || t.createdAt)
      return completedAt >= dayStart && completedAt <= dayEnd
    }).length
    
    trend.push({
      date: date.getMonth() + 1 + '/' + date.getDate(),
      count
    })
  }
  
  return trend
})

const maxDailyCount = computed(() => {
  return Math.max(...weeklyTrend.value.map(d => d.count), 1)
})

// 方法
const exportData = async () => {
  exporting.value = true
  
  try {
    const data = {
      stats: stats.value,
      todos: todoStore.todos,
      categories: categoryStore.categories,
      exportTime: new Date().toISOString()
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json'
    })
    
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `todo-data-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    showSuccessToast('数据导出成功')
  } catch (error: any) {
    showToast({
      message: '导出失败：' + error.message,
      type: 'fail'
    })
  } finally {
    exporting.value = false
  }
}

// 生命周期
onMounted(async () => {
  try {
    await Promise.all([
      todoStore.fetchTodos(),
      categoryStore.fetchCategories()
    ])
  } catch (error: any) {
    showToast({
      message: '加载数据失败',
      type: 'fail'
    })
  }
})
</script>

<style scoped>
.stats-page {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.stats-content {
  padding: 1rem;
}

.overview-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.card {
  background: white;
  border-radius: 0.5rem;
  padding: 1.5rem 1rem;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.card-number {
  font-size: 2rem;
  font-weight: 600;
  color: #1989fa;
  margin-bottom: 0.25rem;
}

.card-label {
  font-size: 0.875rem;
  color: #666;
}

.chart-section {
  background: white;
  border-radius: 0.5rem;
  padding: 1.5rem;
  margin-bottom: 1rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.chart-section h3 {
  margin: 0 0 1rem 0;
  font-size: 1rem;
  font-weight: 600;
  color: #333;
}

.status-chart {
  space-y: 1rem;
}

.status-item {
  margin-bottom: 1rem;
}

.status-bar {
  height: 0.5rem;
  background: #f0f0f0;
  border-radius: 0.25rem;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.status-fill {
  height: 100%;
  transition: width 0.3s ease;
}

.status-fill.completed {
  background: #07c160;
}

.status-fill.pending {
  background: #1989fa;
}

.status-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
}

.status-label {
  color: #333;
}

.status-count {
  color: #666;
  font-weight: 500;
}

.category-stats {
  space-y: 0.75rem;
}

.category-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
}

.category-info {
  display: flex;
  align-items: center;
}

.category-color {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  margin-right: 0.5rem;
}

.category-name {
  font-size: 0.875rem;
  color: #333;
}

.category-count {
  font-size: 0.875rem;
  color: #666;
  font-weight: 500;
}

.trend-chart {
  display: flex;
  justify-content: space-between;
  align-items: end;
  height: 8rem;
  gap: 0.5rem;
}

.trend-day {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.trend-bar {
  width: 1.5rem;
  height: 5rem;
  background: #f0f0f0;
  border-radius: 0.25rem;
  overflow: hidden;
  display: flex;
  align-items: end;
  margin-bottom: 0.5rem;
}

.trend-fill {
  width: 100%;
  background: linear-gradient(to top, #1989fa, #64b5f6);
  border-radius: 0.25rem;
  transition: height 0.3s ease;
  min-height: 2px;
}

.trend-label {
  font-size: 0.75rem;
  color: #666;
  margin-bottom: 0.25rem;
}

.trend-count {
  font-size: 0.875rem;
  color: #333;
  font-weight: 500;
}

.export-section {
  margin-top: 2rem;
}

:deep(.van-button--primary) {
  background: #1989fa;
  border-color: #1989fa;
}
</style>