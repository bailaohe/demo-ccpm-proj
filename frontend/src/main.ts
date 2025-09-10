import './assets/main.css'

// Vant UI imports
import 'vant/lib/index.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

// 移动端适配
import { setRootPixel } from './utils/rem'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// 设置根字体大小用于rem适配
setRootPixel()

app.mount('#app')
