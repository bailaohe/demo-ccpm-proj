<template>
  <van-dialog
    v-model:show="visible"
    :title="title"
    :message="message"
    :width="width"
    :message-align="messageAlign"
    :show-cancel-button="showCancelButton"
    :show-confirm-button="showConfirmButton"
    :cancel-button-text="cancelButtonText"
    :confirm-button-text="confirmButtonText"
    :cancel-button-color="cancelButtonColor"
    :confirm-button-color="confirmButtonColor"
    :close-on-click-overlay="closeOnClickOverlay"
    @confirm="handleConfirm"
    @cancel="handleCancel"
    @close="handleClose"
  >
    <template #title v-if="$slots.title">
      <slot name="title" />
    </template>
    
    <template #message v-if="$slots.message">
      <slot name="message" />
    </template>
    
    <template #footer v-if="$slots.footer">
      <slot name="footer" />
    </template>
  </van-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

interface Props {
  show?: boolean
  title?: string
  message?: string
  width?: string | number
  messageAlign?: 'left' | 'center' | 'right'
  showCancelButton?: boolean
  showConfirmButton?: boolean
  cancelButtonText?: string
  confirmButtonText?: string
  cancelButtonColor?: string
  confirmButtonColor?: string
  closeOnClickOverlay?: boolean
}

interface Emits {
  (e: 'update:show', show: boolean): void
  (e: 'confirm'): void
  (e: 'cancel'): void
  (e: 'close'): void
}

const props = withDefaults(defineProps<Props>(), {
  show: false,
  title: '提示',
  message: '',
  width: '320px',
  messageAlign: 'center',
  showCancelButton: true,
  showConfirmButton: true,
  cancelButtonText: '取消',
  confirmButtonText: '确认',
  cancelButtonColor: '#969799',
  confirmButtonColor: '#ee0a24',
  closeOnClickOverlay: false
})

const emit = defineEmits<Emits>()

const visible = ref(props.show)

// 监听外部传入的show变化
watch(() => props.show, (newVal) => {
  visible.value = newVal
})

// 监听内部visible变化，同步到外部
watch(visible, (newVal) => {
  emit('update:show', newVal)
})

const handleConfirm = () => {
  emit('confirm')
}

const handleCancel = () => {
  emit('cancel')
}

const handleClose = () => {
  emit('close')
}
</script>

<style scoped>
.van-dialog {
  border-radius: 12px;
}
</style>