<template>
  <div class="todos-page">
    <AppHeader title="待办事项">
      <template #right>
        <van-icon name="plus" @click="goToAdd" />
      </template>
    </AppHeader>
    
    <div class="todos-content">
      <!-- 标签页 -->
      <van-tabs v-model:active="activeTab" @change="handleTabChange">
        <van-tab title="全部" name="all" />
        <van-tab title="待完成" name="pending" />
        <van-tab title="已完成" name="completed" />
      </van-tabs>
      
      <!-- 加载状态 -->
      <LoadingSpinner v-if="todosStore.loading" />
      
      <!-- 空状态 -->
      <EmptyState
        v-else-if="filteredTodos.length === 0"
        description="暂无待办事项"
        button-text="添加待办"
        @button-click="goToAdd"
      />
      
      <!-- 待办列表 -->
      <div v-else class="todos-list">
        <TodoItem
          v-for="todo in filteredTodos"
          :key="todo.id"
          :todo="todo"
          :loading="todosStore.loading"
          @toggle="handleToggle"
          @edit="handleEdit"
          @delete="handleDelete"
        />
      </div>
    </div>
    
    <!-- 底部标签栏 -->
    <AppTabbar />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { useTodosStore } from '@/stores/todos'
import { useCategoriesStore } from '@/stores/categories'
import { TaskStatus } from '@/types/todo'
import type { Todo } from '@/types/todo'
import AppHeader from '@/components/common/AppHeader.vue'
import AppTabbar from '@/components/common/AppTabbar.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import TodoItem from '@/components/business/TodoItem.vue'

const router = useRouter()
const todosStore = useTodosStore()
const categoriesStore = useCategoriesStore()

const activeTab = ref('all')

// 过滤后的待办列表
const filteredTodos = computed(() => {
  switch (activeTab.value) {
    case 'pending':
      return todosStore.pendingTodos
    case 'completed':
      return todosStore.completedTodos
    default:
      return todosStore.todos
  }
})

// 初始化数据
onMounted(async () => {
  try {
    await Promise.all([
      todosStore.fetchTodos(true),
      categoriesStore.fetchCategories(),
      todosStore.fetchStats()
    ])
  } catch (error: any) {
    showToast({
      type: 'fail',
      message: error.message || '加载数据失败'
    })
  }
})

// 标签页切换
const handleTabChange = (name: string) => {
  activeTab.value = name
}

// 切换待办状态
const handleToggle = async (id: string) => {
  try {
    await todosStore.toggleTodo(id)
    showToast({
      type: 'success',
      message: '状态更新成功'
    })
  } catch (error: any) {
    showToast({
      type: 'fail',
      message: error.message || '更新状态失败'
    })
  }
}

// 编辑待办
const handleEdit = (todo: Todo) => {
  router.push(`/todos/${todo.id}/edit`)
}

// 删除待办
const handleDelete = async (id: string) => {
  try {
    await showConfirmDialog({
      title: '确认删除',
      message: '确定要删除这个待办事项吗？'
    })
    
    await todosStore.deleteTodo(id)
    showToast({
      type: 'success',
      message: '删除成功'
    })
  } catch (error: any) {
    if (error !== 'cancel') {
      showToast({
        type: 'fail',
        message: error.message || '删除失败'
      })
    }
  }
}

// 添加待办
const goToAdd = () => {
  router.push('/todos/add')
}
</script>

<style scoped>
.todos-page {
  min-height: 100vh;
  background-color: #f7f8fa;
  padding-bottom: 50px; /* 底部标签栏高度 */
}

.todos-content {
  padding-top: 46px; /* 导航栏高度 */
}

.van-tabs {
  background-color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.todos-list {
  background-color: white;
}
</style>