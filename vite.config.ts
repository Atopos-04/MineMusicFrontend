import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'


//添加了这个插件
import VueSetupExtend from "vite-plugin-vue-setup-extend"


// https://vitejs.dev/config/
// export default defineConfig({
//   plugins: [
//     vue(),
//   ],
//   resolve: {
//     alias: {
//       '@': fileURLToPath(new URL('./src', import.meta.url))
//     }
//   }
// })

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // 匹配所有以 /api 开头的请求
      '/api': {
        target: 'http://localhost:8080', // 你的后端服务地址
        changeOrigin: true,              // 允许跨域
        // 如果后端接口本身没有 /api 前缀，可以重写：
        // rewrite: (path) => path.replace(/^\/api/, '') 
      }
    }
  }
})