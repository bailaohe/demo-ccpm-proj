<template>
  <div class="skeleton-loader" :class="{ [`skeleton-${variant}`]: variant }">
    <!-- 待办项骨架屏 -->
    <div v-if="variant === 'todo-item'" class="todo-item-skeleton">
      <div class="skeleton-checkbox"></div>
      <div class="skeleton-content">
        <div class="skeleton-title"></div>
        <div class="skeleton-description"></div>
        <div class="skeleton-meta">
          <div class="skeleton-tag"></div>
          <div class="skeleton-tag"></div>
          <div class="skeleton-date"></div>
        </div>
      </div>
    </div>

    <!-- 待办列表骨架屏 -->
    <div v-else-if="variant === 'todo-list'" class="todo-list-skeleton">
      <div v-for="n in count" :key="n" class="todo-item-skeleton">
        <div class="skeleton-checkbox"></div>
        <div class="skeleton-content">
          <div class="skeleton-title" :style="{ width: getRandomWidth() }"></div>
          <div v-if="Math.random() > 0.3" class="skeleton-description" :style="{ width: getRandomWidth(60, 85) }"></div>
          <div class="skeleton-meta">
            <div v-if="Math.random() > 0.5" class="skeleton-tag"></div>
            <div v-if="Math.random() > 0.6" class="skeleton-tag"></div>
            <div v-if="Math.random() > 0.4" class="skeleton-date"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 卡片类骨架屏 -->
    <div v-else-if="variant === 'card'" class="card-skeleton">
      <div class="skeleton-header">
        <div class="skeleton-avatar"></div>
        <div class="skeleton-header-content">
          <div class="skeleton-title"></div>
          <div class="skeleton-subtitle"></div>
        </div>
      </div>
      <div v-if="showContent" class="skeleton-body">
        <div v-for="n in contentLines" :key="n" class="skeleton-line" :style="{ width: getRandomWidth() }"></div>
      </div>
    </div>

    <!-- 列表项骨架屏 -->
    <div v-else-if="variant === 'list-item'" class="list-item-skeleton">
      <div class="skeleton-avatar"></div>
      <div class="skeleton-content">
        <div class="skeleton-title"></div>
        <div class="skeleton-subtitle"></div>
      </div>
      <div class="skeleton-action"></div>
    </div>

    <!-- 文本块骨架屏 -->
    <div v-else-if="variant === 'text'" class="text-skeleton">
      <div v-for="n in count" :key="n" class="skeleton-line" :style="{ width: getRandomWidth() }"></div>
    </div>

    <!-- 按钮骨架屏 -->
    <div v-else-if="variant === 'button'" class="button-skeleton" :class="size">
      <div class="skeleton-button"></div>
    </div>

    <!-- 图片骨架屏 -->
    <div v-else-if="variant === 'image'" class="image-skeleton" :style="{ width, height }">
      <div class="skeleton-image">
        <van-icon name="photo-o" />
      </div>
    </div>

    <!-- 默认通用骨架屏 -->
    <div v-else class="generic-skeleton">
      <div v-for="n in count" :key="n" class="skeleton-row">
        <div class="skeleton-avatar"></div>
        <div class="skeleton-content">
          <div class="skeleton-title"></div>
          <div class="skeleton-subtitle"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  variant?: 'todo-item' | 'todo-list' | 'card' | 'list-item' | 'text' | 'button' | 'image' | 'generic'
  count?: number
  size?: 'small' | 'medium' | 'large'
  width?: string
  height?: string
  showContent?: boolean
  contentLines?: number
  animated?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'generic',
  count: 3,
  size: 'medium',
  width: '100%',
  height: '200px',
  showContent: true,
  contentLines: 3,
  animated: true
})

// 生成随机宽度
const getRandomWidth = (min = 40, max = 100) => {
  const width = Math.floor(Math.random() * (max - min + 1)) + min
  return `${width}%`
}
</script>

