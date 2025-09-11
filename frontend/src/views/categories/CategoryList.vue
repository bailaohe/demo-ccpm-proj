<template>
  <div class="category-list-page">
    <van-nav-bar title="分类管理" left-arrow @click-left="$router.back()">
      <template #right>
        <van-button type="primary" size="small" @click="showAddDialog = true">
          添加
        </van-button>
      </template>
    </van-nav-bar>

    <div class="category-content">
      <!-- 分类列表 -->
      <van-list>
        <van-cell
          v-for="category in categories"
          :key="category.id"
          :title="category.name"
          :label="`${category.taskCount || 0} 个任务`"
          is-link
          @click="editCategory(category)"
        >
          <template #icon>
            <div 
              class="category-color" 
              :style="{ backgroundColor: category.color || '#1989fa' }"
            ></div>
          </template>
          <template #right-icon>
            <van-button
              type="danger"
              size="mini"
              @click.stop="deleteCategory(category.id)"
            >
              删除
            </van-button>
          </template>
        </van-cell>
      </van-list>

      <!-- 空状态 -->
      <van-empty
        v-if="categories.length === 0"
        description="暂无分类"
        image="search"
      />
    </div>

    <!-- 添加/编辑分类对话框 -->
    <van-dialog
      v-model:show="showAddDialog"
      :title="editingCategory ? '编辑分类' : '添加分类'"
      show-cancel-button
      @confirm="handleSaveCategory"
      @cancel="resetForm"
    >
      <div class="category-form">
        <van-field
          v-model="form.name"
          label="分类名称"
          placeholder="请输入分类名称"
          required
        />
        
        <van-field
          v-model="form.color"
          label="分类颜色"
          placeholder="请选择颜色"
          readonly
          @click="showColorPicker = true"
        >
          <template #right-icon>
            <div 
              class="color-preview" 
              :style="{ backgroundColor: form.color || '#1989fa' }"
            ></div>
          </template>
        </van-field>
      </div>
    </van-dialog>

    <!-- 颜色选择器 -->
    <van-popup v-model:show="showColorPicker" position="bottom">
      <div class="color-picker">
        <div class="color-title">选择颜色</div>
        <div class="color-grid">
          <div
            v-for="color in predefinedColors"
            :key="color"
            class="color-item"
            :class="{ active: form.color === color }"
            :style="{ backgroundColor: color }"
            @click="selectColor(color)"
          ></div>
        </div>
        <van-button 
          type="primary" 
          block 
          @click="showColorPicker = false"
          style="margin-top: 1rem;"
        >
          确定
        </van-button>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast, showConfirmDialog } from 'vant'
import { useCategoryStore } from '@/stores/category'
import type { Category } from '@/types'

const router = useRouter()
const categoryStore = useCategoryStore()

// 响应式数据
const showAddDialog = ref(false)
const showColorPicker = ref(false)
const editingCategory = ref<Category | null>(null)

const form = reactive({
  name: '',
  color: '#1989fa'
})

// 预定义颜色
const predefinedColors = [
  '#1989fa', '#07c160', '#ff976a', '#ed4014',
  '#9c26b0', '#ff9800', '#795548', '#607d8b',
  '#e91e63', '#2196f3', '#4caf50', '#ff5722',
  '#673ab7', '#ffc107', '#009688', '#8bc34a'
]

// 计算属性
const categories = computed(() => categoryStore.categories)

// 方法
const editCategory = (category: Category) => {
  editingCategory.value = category
  form.name = category.name
  form.color = category.color || '#1989fa'
  showAddDialog.value = true
}

const deleteCategory = async (categoryId: string) => {
  const result = await showConfirmDialog({
    title: '确认删除',
    message: '删除分类后，该分类下的任务将变为无分类状态。确定要删除吗？'
  })
  
  if (result) {
    try {
      await categoryStore.deleteCategory(categoryId)
      showSuccessToast('分类删除成功')
    } catch (error: any) {
      showToast({
        message: error.message || '删除失败',
        type: 'fail'
      })
    }
  }
}

const handleSaveCategory = async () => {
  if (!form.name.trim()) {
    showToast('请输入分类名称')
    return
  }

  try {
    if (editingCategory.value) {
      // 编辑分类
      await categoryStore.updateCategory(editingCategory.value.id, {
        name: form.name.trim(),
        color: form.color
      })
      showSuccessToast('分类更新成功')
    } else {
      // 添加分类
      await categoryStore.createCategory({
        name: form.name.trim(),
        color: form.color
      })
      showSuccessToast('分类创建成功')
    }
    
    resetForm()
    showAddDialog.value = false
  } catch (error: any) {
    showToast({
      message: error.message || '保存失败',
      type: 'fail'
    })
  }
}

const selectColor = (color: string) => {
  form.color = color
}

const resetForm = () => {
  form.name = ''
  form.color = '#1989fa'
  editingCategory.value = null
}

// 生命周期
onMounted(async () => {
  try {
    await categoryStore.fetchCategories()
  } catch (error: any) {
    showToast({
      message: error.message || '加载分类失败',
      type: 'fail'
    })
  }
})
</script>

<style scoped>
.category-list-page {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.category-content {
  padding: 1rem;
}

.category-color {
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  margin-right: 0.5rem;
}

.category-form {
  padding: 1rem;
}

.color-preview {
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  border: 2px solid #fff;
  box-shadow: 0 0 0 1px #ddd;
}

.color-picker {
  padding: 1rem;
}

.color-title {
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 1rem;
  text-align: center;
}

.color-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin-bottom: 1rem;
}

.color-item {
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  cursor: pointer;
  transition: transform 0.2s;
  position: relative;
}

.color-item:hover {
  transform: scale(1.1);
}

.color-item.active::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-weight: bold;
  font-size: 1rem;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.5);
}

:deep(.van-cell__title) {
  font-weight: 500;
}

:deep(.van-cell__label) {
  color: #969799;
  font-size: 0.75rem;
}

:deep(.van-button--mini) {
  padding: 0 0.5rem;
  height: 1.5rem;
  font-size: 0.75rem;
}
</style>