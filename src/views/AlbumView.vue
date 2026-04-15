<template>
    <div class="album-container" v-loading="loading">
        <el-card class="album-info-card" v-if="albumInfo">
            <div class="album-header">
                <div class="cover-wrapper">
                    <el-upload v-if="userStore.userInfo.role === 1" class="cover-uploader" action=""
                        :http-request="handleCoverUpload" :show-file-list="false">
                        <el-image class="album-cover-main" :src="albumInfo.cover || '/default-album.png'" fit="cover">
                            <template #error>
                                <div class="image-slot"><el-icon>
                                        <Picture />
                                    </el-icon></div>
                            </template>
                        </el-image>
                        <div class="cover-mask">
                            <el-icon>
                                <Camera />
                            </el-icon>
                            <span>修改封面</span>
                        </div>
                    </el-upload>
                    <el-image v-else class="album-cover-main" :src="albumInfo.cover || '/default-album.png'"
                        fit="cover" />
                </div>

                <div class="header-text">
                    <div class="name-row">
                        <h2 class="album-title">{{ albumInfo.title }}</h2>
                        <el-tag size="small" effect="plain" class="type-tag">专辑</el-tag>

                        <el-button :type="isSubscribed ? 'info' : 'warning'"
                            :icon="isSubscribed ? 'StarFilled' : 'Star'" round size="default" class="sub-btn"
                            @click="toggleSubscription">
                            {{ isSubscribed ? '已收藏' : '收藏专辑' }}
                        </el-button>
                    </div>

                    <div class="meta-data">
                        <div class="meta-item">
                            <span class="label">歌手：</span>
                            <span class="value clickable" @click="goToArtist(albumInfo.aid)">{{ albumInfo.singerName
                                }}</span>
                        </div>
                        <div class="meta-item">
                            <span class="label">发行时间：</span>
                            <span class="value">{{ albumInfo.pubDate }}</span>
                        </div>
                    </div>

                    <p class="album-intro">{{ albumInfo.intro || '暂无专辑介绍' }}</p>

                    <div class="header-actions">
                        <el-button type="danger" icon="VideoPlay" round @click="playAll">播放全部</el-button>
                        <el-button v-if="userStore.userInfo.role === 1" type="primary" icon="Plus" round
                            @click="openAddSongDialog">添加歌曲</el-button>
                    </div>
                </div>
            </div>
        </el-card>

        <el-card class="song-list-card">
            <template #header>
                <div class="card-header">
                    <span class="title">歌曲列表</span>
                    <span class="count">共 {{ songs.length }} 首歌</span>
                </div>
            </template>

            <el-table :data="songs" stripe style="width: 100%" @row-dblclick="handleRowClick">
                <el-table-column type="index" width="60" label="#" align="center" />
                <el-table-column label="音乐标题" min-width="250">
                    <template #default="scope">
                        <div class="song-title-cell">
                            <span class="song-name">{{ scope.row.title }}</span>
                            <el-icon v-if="scope.row.mvUrl" class="mv-icon" @click.stop="openMV(scope.row.sid)">
                                <VideoCamera />
                            </el-icon>
                        </div>
                    </template>
                </el-table-column>
                <el-table-column prop="singerName" label="歌手" width="180">
                    <template #default="scope">
                        <span class="clickable-text" @click.stop="goToArtist(scope.row.aid)">
                            {{ scope.row.singerName || albumInfo?.singerName }}
                        </span>
                    </template>
                </el-table-column>
                <el-table-column prop="duration" label="时长" width="100" align="center" />

                <el-table-column label="操作" width="150" align="center">
                    <template #default="scope">
                        <div class="op-icons">
                            <el-dropdown trigger="click"
                                @command="(pid: number) => handleAddToPlaylist(scope.row, pid)">
                                <el-icon class="action-icon" title="添加到歌单">
                                    <CirclePlus />
                                </el-icon>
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

                            <el-icon v-if="userStore.userInfo.role === 1" class="action-icon delete-icon"
                                @click.stop="handleDeleteSong(scope.row)" title="删除歌曲">
                                <Delete />
                            </el-icon>
                        </div>
                    </template>
                </el-table-column>
            </el-table>
        </el-card>

        <el-dialog v-model="showAddSongDialog" title="添加歌曲到此专辑" width="550px" destroy-on-close>
            <el-form :model="songForm" label-width="100px">
                <el-form-item label="歌曲标题" required><el-input v-model="songForm.title" /></el-form-item>
                <el-form-item label="时长" required><el-input v-model="songForm.duration"
                        placeholder="例如 03:45" /></el-form-item>
                <el-form-item label="音频文件" required><input type="file" accept="audio/*"
                        @change="e => handleFileChange(e, 'music')" /></el-form-item>
                <el-form-item label="歌词文件" required><input type="file" accept=".lrc"
                        @change="e => handleFileChange(e, 'lrc')" /></el-form-item>
                <el-form-item label="MV视频"><input type="file" accept="video/*"
                        @change="e => handleFileChange(e, 'mv')" /></el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="showAddSongDialog = false">取消</el-button>
                <el-button type="primary" :loading="submitLoading" @click="submitAddSong">确认上传</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import { usePlayerStore, type Song } from '../store/player'
