import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/main.css'
import { setupIcons } from './utils/icons'

setupIcons()

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
