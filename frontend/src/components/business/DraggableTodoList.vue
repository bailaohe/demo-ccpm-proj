<template>
  <div class="draggable-todo-list">
    <div 
      v-if="enableSort"
      class="sort-mode-header"
    >
      <van-icon name="apps-o" />
      <span>拖拽排序模式</span>
      <van-button 
        type="primary" 
        size="small" 
        @click="exitSortMode"
      >
        完成
      </van-button>
    </div>

    <div 
      ref="listContainer"
      class="sortable-container"
      :class="{
        'sort-enabled': enableSort,
        'dragging': isDragging
      }"
    >
      <div
        v-for="todo in sortedTodos"
        :key="todo.id"
        class="draggable-item"
        :class="{
          'is-dragging': draggedItemId === todo.id
        }"
        :data-id="todo.id"
      >
        <div v-if="enableSort" class="drag-handle">
          <van-icon name="bars" />
        </div>
        
        <div class="todo-item-wrapper">
          <TodoItem
            :todo="todo"
            :loading="loading"
            :selected="selected.includes(todo.id)"
            :in-batch-mode="inBatchMode"
            :drag-disabled="enableSort"
            @toggle="handleToggle"
            @edit="handleEdit"
            @delete="handleDelete"
            @select="handleSelect"
            @long-press="handleLongPress"
            @swipe-action="handleSwipeAction"
          />
        </div>
      </div>
    </div>

    <!-- 排序提示 -->
    <div 
      v-if="enableSort && sortedTodos.length > 0"
      class="sort-hint"
    >
      <van-icon name="info-o" />
      <span>长按并拖拽可调整顺序</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import type { Sortable, SortableEvent } from 'sortablejs'
import { Sortable as SortableJS } from 'sortablejs'
import type { Todo } from '@/types/todo'
import TodoItem from './TodoItem.vue'

interface Props {
  todos: Todo[]
  loading?: boolean
  selected?: string[]
  inBatchMode?: boolean
  enableSort?: boolean
}

interface Emits {
  (e: 'toggle', id: string): void
  (e: 'edit', todo: Todo): void
  (e: 'delete', id: string): void
  (e: 'select', id: string): void
  (e: 'long-press', todo: Todo): void
  (e: 'swipe-action', action: string, id: string): void
  (e: 'sort-change', todos: Todo[]): void
  (e: 'exit-sort-mode'): void
  (e: 'enter-sort-mode'): void
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  selected: () => [],
  inBatchMode: false,
  enableSort: false
})

const emit = defineEmits<Emits>()

const listContainer = ref<HTMLElement>()
const sortableInstance = ref<Sortable>()
const sortedTodos = ref<Todo[]>([...props.todos])
const isDragging = ref(false)
const draggedItemId = ref<string | null>(null)

// 监听todos变化
const updateSortedTodos = () => {
  if (!isDragging.value) {
    sortedTodos.value = [...props.todos]
  }
}

// 初始化拖拽排序
const initSortable = async () => {
  await nextTick()
  
  if (!listContainer.value || sortableInstance.value) return

  sortableInstance.value = new SortableJS(listContainer.value, {
    animation: 150,
    disabled: !props.enableSort,
    handle: '.drag-handle',
    ghostClass: 'sortable-ghost',
    chosenClass: 'sortable-chosen',
    dragClass: 'sortable-drag',
    forceFallback: true,
    fallbackClass: 'sortable-fallback',
    
    onStart: (evt: SortableEvent) => {
      isDragging.value = true
      const draggedElement = evt.item as HTMLElement
      const todoId = draggedElement.getAttribute('data-id')
      draggedItemId.value = todoId
      
      // 触摸反馈
      if (navigator.vibrate) {
        navigator.vibrate(30)
      }
    },
    
    onEnd: (evt: SortableEvent) => {
      isDragging.value = false
      draggedItemId.value = null
      
      const { oldIndex, newIndex } = evt
      
      if (oldIndex !== undefined && newIndex !== undefined && oldIndex !== newIndex) {
        // 更新排序
        const newTodos = [...sortedTodos.value]
        const movedTodo = newTodos.splice(oldIndex, 1)[0]
        newTodos.splice(newIndex, 0, movedTodo)
        
        sortedTodos.value = newTodos
        emit('sort-change', newTodos)
        
        // 触摸反馈
        if (navigator.vibrate) {
          navigator.vibrate([30, 100, 30])
        }
      }
    },
    
    onMove: (evt: SortableEvent) => {
      // 可以在这里添加拖拽过程中的逻辑
      return true
    }
  })
}

// 销毁排序实例
const destroySortable = () => {
  if (sortableInstance.value) {
    sortableInstance.value.destroy()
    sortableInstance.value = undefined
  }
}

