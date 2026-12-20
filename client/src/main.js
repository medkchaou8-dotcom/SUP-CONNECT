import { createApp } from 'vue'
import './assets/fonts.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import './assets/base.css'
import './assets/editorial.css'
import './assets/workspace.css'
import './assets/forum.css'
import App from './App.vue'
import { router } from './router/index.js'

// Resolve the first route before displaying the header, page and footer together.
const app = createApp(App).use(router)
router.isReady().then(() => app.mount('#app'))
