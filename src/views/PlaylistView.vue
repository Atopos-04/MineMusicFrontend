<template>
    <div class="playlist-container" v-loading="loading">
        <div class="playlist-header" v-if="playlistInfo">
            <div class="playlist-header-wrapper">
                <div class="cover-section">
                    <div class="cover-wrapper">
                        <el-image class="playlist-cover" :src="playlistInfo.cover || '/default-playlist.png'"
                            fit="cover">
                            <template #error>
                                <div class="image-slot">
                                    <el-icon>
                                        <Picture />
                                    </el-icon>
                                </div>
                            </template>
                        </el-image>
                    </div>
                </div>

                <div class="info-section">
                    <div class="type-row">
                        <el-tag size="small" effect="dark" type="danger" round>歌单</el-tag>
                        <span class="create-time">{{ formatDate(playlistInfo.createTime) }} 创建</span>
                    </div>

                    <h1 class="playlist-title">{{ playlistInfo.name }}</h1>

                    <p v-if="playlistInfo.description" class="playlist-description">
                        {{ playlistInfo.description }}
                    </p>

                    <div class="metadata-row">
                        <div class="meta-item">
                            <span class="num">{{ songs.length }}</span>
                            <span class="label">首歌曲</span>
                        </div>
                        <div class="meta-divider"></div>
                        <div class="meta-item">
                            <span class="num">{{ totalPlayCount }}</span>
                            <span class="label">次播放</span>
                        </div>
                    </div>

                    <div class="action-row">
                        <el-button type="danger" size="large" round @click="playAll">
                            <el-icon>
                                <VideoPlay />
                            </el-icon>&nbsp;播放全部
                        </el-button>
                        <el-button size="large" round @click="openEditDialog">
                            <el-icon>
                                <Edit />
                            </el-icon>&nbsp;编辑歌单
                        </el-button>
                    </div>
                </div>
            </div>
        </div>

        <section class="song-list-section">
            <div class="section-header">
                <h2 class="title">歌曲列表</h2>
                <span class="count">共 {{ songs.length }} 首</span>
            </div>

            <el-table :data="songs" stripe style="width: 100%" @row-dblclick="handleRowClick" empty-text="歌单里还没有歌曲哦"
                class="custom-table">
                <el-table-column type="index" width="60" label="#" align="center" />
                <el-table-column label="音乐标题" min-width="200" show-overflow-tooltip>
                    <template #default="scope">
                        <div class="song-title-cell">
                            <span class="song-name">{{ scope.row.title }}</span>
                            <el-icon v-if="scope.row.mvUrl" class="mv-icon" @click.stop="openMV(scope.row.sid)"
                                title="观看MV">
                                <VideoCamera />
                            </el-icon>
                        </div>
                    </template>
                </el-table-column>
                <el-table-column label="歌手" min-width="150" show-overflow-tooltip>
                    <template #default="scope">
                        <span class="clickable-text" @click.stop="goToArtist(scope.row.aid)">
                            {{ scope.row.singerName || '未知歌手' }}
                        </span>
                    </template>
                </el-table-column>
                <el-table-column label="专辑" min-width="150" show-overflow-tooltip>
                    <template #default="scope">
                        <span class="clickable-text" @click.stop="goToAlbum(scope.row.alid)">
                            {{ scope.row.albumTitle || '未知专辑' }}
                        </span>
                    </template>
                </el-table-column>
                <el-table-column prop="duration" label="时长" width="100" align="center" />
                <el-table-column label="操作" width="120" align="center">
                    <template #default="scope">
                        <div class="table-actions">
                            <el-icon class="icon-btn download" @click.stop="handleDownload(scope.row)">
                                <Download />
                            </el-icon>
                            <el-icon class="icon-btn delete" @click.stop="handleRemoveSong(scope.row)">
                                <Delete />
                            </el-icon>
                        </div>
                    </template>
                </el-table-column>
            </el-table>
        </section>

        <el-dialog v-model="editDialogVisible" title="编辑歌单信息" width="420px" append-to-body>
            <el-form :model="editForm" label-position="top">
                <el-form-item label="歌单名称">
                    <el-input v-model="editForm.name" placeholder="请输入歌单名称" />
                </el-form-item>
                <el-form-item label="歌单简介">
                    <el-input v-model="editForm.description" type="textarea" :rows="4" placeholder="介绍一下这个歌单吧" />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="editDialogVisible = false">取消</el-button>
                <el-button type="primary" @click="submitEdit" :loading="submitLoading">保存修改</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import { usePlayerStore, type Song } from '../store/player'
