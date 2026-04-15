// 引入createApp用于创建应用
import { createApp } from 'vue'
// 引入App根组件
import App from './App.vue'
// 引入路由器
import router from './router'
// 引入pinia
import { createPinia } from 'pinia'
// 引入Wplayer
import WPlayer from 'vue-wplayer'
// 引入element plus
import ElementPlus from 'element-plus'
// 引入Vuetify
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'


// 引入组件
import lbAudio from 'lb-audio-v3';

// 引入组件样式
import 'lb-audio-v3/style'


const vuetify = createVuetify({
    components,
    directives,
    icons: {
        defaultSet: 'mdi',
        aliases,
        sets: {
            mdi,
        },
    },
})

// 创建一个应用
const app = createApp(App)
const pinia = createPinia()
// 使用路由
app.use(router)
// 使用pinia
app.use(pinia)
// 引入Vuetify
app.use(vuetify)
// 引入element plus
app.use(ElementPlus)

app.component('MusicPlayer', lbAudio)

app.use(WPlayer)
// 挂载整个应用到app容器中
app.mount('#app')


import 'element-plus/dist/index.css'


