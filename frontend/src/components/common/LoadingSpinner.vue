<template>
  <div class="loading-spinner" :class="{ 'is-fullscreen': fullscreen }">
    <van-loading
      :type="type"
      :size="size"
      :color="color"
      :text-color="textColor"
      :vertical="vertical"
    >
      {{ text }}
    </van-loading>
    <div v-if="overlay" class="loading-overlay" />
  </div>
</template>

<script setup lang="ts">
interface Props {
  type?: 'circular' | 'spinner'
  size?: string | number
  color?: string
  textColor?: string
  text?: string
  vertical?: boolean
  fullscreen?: boolean
  overlay?: boolean
}

withDefaults(defineProps<Props>(), {
  type: 'circular',
  size: '30px',
  color: '#1989fa',
  textColor: '#c8c9cc',
  text: '加载中...',
  vertical: false,
  fullscreen: false,
  overlay: true
})
</script>

<style scoped>
.loading-spinner {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  position: relative;
}

.loading-spinner.is-fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  background-color: rgba(255, 255, 255, 0.9);
  padding: 0;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.8);
  z-index: -1;
}

.van-loading {
  z-index: 1;
}
</style>