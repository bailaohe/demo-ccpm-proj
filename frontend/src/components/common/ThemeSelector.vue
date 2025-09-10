<template>
  <div class="theme-selector">
    <div class="theme-header">
      <h3>主题设置</h3>
      <van-switch
        v-model="enableAutoTheme"
        @change="handleAutoThemeChange"
        active-text="自动"
        inactive-text="手动"
        size="20"
      />
    </div>

    <div class="theme-options">
      <div
        v-for="theme in availableThemes"
        :key="theme.name"
        class="theme-option"
        :class="{
          active: currentTheme.name === theme.name && !enableAutoTheme,
          disabled: enableAutoTheme
        }"
        @click="selectTheme(theme)"
      >
        <div class="theme-preview">
          <div
            class="theme-colors"
            :style="{
              background: `linear-gradient(135deg, ${theme.colors.primary} 0%, ${theme.colors.success} 100%)`
            }"
          >
            <div
              class="color-dot"
              :style="{ backgroundColor: theme.colors.primary }"
            ></div>
            <div
              class="color-dot"
              :style="{ backgroundColor: theme.colors.success }"
            ></div>
            <div
              class="color-dot"
              :style="{ backgroundColor: theme.colors.warning }"
            ></div>
            <div
              class="color-dot"
              :style="{ backgroundColor: theme.colors.danger }"
            ></div>
          </div>
          
          <div
            class="theme-surface"
            :style="{
              backgroundColor: theme.colors.surface,
              color: theme.colors.textPrimary,
              borderColor: theme.colors.border
            }"
          >
            <div class="theme-text" :style="{ color: theme.colors.textPrimary }">
              {{ theme.displayName }}
            </div>
            <div class="theme-subtext" :style="{ color: theme.colors.textSecondary }">
              示例文本
            </div>
          </div>
        </div>

        <div class="theme-info">
          <div class="theme-name">{{ theme.displayName }}</div>
          <div class="theme-desc">
            {{ theme.isDark ? '深色主题，保护视力' : '浅色主题，清新简约' }}
          </div>
        </div>

        <van-icon
          v-if="currentTheme.name === theme.name && !enableAutoTheme"
          name="success"
          class="theme-selected"
        />
      </div>
    </div>

    <!-- 系统主题选项 -->
    <div
      class="theme-option auto-theme"
      :class="{ active: enableAutoTheme }"
      @click="enableAutoMode"
    >
      <div class="theme-preview auto-preview">
        <div class="auto-icon">
          <van-icon name="setting-o" />
        </div>
      </div>

      <div class="theme-info">
        <div class="theme-name">跟随系统</div>
        <div class="theme-desc">
          根据系统设置自动切换主题
        </div>
      </div>

      <van-icon
        v-if="enableAutoTheme"
        name="success"
        class="theme-selected"
      />
    </div>

    <!-- 主题预览 -->
    <div class="theme-demo">
      <div class="demo-header" :style="{ 
        backgroundColor: currentTheme.colors.surface,
        borderBottomColor: currentTheme.colors.border
      }">
        <div :style="{ color: currentTheme.colors.textPrimary }">
          示例页面
        </div>
      </div>
      
      <div class="demo-content" :style="{ 
        backgroundColor: currentTheme.colors.background 
      }">
        <div class="demo-card" :style="{ 
          backgroundColor: currentTheme.colors.surface,
          borderColor: currentTheme.colors.border,
          boxShadow: `0 2px 8px ${currentTheme.colors.shadow}`
        }">
          <div class="demo-title" :style="{ color: currentTheme.colors.textPrimary }">
            待办事项示例
          </div>
          <div class="demo-text" :style="{ color: currentTheme.colors.textSecondary }">
            这是一个示例待办事项，展示当前主题的颜色效果
          </div>
          
          <div class="demo-buttons">
            <van-button
              type="primary"
              size="small"
              :style="{ backgroundColor: currentTheme.colors.primary }"
            >
              主要按钮
            </van-button>
            <van-button
              type="success"
              size="small"
              :style="{ backgroundColor: currentTheme.colors.success }"
            >
              成功按钮
            </van-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { showToast } from 'vant'
import { themeManager, availableThemes } from '@/utils/theme'
import type { Theme } from '@/utils/theme'

const currentTheme = ref(themeManager.getCurrentTheme())
const enableAutoTheme = ref(false)

