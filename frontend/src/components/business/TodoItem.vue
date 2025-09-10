<template>
  <div class="todo-item" :class="{ 'is-completed': todo.status === 'COMPLETED' }">
    <van-swipe-cell :right-width="120">
      <template #right>
        <div class="todo-actions">
          <van-button
            size="small"
            type="primary" 
            @click="handleEdit"
          >
            编辑
          </van-button>
          <van-button
            size="small"
            type="danger"
            @click="handleDelete"
          >
            删除
          </van-button>
        </div>
      </template>
      
      <div class="todo-content" @click="handleToggle">
        <div class="todo-checkbox">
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
}

interface Emits {
  (e: 'toggle', id: string): void
  (e: 'edit', todo: Todo): void
  (e: 'delete', id: string): void
}

const props = withDefaults(defineProps<Props>(), {
  loading: false
})

const emit = defineEmits<Emits>()
const categoriesStore = useCategoriesStore()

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

// 事件处理
const handleToggle = () => {
  if (!props.loading) {
    emit('toggle', props.todo.id)
  }
}

const handleEdit = () => {
  emit('edit', props.todo)
}

const handleDelete = () => {
  emit('delete', props.todo.id)
}
</script>

<style scoped>
.todo-item {
  background-color: white;
  border-bottom: 1px solid #f0f0f0;
}

.todo-item.is-completed {
  opacity: 0.6;
}

.todo-actions {
  height: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  background-color: #f5f5f5;
}

.todo-content {
  display: flex;
  align-items: flex-start;
  padding: 16px;
  gap: 12px;
}

.todo-checkbox {
  flex-shrink: 0;
  margin-top: 2px;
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
}

.todo-title.is-completed {
  text-decoration: line-through;
  color: #969799;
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
}

.todo-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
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
}

.todo-due-date .van-icon {
  font-size: 12px;
}

.todo-due-date.is-today {
  color: #1989fa;
}

.todo-due-date.is-overdue {
  color: #ee0a24;
}
</style>