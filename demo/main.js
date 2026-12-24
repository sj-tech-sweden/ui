import '@quasar/extras/material-icons/material-icons.css'
import 'quasar/dist/quasar.css'
import '../css/fonts.css'
import '../css/tokens.css'
import '../css/quasar.css'
import '../css/base.css'
import '../css/components.css'
import { Dialog, Quasar } from 'quasar'
import { createApp } from 'vue'
import brand from '../brand.json'
import DemoPage from './DemoPage.vue'

// ?theme=light or ?theme=dark opens the page in that theme.
const theme = new URLSearchParams(location.search).get('theme')
createApp(DemoPage)
  .use(Quasar, { plugins: { Dialog }, config: { brand, dark: theme ? theme === 'dark' : 'auto' } })
  .mount('#app')
