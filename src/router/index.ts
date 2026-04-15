import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import Layout from '../layout/LayoutView.vue'
import { useUserStore } from '../store/user'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginView.vue'),

    meta: { title: '登录/注册' }
  },
  {
    path: '/video-play',
    name: 'VideoPlay',
    component: () => import('../views/VideoPlayView.vue'),
    meta: { title: '视频播放' }
  },
  {
    path: '/',
    component: Layout,
    redirect: '/discover',
    children: [
      {
        path: 'discover',
        name: 'Discover',
        component: () => import('../views/DiscoverView.vue'),
        meta: { title: '推荐音乐' }
      },
      {
        path: 'playlist/:pid',
        name: 'Playlist',
        component: () => import('../views/PlaylistView.vue'),
        meta: { title: '歌单详情' }
      },
      {
        path: 'artist/:id',
        name: 'Artist',
        component: () => import('../views/ArtistView.vue'),
        meta: { title: '歌手详情' }
      },
      {
        path: 'album/:id',
        name: 'Album',
        component: () => import('../views/AlbumView.vue'),
        meta: { title: '专辑详情' }
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { title: '个人中心' }
      },
      {
        path: 'admin',
        name: 'Admin',
        component: () => import('../views/AdminView.vue'),
        // 路由守卫可以在这里增加权限校验
        beforeEnter: (to, from, next) => {
          const userStore = useUserStore();
          if (userStore.userInfo.role === 1) {
            next();
          } else {
            next('/discover'); // 非管理员跳转回首页
          }
        }
      },
      {
        path: 'search',
        name: 'Search',
        component: () => import('../views/SearchPageView.vue'),
        meta: { title: '搜索结果' }
      },
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

/**
 * 路由守卫：在每次路由跳转前执行
 */
// router.beforeEach((to, from, next) => {
//   // 1. 设置页面标题（可选）
//   if (to.meta.title) {
//     document.title = to.meta.title as string
//   }

//   // 2. 获取本地存储的 token
//   const token = localStorage.getItem('token')
//   // 打印一下，看看浏览器到底认为 token 是什么
//   console.log('当前Token状态:', token)
//   // 3. 判断逻辑
//   if (to.path !== '/login' && (token === null || token === '')) {
//     next('/login')
//   } else {
//     next()
//   }
// })
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()

  // 这里的 token 是 user.ts 里读取 localStorage 后的响应式值
  const isAuthenticated = userStore.token && userStore.token !== ''

  if (to.name !== 'Login' && !isAuthenticated) {
    // 没有登录，去登录页
    next({ name: 'Login' })
  } else if (to.name === 'Login' && isAuthenticated) {
    // 已登录，防止重复去登录页
    next({ name: 'Discover' })
  } else {
    next()
  }
})
export default router