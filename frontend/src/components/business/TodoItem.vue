<template>
  <div 
    class="todo-item" 
    :class="{ 
      'is-completed': todo.status === 'COMPLETED',
      'is-selected': selected,
      'in-batch-mode': inBatchMode
    }"
  >
    <van-swipe-cell 
      :left-width="props.dragDisabled ? 0 : 80" 
      :right-width="props.dragDisabled ? 0 : 160"
      :disabled="props.dragDisabled"
      @open="handleSwipeOpen"
      @close="handleSwipeClose"
    >
      <!-- 左滑快捷完成 -->
      <template #left>
        <div class="todo-quick-complete" @click="handleQuickToggle">
          <van-icon :name="todo.status === 'COMPLETED' ? 'arrow-left' : 'success'" />
          <span>{{ todo.status === 'COMPLETED' ? '取消' : '完成' }}</span>
        </div>
      </template>

      <!-- 右滑操作菜单 -->
      <template #right>
        <div class="todo-actions">
          <div class="action-button edit-button" @click="handleEdit">
            <van-icon name="edit" />
            <span>编辑</span>
          </div>
          <div class="action-button delete-button" @click="handleDelete">
            <van-icon name="delete-o" />
            <span>删除</span>
          </div>
        </div>
      </template>
      
      <div 
        class="todo-content" 
        @click="handleContentClick"
        @touchstart="handleTouchStart"
        @touchend="handleTouchEnd"
        @contextmenu.prevent="handleLongPress"
      >
        <!-- 批量选择模式下的选择框 -->
        <div v-if="inBatchMode" class="todo-select-checkbox" @click.stop="handleSelect">
          <van-checkbox :model-value="selected" />
        </div>

        <div class="todo-checkbox" v-else>
          <van-checkbox
            :model-value="todo.status === 'COMPLETED'"
            :disabled="loading"
            @click.stop="handleToggle"
          />
        </div>
        
        <div class="todo-main">
          <div class="todo-title" :class="{ 'is-completed': todo.status === 'COMPLETED' }">
            {{ todo.title }}
          </div>
          
          <div v-if="todo.description" class="todo-description">
            {{ todo.description }}
          </div>
          
          <div class="todo-meta">
            <!-- 分类标签 -->
            <van-tag
              v-if="categoryName"
              :color="categoryColor"
              size="small"
              round
            >
              {{ categoryName }}
            </van-tag>
            
            <!-- 优先级标签 -->
            <van-tag
              v-if="todo.priority !== 'MEDIUM'"
              :color="priorityColor"
              size="small"
              round
            >
              {{ priorityText }}
            </van-tag>
            
            <!-- 标签 -->
            <van-tag
              v-for="tag in todo.tags.slice(0, 2)"
              :key="tag"
              size="small"
              plain
            >
              {{ tag }}
            </van-tag>
            
            <span v-if="todo.tags.length > 2" class="more-tags">
              +{{ todo.tags.length - 2 }}
            </span>
          </div>
          
          <!-- 截止日期 -->
          <div v-if="todo.dueDate" class="todo-due-date" :class="dueDateClass">
            <van-icon name="clock-o" />
            {{ dueDateText }}
          </div>
        </div>
      </div>
    </van-swipe-cell>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCategoriesStore } from '@/stores/categories'
import { formatDate, isToday, isTomorrow, isOverdue } from '@/utils/date'
import type { Todo, TaskStatus } from '@/types/todo'

interface Props {
  todo: Todo
  loading?: boolean
  selected?: boolean
  inBatchMode?: boolean
  dragDisabled?: boolean
}

interface Emits {
  (e: 'toggle', id: string): void
  (e: 'edit', todo: Todo): void
  (e: 'delete', id: string): void
  (e: 'select', id: string): void
  (e: 'long-press', todo: Todo): void
  (e: 'swipe-action', action: string, id: string): void
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  selected: false,
  inBatchMode: false,
  dragDisabled: false
})

const emit = defineEmits<Emits>()
const categoriesStore = useCategoriesStore()