import { Picture, Camera, VideoCamera, CirclePlus, Delete, Star, StarFilled, VideoPlay, Plus } from '@element-plus/icons-vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const playerStore = usePlayerStore()
const loading = ref(false)
const submitLoading = ref(false)
const songs = ref<Song[]>([])
const albumInfo = ref<any>(null)

const isSubscribed = computed(() =>
    userStore.subscribedAlbumIds.includes(Number(route.params.id))
)

const showAddSongDialog = ref(false)
const songForm = ref({ title: '', duration: '', musicFile: null as File | null, lrcFile: null as File | null, mvFile: null as File | null })

const fetchAlbumDetail = async (alid: number) => {
    try {
        const res = await axios.get(`/api/album/${alid}`, { headers: { token: userStore.token } })
        if (res.data.code === 1) albumInfo.value = res.data.data
    } catch (error) { ElMessage.error('获取详情失败') }
}

const fetchAlbumSongs = async (alid: number) => {
    loading.value = true
    try {
        const res = await axios.get('/api/song/albumSongs', { params: { alid }, headers: { token: userStore.token } })
        if (res.data.code === 1) {
            songs.value = res.data.data.map((s: Song) => ({
                ...s,
                singerName: s.singerName || albumInfo.value?.singerName,
                cover: s.cover || albumInfo.value?.cover
            }))
        }
    } finally { loading.value = false }
}

const toggleSubscription = async () => {
    const alid = albumInfo.value.alid
    try {
        if (isSubscribed.value) {
            const res = await axios.delete('/api/album-subscription/unsubscribe', {
                params: { alid },
                headers: { token: userStore.token }
            })
            if (res.data.code === 1) {
                ElMessage.success('已取消收藏')
                userStore.fetchGlobalSubscribedAlbums()
            }
        } else {
            const res = await axios.post(`/api/album-subscription/subscribe?alid=${alid}`, null, {
                headers: { token: userStore.token }
            })
            if (res.data.code === 1) {
                ElMessage.success('专辑收藏成功')
                userStore.fetchGlobalSubscribedAlbums()
            }
        }
    } catch (error) { ElMessage.error('操作异常') }
}

const loadPageData = async (id: any) => {
    const alid = Number(id)
    if (alid) {
        await fetchAlbumDetail(alid)
        fetchAlbumSongs(alid)
        userStore.fetchGlobalSubscribedAlbums()
    }
}

const handleRowClick = (row: Song) => {
    if (songs.value.length > 0) {
        playerStore.setListAndPlay(songs.value, row)
        ElMessage.success(`正在播放：${row.title}`)
    }
}

const playAll = () => {
    if (songs.value.length > 0) {
        playerStore.setListAndPlay(songs.value, songs.value[0])
        ElMessage.success(`已开始播放专辑《${albumInfo.value?.title}》`)
    } else { ElMessage.warning('暂无歌曲') }
}

const handleCoverUpload = async (options: any) => {
    const formData = new FormData()
    formData.append('file', options.file)
    try {
        const res = await axios.post('/api/upload/album/cover', formData, {
            params: { alid: albumInfo.value.alid },
            headers: { token: userStore.token, 'Content-Type': 'multipart/form-data' }
        })
        if (res.data.code === 1) { albumInfo.value.cover = res.data.data; ElMessage.success('更新成功') }
    } catch (error) { ElMessage.error('上传失败') }
}

const handleFileChange = (e: any, type: string) => {
    const file = e.target.files[0]
    if (type === 'music') songForm.value.musicFile = file
    if (type === 'lrc') songForm.value.lrcFile = file
    if (type === 'mv') songForm.value.mvFile = file
}

