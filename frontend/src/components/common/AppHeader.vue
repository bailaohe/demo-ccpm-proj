<template>
  <van-nav-bar
    :title="title"
    :left-text="leftText"
    :right-text="rightText"
    :left-arrow="showBackButton"
    :fixed="fixed"
    :placeholder="placeholder"
    :z-index="zIndex"
    @click-left="handleLeftClick"
    @click-right="handleRightClick"
  >
    <template #left v-if="$slots.left">
      <slot name="left" />
    </template>
    
    <template #title v-if="$slots.title">
      <slot name="title" />
    </template>
    
    <template #right>
      <div class="header-right">
        <!-- 网络状态指示器 -->
        <NetworkStatus v-if="showNetworkStatus" />
        
        <!-- 右侧插槽内容 -->
        <slot name="right" />
      </div>
    </template>
  </van-nav-bar>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import NetworkStatus from '@/components/NetworkStatus.vue'

interface Props {
  title?: string
  leftText?: string
  rightText?: string
  showBackButton?: boolean
  showNetworkStatus?: boolean
  fixed?: boolean
  placeholder?: boolean
  zIndex?: number
}

interface Emits {
  (e: 'left-click'): void
  (e: 'right-click'): void
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  leftText: '',
  rightText: '',
  showBackButton: false,
  showNetworkStatus: true,
  fixed: true,
  placeholder: true,
  zIndex: 1
})

const emit = defineEmits<Emits>()
const router = useRouter()

const handleLeftClick = () => {
  emit('left-click')
  if (props.showBackButton) {
    router.back()
  }
}

const handleRightClick = () => {
  emit('right-click')
}
</script>

<style scoped>
.van-nav-bar {
  background-color: var(--van-nav-bar-background);
  color: var(--van-nav-bar-text-color);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>