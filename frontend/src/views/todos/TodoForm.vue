<template>
  <div class="todo-form-page">
    <van-nav-bar
      :title="isEdit ? '编辑任务' : '新建任务'"
      left-arrow
      @click-left="handleBack"
    >
      <template #right>
        <van-button
          type="primary"
          size="small"
          :loading="saving"
          @click="handleSave"
        >
          保存
        </van-button>
      </template>
    </van-nav-bar>

    <div class="form-content">
      <van-form @submit="handleSave">
        <van-cell-group inset>
          <!-- 任务标题 -->
          <van-field
            v-model="form.title"
            name="title"
            label="标题"
            placeholder="请输入任务标题"
            :rules="[{ required: true, message: '请输入任务标题' }]"
            maxlength="100"
            show-word-limit
          />

          <!-- 任务描述 -->
          <van-field
            v-model="form.description"
            name="description"
            label="描述"
            type="textarea"
            placeholder="请输入任务描述（可选）"
            rows="3"
            maxlength="500"
            show-word-limit
          />

          <!-- 分类选择 -->
          <van-field
            v-model="selectedCategoryName"
            name="category"
            label="分类"
            placeholder="请选择分类"
            readonly
            @click="showCategoryPicker = true"
          />

          <!-- 优先级 -->
          <van-field
            v-model="priorityText"
            name="priority"
            label="优先级"
            placeholder="请选择优先级"
            readonly
            @click="showPriorityPicker = true"
          />

          <!-- 截止时间 -->
          <van-field
            v-model="dueDateText"
            name="dueDate"
            label="截止时间"
            placeholder="请选择截止时间（可选）"
            readonly
            @click="showDatePicker = true"
          >
            <template #right-icon>
              <van-icon 
                v-if="form.dueDate" 
                name="clear" 
                @click.stop="clearDueDate"
              />
            </template>
          </van-field>

          <!-- 标签 -->
          <van-field
            v-model="tagsText"
            name="tags"
            label="标签"
            placeholder="请添加标签（可选）"
            readonly
            @click="showTagDialog = true"
          />
        </van-cell-group>

        <!-- 标签显示 -->
        <div v-if="form.tags.length > 0" class="tags-display">
          <van-tag
            v-for="tag in form.tags"
            :key="tag"
            type="primary"
            size="medium"
            closeable
            @close="removeTag(tag)"
          >
            {{ tag }}
          </van-tag>
        </div>
      </van-form>
    </div>

    <!-- 分类选择器 -->
    <van-popup v-model:show="showCategoryPicker" position="bottom">
      <van-picker
        :columns="categoryColumns"
        @confirm="onCategoryConfirm"
        @cancel="showCategoryPicker = false"
      />
    </van-popup>

    <!-- 优先级选择器 -->
    <van-popup v-model:show="showPriorityPicker" position="bottom">
      <van-picker
        :columns="priorityColumns"
        @confirm="onPriorityConfirm"
        @cancel="showPriorityPicker = false"
      />
    </van-popup>

    <!-- 日期时间选择器 -->
    <van-popup v-model:show="showDatePicker" position="bottom">
      <van-datetime-picker
        v-model="currentDate"
        type="datetime"
        :min-date="new Date()"
        @confirm="onDateConfirm"
        @cancel="showDatePicker = false"
      />
    </van-popup>

    <!-- 标签编辑对话框 -->
    <van-dialog
      v-model:show="showTagDialog"
      title="编辑标签"
      show-cancel-button
      @confirm="onTagConfirm"
    >
      <div class="tag-dialog-content">
        <van-field
          v-model="newTag"
          placeholder="输入新标签"
          @keyup.enter="addTag"
        />
        <div class="current-tags">
          <van-tag
            v-for="tag in form.tags"
            :key="tag"
            type="primary"
            size="medium"
            closeable
            @close="removeTag(tag)"
          >
            {{ tag }}
          </van-tag>
        </div>
        <van-button 
          type="primary" 
          size="small"
          @click="addTag"
        >
          添加标签
        </van-button>
      </div>
    </van-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showSuccessToast, showConfirmDialog } from 'vant'
import { useTodoStore } from '@/stores/todo'
import { useCategoryStore } from '@/stores/category'
import type { Todo, CreateTodoDto } from '@/types'

const router = useRouter()
const route = useRoute()
const todoStore = useTodoStore()
const categoryStore = useCategoryStore()

// 表单数据
const form = reactive({
  title: '',
  description: '',
  categoryId: '',
  priority: 0,
  dueDate: undefined as Date | undefined,
  tags: [] as string[]
})

// 界面状态
const saving = ref(false)
const isEdit = ref(false)
const currentTodoId = ref<string>('')

// 选择器状态
const showCategoryPicker = ref(false)
const showPriorityPicker = ref(false)
const showDatePicker = ref(false)
const showTagDialog = ref(false)
const currentDate = ref(new Date())
const newTag = ref('')

// 分类选择器数据
const categoryColumns = computed(() => {
  return categoryStore.categories.map(category => ({
    text: category.name,
    value: category.id
  }))
})