const submitAddSong = async () => {
    const { title, duration, musicFile, lrcFile, mvFile } = songForm.value
    if (!title || !duration || !musicFile || !lrcFile) return ElMessage.warning('必填项缺失')
    const formData = new FormData()
    formData.append('musicFile', musicFile)
    formData.append('lrcFile', lrcFile)
    if (mvFile) formData.append('mvFile', mvFile)
    formData.append('title', title)
    formData.append('duration', duration)
    formData.append('alid', albumInfo.value.alid.toString())
    formData.append('aid', albumInfo.value.aid.toString())
    submitLoading.value = true
    try {
        const res = await axios.post('/api/song/add', formData, { headers: { token: userStore.token, 'Content-Type': 'multipart/form-data' } })
        if (res.data.code === 1) { ElMessage.success('添加成功'); showAddSongDialog.value = false; fetchAlbumSongs(albumInfo.value.alid) }
    } catch (error) { ElMessage.error('保存失败') } finally { submitLoading.value = false }
}

const handleDeleteSong = (row: Song) => {
    ElMessageBox.confirm(`确定删除《${row.title}》吗？`, '警告', { type: 'warning' }).then(async () => {
        const res = await axios.delete(`/api/song/delete/${row.sid}`, { params: { aid: albumInfo.value.aid, alid: albumInfo.value.alid }, headers: { token: userStore.token } })
        if (res.data.code === 1) { ElMessage.success('删除成功'); fetchAlbumSongs(albumInfo.value.alid) }
    }).catch(() => { })
}

const handleAddToPlaylist = async (song: Song, pid: number) => {
    try {
        const res = await axios.post('/api/playlist/addSong', null, {
            params: { pid, sid: song.sid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) ElMessage.success('已添加到歌单')
        else ElMessage.warning(res.data.msg || '添加失败')
    } catch (error) { ElMessage.error('网络异常') }
}

const openMV = (sid: number) => {
    window.open(router.resolve({ path: '/video-play', query: { sid } }).href, '_blank')
}

const openAddSongDialog = () => { songForm.value = { title: '', duration: '', musicFile: null, lrcFile: null, mvFile: null }; showAddSongDialog.value = true; }
const goToArtist = (aid: number) => aid && router.push(`/artist/${aid}`)

watch(() => route.params.id, (newId) => loadPageData(newId))
onMounted(() => loadPageData(route.params.id))
</script>

<style scoped>
.album-container {
    padding: 20px;
    max-width: 1100px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
}

/* 头部卡片样式：参考 ArtistView */
.album-info-card {
    border-radius: 8px;
}

.album-header {
    display: flex;
    gap: 40px;
    align-items: flex-start;
}

.cover-wrapper {
    position: relative;
    width: 180px;
    height: 180px;
    flex-shrink: 0;
}

.album-cover-main {
    width: 180px;
    height: 180px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.cover-uploader {
    cursor: pointer;
    border-radius: 8px;
    overflow: hidden;
}

.cover-mask {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    color: #fff;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    opacity: 0;
    transition: opacity 0.3s;
}

.cover-uploader:hover .cover-mask {
    opacity: 1;
}

.header-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.name-row {
    display: flex;
    align-items: center;
    gap: 15px;
}

.album-title {
    margin: 0;
    font-size: 28px;
    font-weight: bold;
}

.type-tag {
    font-weight: normal;
}

.sub-btn {
    margin-left: auto;
    /* 靠右对齐 */
}

.meta-data {
    display: flex;
    gap: 30px;
    font-size: 14px;
    color: #606266;
}

.label {
    color: #909399;
}

.clickable {
    color: #409eff;
    cursor: pointer;
}

.clickable:hover {
    text-decoration: underline;
}

.album-intro {
    color: #666;
    line-height: 1.6;
    margin: 5px 0;
    font-size: 14px;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
}

.header-actions {
    margin-top: 10px;
    display: flex;
    gap: 15px;
}

/* 列表卡片样式 */
.song-list-card {
    border-radius: 8px;
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.card-header .title {
    font-size: 18px;
    font-weight: bold;
}

.card-header .count {
    font-size: 13px;
    color: #909399;
}

.song-title-cell {
    display: flex;
    align-items: center;
}

.mv-icon {
    margin-left: 8px;
    color: #f56c6c;
    cursor: pointer;
    font-size: 18px;
}

.clickable-text:hover {
    color: #409eff;
    cursor: pointer;
}

.op-icons {
    display: flex;
    justify-content: center;
    gap: 12px;
}

.action-icon {
    font-size: 18px;
    cursor: pointer;
    color: #909399;
    transition: color 0.3s;
}

.action-icon:hover {
    color: #409eff;
}

.delete-icon:hover {
    color: #f56c6c;
}

.image-slot {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    background: #f5f7fa;
    color: #909399;
}
</style>