// 长按检测相关
const longPressTimer = ref<number | null>(null)
const longPressThreshold = 500 // 长按阈值 500ms
const isLongPressed = ref(false)

// 分类信息
const category = computed(() => {
  if (!props.todo.categoryId) return null
  return categoriesStore.getCategoryById(props.todo.categoryId)
})

const categoryName = computed(() => category.value?.name || '')
const categoryColor = computed(() => category.value?.color || '#666')

// 优先级显示
const priorityColor = computed(() => {
  switch (props.todo.priority) {
    case 'HIGH':
      return '#ee0a24'
    case 'LOW':
      return '#07c160'
    default:
      return '#1989fa'
  }
})

const priorityText = computed(() => {
  switch (props.todo.priority) {
    case 'HIGH':
      return '高'
    case 'LOW':
      return '低'
    default:
      return '中'
  }
})

// 截止日期显示
const dueDateText = computed(() => {
  if (!props.todo.dueDate) return ''
  
  if (isToday(props.todo.dueDate)) {
    return '今天'
  } else if (isTomorrow(props.todo.dueDate)) {
    return '明天'
  } else {
    return formatDate(props.todo.dueDate, 'MM-DD')
  }
})

const dueDateClass = computed(() => {
  if (!props.todo.dueDate) return ''
  
  if (isOverdue(props.todo.dueDate) && props.todo.status === 'PENDING') {
    return 'is-overdue'
  } else if (isToday(props.todo.dueDate)) {
    return 'is-today'
  }
  
  return ''
})

// 触摸和长按事件处理
const handleTouchStart = (event: TouchEvent) => {
  isLongPressed.value = false
  longPressTimer.value = window.setTimeout(() => {
    isLongPressed.value = true
    handleLongPress()
    // 触发触摸反馈
    if (navigator.vibrate) {
      navigator.vibrate(50)
    }
  }, longPressThreshold)
}

const handleTouchEnd = () => {
  if (longPressTimer.value) {
    clearTimeout(longPressTimer.value)
    longPressTimer.value = null
  }
}

const handleLongPress = () => {
  emit('long-press', props.todo)
}

// 内容点击处理
const handleContentClick = () => {
  if (isLongPressed.value) {
    isLongPressed.value = false
    return
  }
  
  if (props.inBatchMode) {
    handleSelect()
  } else {
    handleToggle()
  }
}

// 事件处理
const handleToggle = () => {
  if (!props.loading) {
    emit('toggle', props.todo.id)
  }
}

const handleQuickToggle = () => {
  handleToggle()
  emit('swipe-action', 'quick-toggle', props.todo.id)
}

const handleEdit = () => {
  emit('edit', props.todo)
  emit('swipe-action', 'edit', props.todo.id)
}

const handleDelete = () => {
  emit('delete', props.todo.id)
  emit('swipe-action', 'delete', props.todo.id)
}

const handleSelect = () => {
  emit('select', props.todo.id)
}

const handleSwipeOpen = (position: 'left' | 'right') => {
  // 滑动打开时的反馈
  if (navigator.vibrate) {
    navigator.vibrate(30)
  }
}

const handleSwipeClose = () => {
  // 滑动关闭时可以添加逻辑
}
</script>

<style scoped>
.todo-item {
  background-color: white;
  border-bottom: 1px solid #f0f0f0;
  transition: all 0.3s ease;
  user-select: none;
  position: relative;
}

.todo-item.is-completed {
  opacity: 0.6;
}

.todo-item.is-selected {
  background-color: #e8f4fd;
  border-color: #1989fa;
}

.todo-item.in-batch-mode {
  padding-left: 8px;
}

/* 长按高亮效果 */
.todo-item:active .todo-content {
  background-color: #f2f3f5;
}

/* 左滑快捷完成按钮 */
.todo-quick-complete {
  height: 100%;
  width: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #07c160, #06ad56);
  color: white;
  font-size: 12px;
  gap: 4px;
  transition: all 0.2s ease;
}

