<template>
  <div class="todos-page">
    <AppHeader :title="pageTitle">
      <template #left>
        <van-icon 
          v-if="inBatchMode" 
          name="cross" 
          @click="exitBatchMode" 
        />
      </template>
      <template #right>
        <van-icon 
          v-if="!inBatchMode" 
          name="plus" 
          @click="goToAdd" 
        />
        <div v-else class="batch-actions">
          <span class="selected-count">已选 {{ selectedItems.length }}</span>
          <van-icon 
            name="delete-o" 
            @click="batchDelete"
            :class="{ disabled: selectedItems.length === 0 }"
          />
        </div>
      </template>
    </AppHeader>
    
    <div class="todos-content">
      <!-- 标签页 -->
      <van-tabs v-model:active="activeTab" @change="handleTabChange">
        <van-tab title="全部" name="all" />
        <van-tab title="待完成" name="pending" />
        <van-tab title="已完成" name="completed" />
      </van-tabs>
      
      <div class="list-container">
        <!-- 下拉刷新 -->
        <van-pull-refresh 
          v-model="refreshing" 
          @refresh="onRefresh"
          success-text="刷新成功"
          pulling-text="下拉刷新"
          loosing-text="释放刷新"
        >
          <!-- 加载状态 -->
          <SkeletonLoader 
            v-if="todosStore.loading && !refreshing"
            variant="todo-list"
            :count="6"
          />
          
          <!-- 空状态 -->
          <EmptyState
            v-else-if="filteredTodos.length === 0"
            description="暂无待办事项"
            button-text="添加待办"
            @button-click="goToAdd"
          />
          
          <!-- 待办列表 -->
          <DraggableTodoList
            v-else
            :todos="filteredTodos"
            :loading="todosStore.loading"
            :selected="selectedItems"
            :in-batch-mode="inBatchMode"
            :enable-sort="inSortMode"
            @toggle="handleToggle"
            @edit="handleEdit"
            @delete="handleDelete"
            @select="handleSelect"
            @long-press="handleLongPress"
            @swipe-action="handleSwipeAction"
            @sort-change="handleSortChange"
            @exit-sort-mode="exitSortMode"
          />
        </van-pull-refresh>
      </div>
    </div>
    
    <!-- 底部标签栏 -->
    <AppTabbar v-if="!inBatchMode && !inSortMode" />
    
    <!-- 批量操作底部栏 -->
    <div v-if="inBatchMode" class="batch-bottom-bar">
      <van-button 
        type="default" 
        size="large" 
        @click="selectAll"
      >
        {{ isAllSelected ? '取消全选' : '全选' }}
      </van-button>
      <van-button 
        type="success" 
        size="large" 
        @click="batchToggleComplete"
        :disabled="selectedItems.length === 0"
      >
        批量完成
      </van-button>
      <van-button 
        type="danger" 
        size="large" 
        @click="batchDelete"
        :disabled="selectedItems.length === 0"
      >
        批量删除
      </van-button>
    </div>

    <!-- 长按菜单 -->
    <van-action-sheet
      v-model:show="showActionSheet"
      :actions="actionSheetActions"
      cancel-text="取消"
      @select="onActionSelect"
    />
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
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import TodoItem from '@/components/business/TodoItem.vue'
import DraggableTodoList from '@/components/business/DraggableTodoList.vue'

const router = useRouter()
const todosStore = useTodosStore()
const categoriesStore = useCategoriesStore()

const activeTab = ref('all')
const refreshing = ref(false)

// 批量操作相关状态
const inBatchMode = ref(false)
const selectedItems = ref<string[]>([])
const showActionSheet = ref(false)
const currentLongPressTodo = ref<Todo | null>(null)

// 排序模式状态
const inSortMode = ref(false)

// 页面标题
const pageTitle = computed(() => {
  if (inSortMode.value) {
    return '拖拽排序'
  }
  if (inBatchMode.value) {
    return `批量操作 (${selectedItems.value.length})`
  }
  return '待办事项'
})

// 是否全选
const isAllSelected = computed(() => {
  return filteredTodos.value.length > 0 && 
    selectedItems.value.length === filteredTodos.value.length
})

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

