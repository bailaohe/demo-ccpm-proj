<template>
  <div class="empty-state">
    <van-empty
      :image="imageUrl"
      :image-size="imageSize"
      :description="description"
    >
      <template #image v-if="$slots.image">
        <slot name="image" />
      </template>
      
      <template #description v-if="$slots.description">
        <slot name="description" />
      </template>
      
      <van-button
        v-if="buttonText"
        :type="buttonType"
        :size="buttonSize"
        :round="buttonRound"
        @click="handleButtonClick"
      >
        {{ buttonText }}
      </van-button>
      
      <slot name="bottom" />
    </van-empty>
  </div>
</template>

<script setup lang="ts">
interface Props {
  imageUrl?: string
  imageSize?: string | number
  description?: string
  buttonText?: string
  buttonType?: 'primary' | 'success' | 'warning' | 'danger' | 'default'
  buttonSize?: 'large' | 'normal' | 'small' | 'mini'
  buttonRound?: boolean
}

interface Emits {
  (e: 'button-click'): void
}

withDefaults(defineProps<Props>(), {
  imageUrl: 'default',
  imageSize: '160px',
  description: '暂无数据',
  buttonText: '',
  buttonType: 'primary',
  buttonSize: 'normal',
  buttonRound: true
})

const emit = defineEmits<Emits>()

const handleButtonClick = () => {
  emit('button-click')
}
</script>

<style scoped>
.empty-state {
  padding: 40px 20px;
  text-align: center;
}

.van-empty {
  padding: 0;
}

.van-button {
  margin-top: 16px;
}
</style>