.todo-quick-complete:active {
  background: linear-gradient(135deg, #06ad56, #059747);
  transform: scale(0.95);
}

.todo-quick-complete .van-icon {
  font-size: 16px;
}

/* 右滑操作按钮 */
.todo-actions {
  height: 100%;
  display: flex;
  align-items: stretch;
}

.action-button {
  width: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 12px;
  gap: 4px;
  transition: all 0.2s ease;
  cursor: pointer;
}

.action-button:active {
  transform: scale(0.95);
}

.action-button .van-icon {
  font-size: 16px;
}

.edit-button {
  background: linear-gradient(135deg, #1989fa, #1576de);
}

.edit-button:active {
  background: linear-gradient(135deg, #1576de, #1264c7);
}

.delete-button {
  background: linear-gradient(135deg, #ee0a24, #d9021f);
}

.delete-button:active {
  background: linear-gradient(135deg, #d9021f, #c4011b);
}

.todo-content {
  display: flex;
  align-items: flex-start;
  padding: 16px;
  gap: 12px;
  transition: background-color 0.15s ease;
  touch-action: manipulation;
}

.todo-checkbox,
.todo-select-checkbox {
  flex-shrink: 0;
  margin-top: 2px;
  transition: all 0.2s ease;
}

.todo-select-checkbox {
  border-radius: 4px;
  padding: 4px;
}

.todo-main {
  flex: 1;
  min-width: 0;
}

.todo-title {
  font-size: 16px;
  font-weight: 500;
  color: #323233;
  line-height: 1.4;
  margin-bottom: 4px;
  word-break: break-word;
  transition: all 0.3s ease;
}

.todo-title.is-completed {
  text-decoration: line-through;
  color: #969799;
  opacity: 0.8;
}

.todo-description {
  font-size: 14px;
  color: #646566;
  line-height: 1.4;
  margin-bottom: 8px;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.3s ease;
}

.todo-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.more-tags {
  font-size: 12px;
  color: #969799;
  margin-left: 4px;
}

.todo-due-date {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #969799;
  transition: all 0.2s ease;
}

.todo-due-date .van-icon {
  font-size: 12px;
}

.todo-due-date.is-today {
  color: #1989fa;
  animation: pulse 2s infinite;
}

.todo-due-date.is-overdue {
  color: #ee0a24;
  animation: shake 0.5s ease-in-out;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

@keyframes shake {
  0%, 100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-2px);
  }
  75% {
    transform: translateX(2px);
  }
}

/* 触摸反馈效果 */
.todo-content:active {
  background-color: rgba(0, 0, 0, 0.05);
}

/* 滑动时的阴影加强 */
.van-swipe-cell--opened {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

/* 响应式适配 */
@media (max-width: 320px) {
  .todo-content {
    padding: 12px;
  }
  
  .todo-title {
    font-size: 15px;
  }
  
  .todo-description {
    font-size: 13px;
  }
}

/* 暗色模式支持 */
@media (prefers-color-scheme: dark) {
  .todo-item {
    background-color: #1e1e1e;
    border-bottom-color: #333;
  }
  
  .todo-item.is-selected {
    background-color: #2a3b4d;
  }
  
  .todo-title {
    color: #ffffff;
  }
  
  .todo-title.is-completed {
    color: #888;
  }
  
  .todo-description {
    color: #ccc;
  }
  
  .todo-content:active {
    background-color: rgba(255, 255, 255, 0.05);
  }
}

/* 无障碍支持 */
@media (prefers-reduced-motion: reduce) {
  .todo-item,
  .todo-title,
  .todo-description,
  .todo-due-date,
  .action-button,
  .todo-quick-complete {
    transition: none;
  }
  
  .todo-due-date.is-today,
  .todo-due-date.is-overdue {
    animation: none;
  }
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  .todo-item {
    border-bottom: 2px solid #000;
  }
  
  .todo-item.is-selected {
    border: 2px solid #1989fa;
  }
  
  .action-button,
  .todo-quick-complete {
    border: 1px solid #000;
  }
}
</style>