// 检查是否启用了自动主题
const checkAutoTheme = () => {
  if (typeof window !== 'undefined') {
    const savedTheme = localStorage.getItem('app-theme')
    enableAutoTheme.value = savedTheme === 'system'
  }
}

// 选择主题
const selectTheme = (theme: Theme) => {
  if (enableAutoTheme.value) return
  
  themeManager.setTheme(theme)
  currentTheme.value = theme
  
  showToast({
    type: 'success',
    message: `已切换到${theme.displayName}`
  })
}

// 启用自动模式
const enableAutoMode = () => {
  enableAutoTheme.value = true
  themeManager.setSystemTheme()
  
  showToast({
    type: 'success',
    message: '已启用跟随系统主题'
  })
}

// 处理自动主题切换
const handleAutoThemeChange = (enabled: boolean) => {
  if (enabled) {
    enableAutoMode()
  } else {
    // 手动模式，使用当前主题
    const current = themeManager.getCurrentTheme()
    themeManager.setTheme(current)
    
    showToast({
      type: 'success',
      message: '已切换到手动模式'
    })
  }
}

// 主题变化监听器
let themeUnsubscribe: (() => void) | null = null

onMounted(() => {
  checkAutoTheme()
  
  // 监听主题变化
  themeUnsubscribe = themeManager.addListener((theme) => {
    currentTheme.value = theme
  })
})

onUnmounted(() => {
  if (themeUnsubscribe) {
    themeUnsubscribe()
  }
})
</script>

<style scoped>
.theme-selector {
  padding: 16px;
  background-color: var(--theme-background, #f7f8fa);
  min-height: 100vh;
}

.theme-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--theme-border, #ebedf0);
}

.theme-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--theme-text-primary, #323233);
}

.theme-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.theme-option {
  display: flex;
  align-items: center;
  padding: 16px;
  background-color: var(--theme-background-light, #ffffff);
  border: 2px solid var(--theme-border, #ebedf0);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
}

.theme-option:hover {
  border-color: var(--theme-primary, #1989fa);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px var(--theme-shadow, rgba(0, 0, 0, 0.1));
}

.theme-option.active {
  border-color: var(--theme-primary, #1989fa);
  background-color: var(--theme-primary, #1989fa);
  color: white;
}

.theme-option.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.theme-preview {
  width: 60px;
  height: 40px;
  border-radius: 6px;
  overflow: hidden;
  position: relative;
  margin-right: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.theme-colors {
  width: 100%;
  height: 60%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.color-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.5);
}

.theme-surface {
  width: 100%;
  height: 40%;
  border-top: 1px solid;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 4px;
}

.theme-text {
  font-size: 8px;
  font-weight: 500;
  line-height: 1;
  margin-bottom: 1px;
}

.theme-subtext {
  font-size: 6px;
  line-height: 1;
  opacity: 0.8;
}

.theme-info {
  flex: 1;
  min-width: 0;
}

.theme-name {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 4px;
  color: inherit;
}

.theme-desc {
  font-size: 13px;
  opacity: 0.8;
  color: inherit;
}

.theme-selected {
  font-size: 20px;
  color: var(--theme-success, #07c160);
}

.theme-option.active .theme-selected {
  color: white;
}

.auto-theme {
  border-style: dashed;
}

.auto-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--theme-primary, #1989fa) 0%, var(--theme-success, #07c160) 100%);
}

.auto-icon {
  color: white;
  font-size: 20px;
  animation: rotate 2s linear infinite;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.theme-demo {
  margin-top: 24px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 12px var(--theme-shadow, rgba(0, 0, 0, 0.1));
}

.demo-header {
  padding: 12px 16px;
  border-bottom: 1px solid;
  font-size: 16px;
  font-weight: 500;
}

.demo-content {
  padding: 16px;
}

.demo-card {
  padding: 16px;
  border-radius: 8px;
  border: 1px solid;
}

.demo-title {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 8px;
}

.demo-text {
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 12px;
}

.demo-buttons {
  display: flex;
  gap: 8px;
}

/* 响应式设计 */
@media (max-width: 375px) {
  .theme-selector {
    padding: 12px;
  }
  
  .theme-option {
    padding: 12px;
  }
  
  .theme-preview {
    width: 50px;
    height: 32px;
  }
  
  .theme-name {
    font-size: 14px;
  }
  
  .theme-desc {
    font-size: 12px;
  }
}

/* 减少动画模式 */
@media (prefers-reduced-motion: reduce) {
  .theme-option,
  .auto-icon {
    transition: none;
    animation: none;
  }
}
</style>