import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useUserStore = defineStore('user', () => {
    // 1. 从本地存储读取原始字符串
    const localToken = localStorage.getItem('token')
    const localUserInfo = localStorage.getItem('userInfo')

    // 2. 定义响应式状态 (State)
    const token = ref<string>(localToken || '')
    const userInfo = ref<any>(
        (localUserInfo && localUserInfo !== "undefined")
            ? JSON.parse(localUserInfo)
            : {}
    )

    // 用户的所有歌单
    const playlists = ref<any[]>([])

    // --- 新增：全局专辑订阅状态 ---
    const subscribedAlbums = ref<any[]>([])

    // 计算属性：返回所有已订阅专辑的 ID 数组，用于页面快速判断 isSubscribed
    const subscribedAlbumIds = computed(() => subscribedAlbums.value.map(a => a.alid))

    /**
     * 从后端同步最新的订阅专辑列表
     */
    const fetchGlobalSubscribedAlbums = async () => {
        if (!token.value) return
        try {
            const res = await axios.get('/api/album-subscription/list', {
                headers: { token: token.value }
            })
            if (res.data.code === 1) {
                subscribedAlbums.value = res.data.data
            }
        } catch (error) {
            console.error('同步订阅列表失败', error)
        }
    }

    /**
     * 设置用户数据 (登录成功时调用)
     */
    const setUserData = (newToken: string, user: any) => {
        token.value = newToken
        userInfo.value = user
        localStorage.setItem('token', newToken)
        localStorage.setItem('userInfo', JSON.stringify(user))
    }

    /**
     * 更新全局歌单列表
     */
    const setPlaylists = (list: any[]) => {
        playlists.value = list
    }

    /**
     * 清除用户数据 (退出登录时调用)
     */
    const clearUserData = () => {
        token.value = ''
        userInfo.value = {}
        playlists.value = []
        subscribedAlbums.value = [] // 退出时清空
        localStorage.removeItem('token')
        localStorage.removeItem('userInfo')
    }

    return {
        token,
        userInfo,
        playlists,
        subscribedAlbums,
        subscribedAlbumIds,
        fetchGlobalSubscribedAlbums,
        setUserData,
        setPlaylists,
        clearUserData
    }
})