<template>
    <div class="discover-container">
        <div class="banner-section" v-loading="loading.banner">
            <el-carousel :interval="5000" type="card" height="280px" class="banner" indicator-position="outside">
                <el-carousel-item v-for="album in bannerAlbums" :key="album.alid">
                    <div class="banner-card" @click="goToAlbum(album.alid)">
                        <div class="card-cover-box">
                            <img :src="album.cover || '/default-album.png'" class="card-cover-img" loading="lazy" />
                            <div class="cd-disc"></div>
                        </div>

                        <div class="card-info-box">
                            <div class="info-header">
                                <el-tag size="small" effect="dark" type="danger" class="new-tag">NEW</el-tag>
                                <span class="pub-date">{{ formatDate(album.pubDate) }} 发行</span>
                            </div>
                            <h2 class="album-title">{{ album.title }}</h2>
                            <p class="singer-name">{{ album.singerName }}</p>
                            <p class="album-intro" v-if="album.intro">{{ album.intro }}</p>
                        </div>
                    </div>
                </el-carousel-item>

                <el-carousel-item v-if="!loading.banner && bannerAlbums.length === 0">
                    <div class="banner-card empty-card">
                        <el-empty description="暂无推荐专辑" :image-size="80" />
                    </div>
                </el-carousel-item>
            </el-carousel>
        </div>

        <section class="content-section" v-loading="loading.recommend">
            <div class="section-header">
                <div class="header-left">
                    <h3 class="section-title">猜你喜欢</h3>
                    <span class="section-desc">根据你的听歌品味生成</span>
                </div>
                <el-button link type="primary" class="btn-refresh" @click="fetchRecommendSongs">
                    <el-icon>
                        <Refresh />
                    </el-icon>
                    <span>换一批</span>
                </el-button>
            </div>

            <div class="song-grid">
                <div v-for="song in recommendSongs" :key="song.sid" class="song-card" @click="playMusic(song)">
                    <div class="card-cover-wrapper">
                        <img :src="song.cover || '/default-cover.png'" class="card-cover" loading="lazy" />

                        <div class="card-action-bar" @click.stop>
                            <el-dropdown trigger="click" @command="(pid: number) => handleAddToPlaylist(song, pid)">
                                <div class="action-item" title="添加到歌单">
                                    <el-icon>
                                        <Plus />
                                    </el-icon>
                                </div>
                                <template #dropdown>
                                    <el-dropdown-menu>
                                        <el-dropdown-item v-for="pl in userStore.playlists" :key="pl.pid"
                                            :command="pl.pid">
                                            {{ pl.name }}
                                        </el-dropdown-item>
                                        <el-dropdown-item v-if="userStore.playlists.length === 0"
                                            disabled>暂无歌单</el-dropdown-item>
                                    </el-dropdown-menu>
                                </template>
                            </el-dropdown>
                        </div>

                        <div class="card-play-btn">
                            <el-icon>
                                <CaretRight />
                            </el-icon>
                        </div>
                    </div>
                    <div class="card-info">
                        <div class="card-title">{{ song.title }}</div>
                        <div class="card-subtitle">{{ song.singerName }}</div>
                    </div>
                </div>
            </div>
        </section>

        <div class="two-column-layout">
            <section class="list-column" v-loading="loading.artist">
                <div class="section-header">
                    <h3 class="section-title">关注歌手新歌</h3>
                </div>
                <div class="list-card">
                    <el-scrollbar height="400px">
                        <div v-for="song in artistLatestSongs" :key="song.sid" class="list-item"
                            @click="playMusic(song)">
                            <!-- <span class="item-index">{{ index + 1 }}</span> -->
                            <img :src="song.cover || '/default-cover.png'" class="item-img" />
                            <div class="item-detail">
                                <div class="item-name">{{ song.title }}</div>
                                <div class="item-author">{{ song.singerName }}</div>
                            </div>

                            <div class="item-ops" @click.stop>
                                <el-dropdown trigger="click" @command="(pid: number) => handleAddToPlaylist(song, pid)">
                                    <el-icon class="more-icon">
                                        <Plus />
                                    </el-icon>
                                    <template #dropdown>
                                        <el-dropdown-menu>
                                            <el-dropdown-item v-for="pl in userStore.playlists" :key="pl.pid"
                                                :command="pl.pid">
                                                {{ pl.name }}
                                            </el-dropdown-item>
                                        </el-dropdown-menu>
                                    </template>
                                </el-dropdown>
                            </div>

                            <span class="item-date">{{ formatDateStyle(song.createTime) }}</span>
                        </div>
                        <el-empty v-if="!loading.artist && !artistLatestSongs.length" description="暂无新歌" />
                    </el-scrollbar>
                </div>
            </section>

            <section class="list-column" v-loading="loading.album">
                <div class="section-header">
                    <h3 class="section-title">收藏专辑动态</h3>
                </div>
                <div class="list-card">
                    <el-scrollbar height="400px">
                        <div v-for="song in albumLatestSongs" :key="song.sid" class="list-item"
                            @click="playMusic(song)">
                            <!-- <span class="item-index">{{ index + 1 }}</span> -->
                            <img :src="song.cover || '/default-cover.png'" class="item-img" />
                            <div class="item-detail">
                                <div class="item-name">{{ song.title }}</div>
                                <div class="item-author">{{ song.albumTitle }}</div>
                            </div>

                            <div class="item-ops" @click.stop>
                                <el-dropdown trigger="click" @command="(pid: number) => handleAddToPlaylist(song, pid)">
                                    <el-icon class="more-icon">
                                        <Plus />
                                    </el-icon>
                                    <template #dropdown>
                                        <el-dropdown-menu>
                                            <el-dropdown-item v-for="pl in userStore.playlists" :key="pl.pid"
                                                :command="pl.pid">
                                                {{ pl.name }}
                                            </el-dropdown-item>
                                        </el-dropdown-menu>
                                    </template>
                                </el-dropdown>
                            </div>

                            <span class="item-date">{{ formatDateStyle(song.createTime) }}</span>
                        </div>
                        <el-empty v-if="!loading.album && !albumLatestSongs.length" description="暂无动态" />
                    </el-scrollbar>
                </div>
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { useUserStore } from '../store/user'
import { usePlayerStore } from '../store/player'
import { Refresh, CaretRight, Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const userStore = useUserStore()
const playerStore = usePlayerStore()
const router = useRouter()

const loading = reactive({
    banner: false,
    recommend: false,
    artist: false,
    album: false
})

const bannerAlbums = ref<any[]>([])
const recommendSongs = ref<any[]>([])
const artistLatestSongs = ref<any[]>([])
const albumLatestSongs = ref<any[]>([])

const reqConfig = { headers: { token: userStore.token } }

const fetchRecommendAlbums = async () => {
    loading.banner = true
    try {
        const res = await axios.get('/api/album/recommend', reqConfig)
        if (res.data.code === 1) bannerAlbums.value = res.data.data
    } finally { loading.banner = false }
}

const fetchRecommendSongs = async () => {
    loading.recommend = true
    try {
        const res = await axios.get('/api/recommend/songs', reqConfig)
        if (res.data.code === 1) recommendSongs.value = res.data.data
    } finally { loading.recommend = false }
}

const fetchArtistLatest = async () => {
    loading.artist = true
    try {
        const res = await axios.get('/api/song/artist-latest', reqConfig)
        if (res.data.code === 1) artistLatestSongs.value = res.data.data
    } finally { loading.artist = false }
}

const fetchAlbumLatest = async () => {
    loading.album = true
    try {
        const res = await axios.get('/api/song/latest-subscribed', reqConfig)
        if (res.data.code === 1) albumLatestSongs.value = res.data.data
    } finally { loading.album = false }
}

// 添加到歌单逻辑实现
const handleAddToPlaylist = async (song: any, pid: number) => {
    try {
        const res = await axios.post('/api/playlist/addSong', null, {
            params: { pid, sid: song.sid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) {
            ElMessage.success('已添加到歌单')
        } else {
            ElMessage.warning(res.data.msg || '添加失败')
        }
    } catch (error) {
        ElMessage.error('网络异常')
    }
}

const initData = async () => {
    await Promise.allSettled([
        fetchRecommendAlbums(),
        fetchRecommendSongs(),
        fetchArtistLatest(),
        fetchAlbumLatest()
    ])
}

const goToAlbum = (alid: number) => alid && router.push(`/album/${alid}`)
const playMusic = (song: any) => song.sid && playerStore.setListAndPlay([song], song)
const formatDate = (dateStr: string) => dateStr ? dateStr.split('T')[0] : ''
const formatDateStyle = (dateStr: string) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}-${date.getDate()}`
}

onMounted(() => {
    initData()
})
</script>

<style scoped>
/* ===== 全局变量与容器 ===== */
.discover-container {
    --primary-red: #ec4141;
    --bg-main: #ffffff;
    --bg-sub: #f9f9f9;
    --bg-card: #f5f5f7;
    --text-main: #333333;
    --text-sub: #666666;
    --border-color: #ebeef5;
    background-color: var(--bg-main);
    min-height: 100vh;
    padding-bottom: 80px;
    color: var(--text-main);
}

/* Banner 样式 */
.banner-section {
    padding: 30px 40px;
    background-color: var(--bg-sub);
}

.banner :deep(.el-carousel__item--card) {
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.banner-card {
    height: 100%;
    background-color: var(--bg-card);
    display: flex;
    align-items: center;
    padding: 0 40px;
    cursor: pointer;
}

.card-cover-box {
    position: relative;
    width: 200px;
    height: 200px;
    flex-shrink: 0;
    margin-right: 40px;
    z-index: 2;
}

.card-cover-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
    position: relative;
    z-index: 3;
}

.cd-disc {
    position: absolute;
    top: 5px;
    right: -25px;
    width: 190px;
    height: 190px;
    background: repeating-radial-gradient(circle at center, #333, #333 10px, #444 11px, #333 12px);
    border-radius: 50%;
    z-index: 1;
}

.card-info-box {
    flex: 1;
    min-width: 0;
}

.album-title {
    font-size: 30px;
    font-weight: bold;
    margin: 10px 0;
}

.singer-name {
    color: var(--primary-red);
    margin-bottom: 20px;
}

/* 猜你喜欢 & 歌单操作 */
.content-section {
    padding: 30px 40px;
}

.song-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 25px;
}

.card-cover-wrapper {
    position: relative;
    border-radius: 8px;
    overflow: hidden;
    aspect-ratio: 1;
}

.card-action-bar {
    position: absolute;
    top: 8px;
    right: 8px;
    opacity: 0;
    transition: opacity 0.3s;
    z-index: 10;
}

.song-card:hover .card-action-bar {
    opacity: 1;
}

.action-item {
    width: 28px;
    height: 28px;
    background: rgba(0, 0, 0, 0.5);
    color: #fff;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.card-play-btn {
    position: absolute;
    right: 10px;
    bottom: 10px;
    width: 36px;
    height: 36px;
    background: rgba(255, 255, 255, 0.9);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--primary-red);
    opacity: 0;
    transition: 0.3s;
}

.song-card:hover .card-play-btn {
    opacity: 1;
}

/* 列表动态 */
.two-column-layout {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
    padding: 0 40px;
}

.list-card {
    background: var(--bg-sub);
    border-radius: 12px;
    padding: 10px 0;
    border: 1px solid var(--border-color);
}

.list-item {
    display: flex;
    align-items: center;
    padding: 12px 20px;
    cursor: pointer;
}

.list-item:hover {
    background: #f0f0f2;
}

.item-img {
    width: 50px;
    height: 50px;
    border-radius: 6px;
    margin-right: 15px;
}

.item-detail {
    flex: 1;
}

.item-ops {
    margin-right: 15px;
    opacity: 0;
}

.list-item:hover .item-ops {
    opacity: 1;
}

.more-icon {
    font-size: 18px;
    color: #999;
    cursor: pointer;
}

@media (max-width: 900px) {
    .two-column-layout {
        grid-template-columns: 1fr;
    }

    .cd-disc {
        display: none;
    }
}
</style>