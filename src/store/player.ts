import { defineStore } from 'pinia'
import { ref, watch, computed } from 'vue'
import axios from 'axios'
import { useUserStore } from './user'

export interface Song {
    sid: number;
    title: string;
    aid: number;
    alid: number;
    url: string;
    cover: string;
    duration: string;
    lyric?: string;
    playCount?: number;
    singerName?: string;
    albumTitle?: string;
    isLiked?: boolean;
    mvUrl?: string;
}

export const usePlayerStore = defineStore('player', () => {
    const userStore = useUserStore()

    // --- 1. State ---
    const getLocalData = (key: string) => {
        const data = localStorage.getItem(key)
        return (data && data !== "undefined") ? JSON.parse(data) : null
    }

    const currentSong = ref<Song | null>(getLocalData('currentSong'))
    const playList = ref<Song[]>(getLocalData('playList') || [])
    const isPlaying = ref(false)

    // 【新增】为了配合 LayoutView 恢复状态，我们需要一个可写的 index 状态
    const activeIndex = ref(0)

    // --- 2. Getters ---
    const formattedMusicList = computed({
        get: () => playList.value.map(song => ({
            name: song.title,
            author: song.singerName || '未知歌手',
            url: song.url,
            img: song.cover,
            lrc: song.lyric || ''
        })),
        // 【补全】增加 set 方法，虽然通常不直接改计算属性，但为了兼容你的 LayoutView 赋值操作
        set: (val: any[]) => {
            // 这里逻辑较为复杂，因为 formattedMusicList 是转换后的，
            // 建议通过 action 设置原 playList，见下方的 setPlayListAction
        }
    })

    const currentIndex = computed(() => {
        if (!currentSong.value || playList.value.length === 0) return activeIndex.value
        const index = playList.value.findIndex(s => s.sid === currentSong.value?.sid)
        return index !== -1 ? index : activeIndex.value
    })

    // --- 3. Actions ---

    // 【新增】供 LayoutView 调用的显式设置方法
    const setPlayList = (newList: Song[]) => {
        playList.value = newList
    }

    const setCurrentIndex = (index: number) => {
        activeIndex.value = index
        if (playList.value[index]) {
            currentSong.value = playList.value[index]
        }
    }

    const recordPlay = async (sid: number) => {
        if (!sid) return;
        try {
            await axios.post(`/api/song/updatePlayCount/${sid}`, null, {
                headers: { token: userStore.token }
            });
        } catch (error) {
            console.error('播放量更新失败:', error);
        }
    }

    const saveToLocal = () => {
        localStorage.setItem('currentSong', JSON.stringify(currentSong.value))
        localStorage.setItem('playList', JSON.stringify(playList.value))
    }

    const playSong = (song: Song) => {
        const index = playList.value.findIndex(s => s.sid === song.sid)
        if (index === -1) {
            playList.value.push(song)
        }
        currentSong.value = song
        isPlaying.value = true
        saveToLocal()
        recordPlay(song.sid)
    }

    const setListAndPlay = (list: Song[], targetSong: Song) => {
        playList.value = [...list]
        currentSong.value = targetSong
        isPlaying.value = true
        saveToLocal()
        recordPlay(targetSong.sid)
    }

    const togglePlay = () => {
        if (currentSong.value) {
            isPlaying.value = !isPlaying.value
        }
    }

    const clearPlayList = () => {
        playList.value = []
        currentSong.value = null
        isPlaying.value = false
        activeIndex.value = 0
        localStorage.removeItem('currentSong')
        localStorage.removeItem('playList')
    }

    // --- 4. Watch ---
    watch(playList, () => {
        saveToLocal()
    }, { deep: true })

    return {
        currentSong,
        playList,
        isPlaying,
        formattedMusicList,
        currentIndex,
        activeIndex, // 暴露给外部
        playSong,
        setListAndPlay,
        togglePlay,
        clearPlayList,
        saveToLocal,
        setPlayList,    // 【新增暴露】
        setCurrentIndex // 【新增暴露】
    }
})