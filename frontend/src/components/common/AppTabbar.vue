<template>
  <van-tabbar
    v-model="activeTab"
    :fixed="fixed"
    :border="border"
    :z-index="zIndex"
    :safe-area-inset-bottom="safeAreaInsetBottom"
    @change="handleTabChange"
  >
    <van-tabbar-item
      v-for="item in tabs"
      :key="item.name"
      :name="item.name"
      :icon="item.icon"
      :badge="item.badge"
      :dot="item.dot"
      @click="handleTabClick(item)"
    >
      {{ item.label }}
    </van-tabbar-item>
  </van-tabbar>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'

interface TabItem {
  name: string
  label: string
  icon: string
  route: string
  badge?: string | number
  dot?: boolean
}

interface Props {
  fixed?: boolean
  border?: boolean
  zIndex?: number
  safeAreaInsetBottom?: boolean
}

interface Emits {
  (e: 'tab-change', name: string): void
}

const props = withDefaults(defineProps<Props>(), {
  fixed: true,
  border: true,
  zIndex: 1,
  safeAreaInsetBottom: true
})

const emit = defineEmits<Emits>()
const router = useRouter()
const route = useRoute()

// 定义底部标签页
const tabs: TabItem[] = [
  {
    name: 'todos',
    label: '待办',
    icon: 'orders-o',
    route: '/todos'
  },
  {
    name: 'categories',
    label: '分类',
    icon: 'apps-o',
    route: '/categories'
  },
  {
    name: 'stats',
    label: '统计',
    icon: 'bar-chart-o',
    route: '/stats'
  },
  {
    name: 'profile',
    label: '我的',
    icon: 'user-o',
    route: '/profile'
  }
]

// 当前激活的标签
const activeTab = ref('')

// 根据当前路由设置激活标签
const setActiveTabFromRoute = () => {
  const currentPath = route.path
  const matchedTab = tabs.find(tab => currentPath.startsWith(tab.route))
  if (matchedTab) {
    activeTab.value = matchedTab.name
  }
}

// 监听路由变化
watch(() => route.path, setActiveTabFromRoute, { immediate: true })

// 处理标签切换
const handleTabChange = (name: string) => {
  emit('tab-change', name)
}

// 处理标签点击
const handleTabClick = (item: TabItem) => {
  if (route.path !== item.route) {
    router.push(item.route)
  }
}
</script>

<style scoped>
.van-tabbar {
  background-color: var(--van-tabbar-background);
}

.van-tabbar-item {
  color: var(--van-tabbar-item-text-color);
}

.van-tabbar-item--active {
  color: var(--van-tabbar-item-active-color);
}
</style>