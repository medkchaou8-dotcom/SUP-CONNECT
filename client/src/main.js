import { createApp } from 'vue'
import './assets/fonts.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './assets/palette.css'
import './assets/main.css'
import './assets/galleries.css'
import App from './App.vue'
import { router } from './router/index.js'

// Resolve the first route before displaying the header, page and footer together.
const app = createApp(App).use(router)
router.isReady().then(() => app.mount('#app'))