// 优先级选择器数据
const priorityColumns = [
  { text: '低', value: 0 },
  { text: '中', value: 1 },
  { text: '高', value: 2 },
  { text: '紧急', value: 3 }
]

// 计算属性
const selectedCategoryName = computed(() => {
  const category = categoryStore.categories.find(c => c.id === form.categoryId)
  return category?.name || ''
})

const priorityText = computed(() => {
  const priority = priorityColumns.find(p => p.value === form.priority)
  return priority?.text || ''
})

const dueDateText = computed(() => {
  if (!form.dueDate) return ''
  return form.dueDate.toLocaleString('zh-CN')
})

const tagsText = computed(() => {
  return form.tags.length > 0 ? `已添加 ${form.tags.length} 个标签` : ''
})

// 事件处理
const handleBack = async () => {
  // 检查是否有未保存的更改
  if (hasUnsavedChanges()) {
    const result = await showConfirmDialog({
      title: '提示',
      message: '有未保存的更改，确定要离开吗？'
    })
    if (!result) return
  }
  router.back()
}

const handleSave = async () => {
  if (!form.title.trim()) {
    showToast('请输入任务标题')
    return
  }

  saving.value = true
  
  try {
    const todoData: CreateTodoDto = {
      title: form.title.trim(),
      description: form.description.trim(),
      categoryId: form.categoryId || undefined,
      priority: form.priority,
      dueDate: form.dueDate?.toISOString(),
      tags: form.tags
    }

    if (isEdit.value && currentTodoId.value) {
      await todoStore.updateTodo(currentTodoId.value, todoData)
      showSuccessToast('任务更新成功')
    } else {
      await todoStore.createTodo(todoData)
      showSuccessToast('任务创建成功')
    }

    router.back()
  } catch (error: any) {
    showToast({
      message: error.message || '保存失败，请重试',
      type: 'fail'
    })
  } finally {
    saving.value = false
  }
}

// 选择器事件
const onCategoryConfirm = ({ selectedValues }: any) => {
  form.categoryId = selectedValues[0]
  showCategoryPicker.value = false
}

const onPriorityConfirm = ({ selectedValues }: any) => {
  form.priority = selectedValues[0]
  showPriorityPicker.value = false
}

const onDateConfirm = () => {
  form.dueDate = new Date(currentDate.value)
  showDatePicker.value = false
}

const clearDueDate = () => {
  form.dueDate = undefined
}

// 标签管理
const addTag = () => {
  const tag = newTag.value.trim()
  if (!tag) {
    showToast('请输入标签内容')
    return
  }
  
  if (form.tags.includes(tag)) {
    showToast('标签已存在')
    return
  }

  if (form.tags.length >= 5) {
    showToast('最多只能添加5个标签')
    return
  }

  form.tags.push(tag)
  newTag.value = ''
}

const removeTag = (tag: string) => {
  const index = form.tags.indexOf(tag)
  if (index > -1) {
    form.tags.splice(index, 1)
  }
}

const onTagConfirm = () => {
  showTagDialog.value = false
  newTag.value = ''
}

// 工具函数
const hasUnsavedChanges = () => {
  if (isEdit.value) {
    const originalTodo = todoStore.todos.find(t => t.id === currentTodoId.value)
    if (!originalTodo) return false
    
    return (
      form.title !== originalTodo.title ||
      form.description !== (originalTodo.description || '') ||
      form.categoryId !== (originalTodo.categoryId || '') ||
      form.priority !== originalTodo.priority ||
      form.dueDate?.toISOString() !== originalTodo.dueDate ||
      JSON.stringify(form.tags.sort()) !== JSON.stringify((originalTodo.tags || []).sort())
    )
  } else {
    return !!(form.title || form.description || form.categoryId || form.tags.length)
  }
}

const loadTodo = () => {
  const todoId = route.params.id as string
  if (todoId) {
    isEdit.value = true
    currentTodoId.value = todoId
    
    const todo = todoStore.todos.find(t => t.id === todoId)
    if (todo) {
      form.title = todo.title
      form.description = todo.description || ''
      form.categoryId = todo.categoryId || ''
      form.priority = todo.priority || 0
      form.dueDate = todo.dueDate ? new Date(todo.dueDate) : undefined
      form.tags = [...(todo.tags || [])]
      
      if (form.dueDate) {
        currentDate.value = new Date(form.dueDate)
      }
    }
  }
}

// 生命周期
onMounted(async () => {
  // 加载分类数据
  await categoryStore.fetchCategories()
  
  // 如果是编辑模式，加载任务数据
  loadTodo()
})
</script>

<style scoped>
.todo-form-page {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.form-content {
  padding: 1rem;
}

.tags-display {
  padding: 1rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tag-dialog-content {
  padding: 1rem;
}

.current-tags {
  margin: 1rem 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

:deep(.van-cell-group) {
  margin-bottom: 1rem;
}

:deep(.van-field__control) {
  font-size: 14px;
}

:deep(.van-button--small) {
  padding: 0 12px;
  height: 32px;
}
</style>