// 更新排序状态
const updateSortableState = async () => {
  if (sortableInstance.value) {
    sortableInstance.value.option('disabled', !props.enableSort)
  }
  
  if (props.enableSort && !sortableInstance.value) {
    await initSortable()
  }
}

// 事件处理
const handleToggle = (id: string) => {
  emit('toggle', id)
}

const handleEdit = (todo: Todo) => {
  emit('edit', todo)
}

const handleDelete = (id: string) => {
  emit('delete', id)
}

const handleSelect = (id: string) => {
  emit('select', id)
}

const handleLongPress = (todo: Todo) => {
  if (!props.enableSort) {
    emit('long-press', todo)
  }
}

const handleSwipeAction = (action: string, id: string) => {
  emit('swipe-action', action, id)
}

const exitSortMode = () => {
  emit('exit-sort-mode')
}

// 组件挂载和卸载
onMounted(() => {
  updateSortedTodos()
  if (props.enableSort) {
    initSortable()
  }
})

onUnmounted(() => {
  destroySortable()
})

// 监听props变化
watch(
  () => props.todos,
  () => {
    updateSortedTodos()
  },
  { deep: true }
)

watch(
  () => props.enableSort,
  () => {
    updateSortableState()
  }
)
</script>

<style scoped>
.draggable-todo-list {
  position: relative;
}

.sort-mode-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 14px;
  font-weight: 500;
  animation: slideDown 0.3s ease;
}

@keyframes slideDown {
  from {
    transform: translateY(-100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.sort-mode-header .van-icon {
  font-size: 16px;
  margin-right: 8px;
}

.sortable-container {
  position: relative;
  transition: all 0.3s ease;
}

.sortable-container.sort-enabled {
  background-color: #f8f9fa;
}

.sortable-container.dragging {
  background-color: #f0f2f5;
}

.draggable-item {
  display: flex;
  align-items: center;
  background-color: white;
  transition: all 0.2s ease;
  position: relative;
}

.draggable-item.is-dragging {
  opacity: 0.8;
  transform: rotate(2deg);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
  z-index: 1000;
}

.drag-handle {
  width: 48px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f7f8fa;
  border-right: 1px solid #ebedf0;
  cursor: grab;
  user-select: none;
  transition: all 0.2s ease;
}

.drag-handle:active {
  cursor: grabbing;
  background-color: #e8f4fd;
}

.drag-handle .van-icon {
  font-size: 16px;
  color: #969799;
  transition: color 0.2s ease;
}

.drag-handle:active .van-icon {
  color: #1989fa;
}

.todo-item-wrapper {
  flex: 1;
  min-width: 0;
}

.sort-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  color: #646566;
  font-size: 13px;
  background-color: #f7f8fa;
  border-top: 1px solid #ebedf0;
}

.sort-hint .van-icon {
  font-size: 14px;
  margin-right: 6px;
  color: #1989fa;
}

/* Sortable样式 */
.sortable-ghost {
  opacity: 0.4;
  background-color: #e8f4fd;
}

.sortable-chosen {
  background-color: #f2f3f5;
}

.sortable-drag {
  opacity: 0.8;
  transform: rotate(5deg);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

.sortable-fallback {
  opacity: 0.8;
  background-color: white;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
  transform: rotate(2deg);
  border-radius: 8px;
  border: 2px solid #1989fa;
}

/* 响应式设计 */
@media (max-width: 375px) {
  .drag-handle {
    width: 40px;
  }
  
  .sort-mode-header {
    padding: 10px 12px;
    font-size: 13px;
  }
  
  .sort-hint {
    padding: 10px;
    font-size: 12px;
  }
}

/* 暗色模式 */
@media (prefers-color-scheme: dark) {
  .sortable-container.sort-enabled {
    background-color: #1a1a1a;
  }
  
  .sortable-container.dragging {
    background-color: #0d1117;
  }
  
  .draggable-item {
    background-color: #1e1e1e;
  }
  
  .drag-handle {
    background-color: #2d2d2d;
    border-right-color: #404040;
  }
  
  .drag-handle:active {
    background-color: #1a2a3a;
  }
  
  .sort-hint {
    background-color: #1a1a1a;
    color: #ccc;
    border-top-color: #404040;
  }
  
  .sortable-ghost {
    background-color: #1a2a3a;
  }
  
  .sortable-chosen {
    background-color: #2a2a2a;
  }
  
  .sortable-fallback {
    background-color: #1e1e1e;
    border-color: #4fc3f7;
  }
}

/* 减少动画模式 */
@media (prefers-reduced-motion: reduce) {
  .sort-mode-header,
  .draggable-item,
  .drag-handle,
  .sortable-container {
    animation: none;
    transition: none;
  }
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  .drag-handle {
    border-right: 2px solid #000;
  }
  
  .sort-mode-header {
    border-bottom: 2px solid #fff;
  }
  
  .sortable-fallback {
    border: 3px solid #000;
  }
}
</style>