// 长按菜单选项
const actionSheetActions = computed(() => {
  if (!currentLongPressTodo.value) return []
  
  const todo = currentLongPressTodo.value
  const actions = [
    {
      name: '编辑',
      value: 'edit',
      icon: 'edit'
    },
    {
      name: todo.status === 'COMPLETED' ? '标记未完成' : '标记完成',
      value: 'toggle',
      icon: todo.status === 'COMPLETED' ? 'arrow-left' : 'success'
    },
    {
      name: '批量选择',
      value: 'batch-select',
      icon: 'checked'
    },
    {
      name: '拖拽排序',
      value: 'drag-sort',
      icon: 'apps-o'
    },
    {
      name: '删除',
      value: 'delete',
      icon: 'delete-o',
      color: '#ee0a24'
    }
  ]
  
  return actions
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

// 下拉刷新
const onRefresh = async () => {
  try {
    await Promise.all([
      todosStore.fetchTodos(true),
      categoriesStore.fetchCategories(),
      todosStore.fetchStats()
    ])
    showToast({
      type: 'success',
      message: '刷新成功'
    })
  } catch (error: any) {
    showToast({
      type: 'fail', 
      message: error.message || '刷新失败'
    })
  } finally {
    refreshing.value = false
  }
}

// 标签页切换
const handleTabChange = (name: string) => {
  activeTab.value = name
  // 切换标签页时退出特殊模式
  if (inBatchMode.value) {
    exitBatchMode()
  }
  if (inSortMode.value) {
    exitSortMode()
  }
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

// 长按处理
const handleLongPress = (todo: Todo) => {
  currentLongPressTodo.value = todo
  showActionSheet.value = true
  
  // 触发振动反馈
  if (navigator.vibrate) {
    navigator.vibrate(50)
  }
}

// 选择处理
const handleSelect = (id: string) => {
  const index = selectedItems.value.indexOf(id)
  if (index > -1) {
    selectedItems.value.splice(index, 1)
  } else {
    selectedItems.value.push(id)
  }
}

// 滑动操作处理
const handleSwipeAction = (action: string, id: string) => {
  // 可以在这里添加滑动操作的统计或日志
  console.log(`Swipe action: ${action} on todo: ${id}`)
}

// 长按菜单选择
const onActionSelect = async (action: any) => {
  if (!currentLongPressTodo.value) return
  
  const todo = currentLongPressTodo.value
  showActionSheet.value = false
  
  switch (action.value) {
    case 'edit':
      handleEdit(todo)
      break
    case 'toggle':
      await handleToggle(todo.id)
      break
    case 'batch-select':
      enterBatchMode(todo.id)
      break
    case 'drag-sort':
      enterSortMode()
      break
    case 'delete':
      await handleDelete(todo.id)
      break
  }
  
  currentLongPressTodo.value = null
}

// 进入批量模式
const enterBatchMode = (selectedId?: string) => {
  inBatchMode.value = true
  selectedItems.value = selectedId ? [selectedId] : []
  
  showToast({
    type: 'success',
    message: '已进入批量选择模式'
  })
}

// 退出批量模式
const exitBatchMode = () => {
  inBatchMode.value = false
  selectedItems.value = []
}

// 排序模式管理
const enterSortMode = () => {
  // 退出其他模式
  if (inBatchMode.value) {
    exitBatchMode()
  }
  
  inSortMode.value = true
  
  showToast({
    type: 'success',
    message: '已进入拖拽排序模式'
  })
}

const exitSortMode = () => {
  inSortMode.value = false
}

const handleSortChange = async (sortedTodos: Todo[]) => {
  try {
    // 这里可以调用API更新服务器端的排序
    // 暂时只更新本地状态
    console.log('新的排序:', sortedTodos.map(t => ({ id: t.id, title: t.title })))
    
    showToast({
      type: 'success',
      message: '排序已更新'
    })
  } catch (error: any) {
    showToast({
      type: 'fail',
      message: error.message || '排序更新失败'
    })
  }
}

// 全选/取消全选
const selectAll = () => {
  if (isAllSelected.value) {
    selectedItems.value = []
  } else {
    selectedItems.value = filteredTodos.value.map(todo => todo.id)
  }
}

// 批量标记完成
const batchToggleComplete = async () => {
  if (selectedItems.value.length === 0) return
  
  try {
    const promises = selectedItems.value.map(id => todosStore.toggleTodo(id))
    await Promise.all(promises)
    
    showToast({
      type: 'success',
      message: `已批量操作 ${selectedItems.value.length} 个待办事项`
    })
    
    exitBatchMode()
  } catch (error: any) {
    showToast({
      type: 'fail',
      message: error.message || '批量操作失败'
    })
  }
}

// 批量删除
const batchDelete = async () => {
  if (selectedItems.value.length === 0) return
  
  try {
    await showConfirmDialog({
      title: '确认删除',
      message: `确定要删除选中的 ${selectedItems.value.length} 个待办事项吗？`
    })
    
    const promises = selectedItems.value.map(id => todosStore.deleteTodo(id))
    await Promise.all(promises)
    
    showToast({
      type: 'success',
      message: `已删除 ${selectedItems.value.length} 个待办事项`
    })
    
    exitBatchMode()
  } catch (error: any) {
    if (error !== 'cancel') {
      showToast({
        type: 'fail',
        message: error.message || '批量删除失败'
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
  padding-bottom: 50px;
  display: flex;
  flex-direction: column;
}

.todos-page:has(.batch-bottom-bar) {
  padding-bottom: 120px;
}

.todos-content {
  flex: 1;
  padding-top: 46px;
  display: flex;
  flex-direction: column;
}

.van-tabs {
  background-color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
}

.list-container {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.todos-list {
  background-color: white;
  flex: 1;
}

/* 批量操作相关样式 */
.batch-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #1989fa;
}

.selected-count {
  font-size: 14px;
  font-weight: 500;
}

.batch-actions .van-icon {
  font-size: 18px;
  transition: all 0.2s ease;
}

.batch-actions .van-icon:active {
  transform: scale(0.9);
}

.batch-actions .van-icon.disabled {
  opacity: 0.4;
  pointer-events: none;
}

/* 批量操作底部栏 */
.batch-bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(180deg, #ffffff 0%, #f7f8fa 100%);
  border-top: 1px solid #ebedf0;
  padding: 16px;
  display: flex;
  gap: 12px;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.batch-bottom-bar .van-button {
  flex: 1;
  height: 44px;
  border-radius: 8px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.batch-bottom-bar .van-button:active {
  transform: scale(0.98);
}

.batch-bottom-bar .van-button:disabled {
  opacity: 0.4;
}

/* 下拉刷新样式 */
.van-pull-refresh {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.van-pull-refresh__track {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* 长按菜单样式优化 */
.van-action-sheet__item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  font-size: 16px;
  transition: background-color 0.2s ease;
}

.van-action-sheet__item:active {
  background-color: #f2f3f5;
}

.van-action-sheet__item[data-color] {
  color: #ee0a24;
}

/* 响应式设计 */
@media (max-width: 375px) {
  .batch-bottom-bar {
    padding: 12px;
    gap: 8px;
  }
  
  .batch-bottom-bar .van-button {
    height: 40px;
    font-size: 14px;
  }
  
  .batch-actions {
    gap: 8px;
  }
  
  .selected-count {
    font-size: 13px;
  }
}

@media (min-width: 768px) {
  .todos-page {
    max-width: 768px;
    margin: 0 auto;
    border-left: 1px solid #ebedf0;
    border-right: 1px solid #ebedf0;
  }
  
  .batch-bottom-bar {
    max-width: 768px;
    left: 50%;
    transform: translateX(-50%);
  }
}

/* 暗色模式支持 */
@media (prefers-color-scheme: dark) {
  .todos-page {
    background-color: #000;
  }
  
  .van-tabs {
    background-color: #1e1e1e;
    border-bottom-color: #333;
  }
  
  .todos-list {
    background-color: #1e1e1e;
  }
  
  .batch-bottom-bar {
    background: linear-gradient(180deg, #1e1e1e 0%, #000 100%);
    border-top-color: #333;
  }
  
  .batch-actions {
    color: #4fc3f7;
  }
  
  .selected-count {
    color: #ffffff;
  }
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  .batch-bottom-bar {
    border-top: 2px solid #000;
  }
  
  .batch-bottom-bar .van-button {
    border: 1px solid #000;
  }
}

/* 减少动画模式 */
@media (prefers-reduced-motion: reduce) {
  .batch-bottom-bar {
    animation: none;
  }
  
  .batch-actions .van-icon,
  .batch-bottom-bar .van-button {
    transition: none;
  }
}

/* Loading 和 Empty 状态在拉刷新容器中的样式 */
.van-pull-refresh__track > .loading-spinner,
.van-pull-refresh__track > .empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 300px;
}
</style>