<style scoped>
.skeleton-loader {
  padding: 16px;
  background-color: var(--theme-surface, #fff);
}

/* 通用骨架屏基础样式 */
.skeleton-element {
  background: linear-gradient(90deg, 
    var(--theme-background-dark, #f0f0f0) 25%, 
    var(--theme-border, #e0e0e0) 50%, 
    var(--theme-background-dark, #f0f0f0) 75%
  );
  background-size: 200% 100%;
  border-radius: 4px;
  position: relative;
  overflow: hidden;
}

.skeleton-loader:not(.skeleton-static) .skeleton-element::after {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, 
    transparent 0%, 
    rgba(255, 255, 255, 0.4) 50%, 
    transparent 100%
  );
  animation: skeleton-shimmer 1.5s infinite ease-in-out;
}

@keyframes skeleton-shimmer {
  0% {
    left: -100%;
  }
  100% {
    left: 100%;
  }
}

/* 待办项骨架屏 */
.todo-item-skeleton {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid var(--theme-border, #ebedf0);
}

.todo-item-skeleton:last-child {
  border-bottom: none;
}

.skeleton-checkbox {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 2px;
}

.skeleton-content {
  flex: 1;
  min-width: 0;
}

.skeleton-title {
  height: 18px;
  margin-bottom: 8px;
  border-radius: 4px;
}

.skeleton-description {
  height: 14px;
  margin-bottom: 8px;
  border-radius: 4px;
  opacity: 0.7;
}

.skeleton-meta {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 6px;
}

.skeleton-tag {
  width: 40px;
  height: 20px;
  border-radius: 10px;
}

.skeleton-date {
  width: 60px;
  height: 16px;
  border-radius: 4px;
  opacity: 0.6;
}

/* 卡片骨架屏 */
.card-skeleton {
  border-radius: 8px;
  overflow: hidden;
}

.skeleton-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.skeleton-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  flex-shrink: 0;
}

.skeleton-header-content {
  flex: 1;
}

.skeleton-body {
  margin-top: 12px;
}

.skeleton-line {
  height: 14px;
  margin-bottom: 8px;
  border-radius: 4px;
}

.skeleton-line:last-child {
  margin-bottom: 0;
}

/* 列表项骨架屏 */
.list-item-skeleton {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--theme-border, #ebedf0);
}

.skeleton-action {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  flex-shrink: 0;
}

/* 文本骨架屏 */
.text-skeleton .skeleton-line {
  height: 16px;
  margin-bottom: 8px;
  border-radius: 4px;
}

/* 按钮骨架屏 */
.button-skeleton {
  display: inline-block;
}

.skeleton-button {
  border-radius: 6px;
}

.button-skeleton.small .skeleton-button {
  width: 60px;
  height: 32px;
}

.button-skeleton.medium .skeleton-button {
  width: 80px;
  height: 40px;
}

.button-skeleton.large .skeleton-button {
  width: 120px;
  height: 48px;
}

/* 图片骨架屏 */
.image-skeleton {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  background-color: var(--theme-background-dark, #f0f0f0);
}

.skeleton-image {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--theme-text-tertiary, #969799);
  font-size: 24px;
}

/* 通用骨架屏 */
.skeleton-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.skeleton-subtitle {
  height: 14px;
  margin-top: 4px;
  border-radius: 4px;
  opacity: 0.7;
}

/* 所有骨架屏元素应用基础样式 */
.skeleton-checkbox,
.skeleton-title,
.skeleton-description,
.skeleton-tag,
.skeleton-date,
.skeleton-avatar,
.skeleton-line,
.skeleton-action,
.skeleton-button,
.skeleton-subtitle {
  @extend .skeleton-element;
}

/* 骨架屏元素基础样式 - 使用实际CSS而非@extend */
.skeleton-checkbox,
.skeleton-title,
.skeleton-description,
.skeleton-tag,
.skeleton-date,
.skeleton-avatar,
.skeleton-line,
.skeleton-action,
.skeleton-button,
.skeleton-subtitle {
  background: linear-gradient(90deg, 
    var(--theme-background-dark, #f0f0f0) 25%, 
    var(--theme-border, #e0e0e0) 50%, 
    var(--theme-background-dark, #f0f0f0) 75%
  );
  background-size: 200% 100%;
  border-radius: 4px;
  position: relative;
  overflow: hidden;
}

.skeleton-loader:not(.skeleton-static) .skeleton-checkbox::after,
.skeleton-loader:not(.skeleton-static) .skeleton-title::after,
.skeleton-loader:not(.skeleton-static) .skeleton-description::after,
.skeleton-loader:not(.skeleton-static) .skeleton-tag::after,
.skeleton-loader:not(.skeleton-static) .skeleton-date::after,
.skeleton-loader:not(.skeleton-static) .skeleton-avatar::after,
.skeleton-loader:not(.skeleton-static) .skeleton-line::after,
.skeleton-loader:not(.skeleton-static) .skeleton-action::after,
.skeleton-loader:not(.skeleton-static) .skeleton-button::after,
.skeleton-loader:not(.skeleton-static) .skeleton-subtitle::after {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, 
    transparent 0%, 
    rgba(255, 255, 255, 0.4) 50%, 
    transparent 100%
  );
  animation: skeleton-shimmer 1.5s infinite ease-in-out;
}

/* 暗色主题适配 */
@media (prefers-color-scheme: dark) {
  .skeleton-checkbox,
  .skeleton-title,
  .skeleton-description,
  .skeleton-tag,
  .skeleton-date,
  .skeleton-avatar,
  .skeleton-line,
  .skeleton-action,
  .skeleton-button,
  .skeleton-subtitle {
    background: linear-gradient(90deg, 
      var(--theme-background-dark, #2a2a2a) 25%, 
      var(--theme-border, #404040) 50%, 
      var(--theme-background-dark, #2a2a2a) 75%
    );
  }

  .skeleton-loader:not(.skeleton-static) .skeleton-checkbox::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-title::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-description::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-tag::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-date::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-avatar::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-line::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-action::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-button::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-subtitle::after {
    background: linear-gradient(90deg, 
      transparent 0%, 
      rgba(255, 255, 255, 0.1) 50%, 
      transparent 100%
    );
  }
}

/* 减少动画模式 */
@media (prefers-reduced-motion: reduce) {
  .skeleton-loader:not(.skeleton-static) .skeleton-checkbox::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-title::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-description::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-tag::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-date::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-avatar::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-line::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-action::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-button::after,
  .skeleton-loader:not(.skeleton-static) .skeleton-subtitle::after {
    animation: none;
  }
}

/* 响应式设计 */
@media (max-width: 375px) {
  .skeleton-loader {
    padding: 12px;
  }
  
  .todo-item-skeleton {
    padding: 12px 0;
  }
  
  .skeleton-avatar {
    width: 32px;
    height: 32px;
  }
  
  .skeleton-title {
    height: 16px;
  }
  
  .skeleton-description {
    height: 12px;
  }
}
</style>