import { Picture, VideoPlay, VideoCamera, Delete, Edit, Download } from '@element-plus/icons-vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const playerStore = usePlayerStore()

const loading = ref(false)
const submitLoading = ref(false)
const songs = ref<Song[]>([])
const playlistInfo = ref<any>(null)

const currentPid = computed(() => Number(route.params.pid))

const totalPlayCount = computed(() => {
    if (!songs.value.length) return 0
    return songs.value.reduce((sum, song) => sum + (song.playCount || 0), 0)
})

const editDialogVisible = ref(false)
const editForm = reactive({ name: '', description: '' })

// 逻辑保持原样（下载、封面获取、播放、删除等）
const handleDownload = async (row: Song) => {
    if (!row.url) return ElMessage.error('该歌曲暂无有效下载地址')
    try {
        const response = await fetch(row.url)
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.setAttribute('download', `${row.singerName} - ${row.title}.mp3`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
    } catch (error) {
        window.open(row.url, '_blank')
    }
}

const fetchFirstSongCover = async (sid: number) => {
    try {
        const res = await axios.get('/api/song/cover', {
            params: { sid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1 && res.data.data) {
            playlistInfo.value.cover = res.data.data
        }
    } catch (error) {
        console.error(error)
    }
}

const getPlaylistInfoFromStore = () => {
    if (!currentPid.value) return
    const info = userStore.playlists.find(p => p.pid === currentPid.value)
    if (info) playlistInfo.value = { ...info }
}

const fetchPlaylistSongs = async () => {
    const pid = currentPid.value
    if (!pid) return
    loading.value = true
    try {
        const res = await axios.get('/api/playlist/songs', {
            params: { pid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) {
            songs.value = res.data.data
            if (songs.value.length > 0) {
                await fetchFirstSongCover(songs.value[0].sid)
            } else if (playlistInfo.value) {
                playlistInfo.value.cover = null
            }
        }
    } catch (error) {
        console.error(error)
    } finally {
        loading.value = false
    }
}

const openEditDialog = () => {
    if (playlistInfo.value) {
        editForm.name = playlistInfo.value.name
        editForm.description = playlistInfo.value.description
        editDialogVisible.value = true
    }
}

const submitEdit = async () => {
    if (!editForm.name.trim()) return ElMessage.warning('名称不能为空')
    submitLoading.value = true
    try {
        const res = await axios.put('/api/playlist/update', {
            pid: currentPid.value,
            uid: userStore.userInfo.uid,
            name: editForm.name,
            description: editForm.description
        }, { headers: { token: userStore.token } })

        if (res.data.code === 1) {
            ElMessage.success('修改成功')
            editDialogVisible.value = false
            const index = userStore.playlists.findIndex(p => p.pid === currentPid.value)
            if (index !== -1) {
                userStore.playlists[index].name = editForm.name
                userStore.playlists[index].description = editForm.description
                playlistInfo.value.name = editForm.name
                playlistInfo.value.description = editForm.description
            }
        }
    } catch (error) {
        ElMessage.error('请求出错')
    } finally {
        submitLoading.value = false
    }
}

const handleRowClick = (row: Song) => {
    if (songs.value.length > 0) {
        playerStore.setListAndPlay(songs.value, row)
        row.playCount = (row.playCount || 0) + 1
    }
}

const playAll = () => {
    if (songs.value.length > 0) {
        playerStore.setListAndPlay(songs.value, songs.value[0])
    }
}

const handleRemoveSong = (row: Song) => {
    ElMessageBox.confirm(`确定从歌单移除《${row.title}》吗？`, '提示', { type: 'warning' }).then(async () => {
        const res = await axios.delete('/api/playlist/removeSong', {
            params: { pid: currentPid.value, sid: row.sid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) {
            ElMessage.success('移除成功')
            fetchPlaylistSongs()
        }
    }).catch(() => { })
}

const openMV = (sid: number) => {
    window.open(router.resolve({ path: '/video-play', query: { sid } }).href, '_blank')
}

const formatDate = (dateStr: string) => dateStr ? dateStr.split('T')[0] : '未知'
const goToArtist = (aid: number) => aid && router.push(`/artist/${aid}`)
const goToAlbum = (alid: number) => alid && router.push(`/album/${alid}`)

watch(() => route.params.pid, () => {
    getPlaylistInfoFromStore()
    fetchPlaylistSongs()
}, { immediate: true })

onMounted(() => {
    if (currentPid.value) {
        getPlaylistInfoFromStore()
        fetchPlaylistSongs()
    }
})
</script>

<style scoped>
/* 核心容器：对齐 ProfileView 的配色方案 */
.playlist-container {
    padding: 30px 40px;
    max-width: 1200px;
    margin: 0 auto;
    background-color: #ffffff;
    color: #303133;
}

/* 头部样式：采用 ProfileView 的浅灰背景卡片 */
.playlist-header {
    background: #f8f9fa;
    padding: 40px;
    border-radius: 20px;
    margin-bottom: 40px;
}

.playlist-header-wrapper {
    display: flex;
    gap: 40px;
    align-items: center;
}

.cover-wrapper {
    width: 220px;
    height: 220px;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.playlist-cover {
    width: 100%;
    height: 100%;
}

.image-slot {
    width: 100%;
    height: 100%;
    background: #eee;
    display: flex;
    justify-content: center;
    align-items: center;
    color: #909399;
    font-size: 40px;
}

.info-section {
    flex: 1;
}

.type-row {
    display: flex;
    align-items: center;
    gap: 15px;
    margin-bottom: 12px;
}

.create-time {
    font-size: 13px;
    color: #909399;
}

.playlist-title {
    font-size: 32px;
    font-weight: 700;
    margin: 0 0 15px 0;
    color: #1f2f3d;
}

.playlist-description {
    font-size: 14px;
    color: #606266;
    line-height: 1.6;
    margin-bottom: 20px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.metadata-row {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 25px;
}

.meta-item {
    display: flex;
    flex-direction: column;
}

.meta-item .num {
    font-size: 18px;
    font-weight: 700;
    color: #303133;
}

.meta-item .label {
    font-size: 12px;
    color: #909399;
}

.meta-divider {
    width: 1px;
    height: 24px;
    background: #dcdfe6;
}

.action-row {
    display: flex;
    gap: 15px;
}

/* 歌曲列表分区：对齐统一的红色侧边装饰条 */
.song-list-section {
    margin-bottom: 40px;
}

.section-header {
    display: flex;
    align-items: baseline;
    gap: 12px;
    margin-bottom: 20px;
}

.section-header .title {
    font-size: 20px;
    font-weight: 600;
    margin: 0;
    position: relative;
    padding-left: 14px;
}

.section-header .title::before {
    content: "";
    position: absolute;
    left: 0;
    top: 4px;
    bottom: 4px;
    width: 4px;
    background: #f56c6c;
    border-radius: 2px;
}

.section-header .count {
    font-size: 13px;
    color: #909399;
}

/* 表格样式自定义 */
.custom-table {
    border-radius: 10px;
    overflow: hidden;
}

.custom-table :deep(.el-table__header th) {
    background-color: #f5f7fa;
    color: #909399;
    font-weight: 600;
}

.song-title-cell {
    display: flex;
    align-items: center;
    gap: 10px;
}

.song-name {
    font-weight: 500;
    color: #303133;
}

.mv-icon {
    color: #f56c6c;
    cursor: pointer;
    font-size: 16px;
}

.clickable-text {
    color: #606266;
    cursor: pointer;
}

.clickable-text:hover {
    color: #f56c6c;
}

.table-actions {
    display: flex;
    justify-content: center;
    gap: 15px;
}

.icon-btn {
    font-size: 18px;
    cursor: pointer;
    color: #909399;
    transition: 0.2s;
}

.icon-btn:hover.download {
    color: #409eff;
}

.icon-btn:hover.delete {
    color: #f56c6c;
}

/* 响应式适配 */
@media (max-width: 768px) {
    .playlist-header-wrapper {
        flex-direction: column;
        text-align: center;
    }

    .action-row {
        justify-content: center;
    }

    .metadata-row {
        justify-content: center;
    }

    .playlist-header {
        padding: 30px 20px;
    }
}
</style>