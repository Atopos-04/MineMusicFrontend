<template>
    <div class="video-play-container" v-loading="loading">
        <div class="video-header">
            <el-page-header @back="goBack">
                <template #content>
                    <span class="header-title">{{ videoData?.songTitle || '正在播放 MV' }}</span>
                </template>
            </el-page-header>
        </div>

        <div class="main-layout">
            <div class="video-section">
                <div class="video-wrapper">
                    <video v-if="videoData?.mvUrl" :src="videoData.mvUrl" controls autoplay class="main-video"></video>
                    <el-empty v-else-if="!loading" description="暂无 MV 资源" />
                </div>

                <div class="info-card" v-if="videoData">
                    <div class="info-top">
                        <div class="title-row">
                            <h1 class="song-name">{{ videoData.songTitle }}</h1>
                            <el-tag type="danger" effect="plain" size="small" class="mv-tag">MV</el-tag>
                        </div>
                        <div class="stats">
                            <span class="stat-item">
                                <el-icon>
                                    <VideoPlay />
                                </el-icon> {{ videoData.playCount }} 次播放
                            </span>
                            <span class="stat-item">
                                <el-icon>
                                    <Clock />
                                </el-icon> {{ videoData.duration }}
                            </span>
                        </div>
                    </div>

                    <div class="artist-info">
                        <div class="artist-left">
                            <el-avatar :size="54" :src="videoData.artistAvatar" class="artist-avatar" />
                            <div class="name-box">
                                <span class="artist-name">{{ videoData.artistName }}</span>
                                <span class="album-name">所属专辑：{{ videoData.albumTitle }}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="comment-section">
                    <h3 class="section-title">评论 ({{ commentList.length }})</h3>

                    <div class="comment-input-box">
                        <el-input v-model="newComment" type="textarea" :rows="3" placeholder="发一条友善的评论吧..."
                            maxlength="200" show-word-limit />
                        <div class="input-footer">
                            <el-button type="danger" round @click="submitComment" :loading="submitting">发表评论</el-button>
                        </div>
                    </div>

                    <div class="comment-list" v-loading="commentsLoading">
                        <div v-for="item in commentList" :key="item.cid" class="comment-item">
                            <el-avatar :size="40" :src="item.avatar" />
                            <div class="comment-content-box">
                                <div class="comment-user-info">
                                    <span class="comment-nickname">{{ item.nickname }}</span>
                                    <span class="comment-time">{{ formatTime(item.createTime) }}</span>
                                </div>
                                <p class="comment-text">{{ item.content }}</p>
                            </div>
                        </div>
                        <el-empty v-if="commentList.length === 0 && !commentsLoading" description="暂无评论，快来抢沙发" />
                    </div>
                </div>
            </div>

            <div class="side-section" v-loading="recommendLoading">
                <h3 class="side-title">相关推荐</h3>
                <div class="recommend-list">
                    <div v-for="item in recommendList" :key="item.sid" class="recommend-item"
                        @click="playRecommend(item.sid)">
                        <div class="recommend-cover-box">
                            <el-image :src="item.cover" fit="cover" class="recommend-cover">
                                <template #error>
                                    <div class="image-slot">MV</div>
                                </template>
                            </el-image>
                            <div class="play-mask">
                                <el-icon>
                                    <VideoPlay />
                                </el-icon>
                            </div>
                        </div>
                        <div class="recommend-info">
                            <div class="recommend-title" :title="item.title">{{ item.title }}</div>
                            <div class="recommend-singer">{{ item.singerName }}</div>
                        </div>
                    </div>
                    <el-empty v-if="recommendList.length === 0 && !recommendLoading" description="暂无相关推荐" />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import { ElMessage } from 'element-plus'
import { VideoPlay, Clock } from '@element-plus/icons-vue'
import axios from 'axios'

interface VideoData {
    albumTitle: string;
    artistAvatar: string;
    artistName: string;
    duration: string;
    mvUrl: string;
    playCount: number;
    songCover: string;
    songTitle: string;
}

interface CommentVO {
    cid: number;
    uid: number;
    nickname: string;
    avatar: string;
    content: string;
    createTime: string;
    parentCid: number | null;
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const videoData = ref<VideoData | null>(null)

// 评论相关状态
const commentList = ref<CommentVO[]>([])
const commentsLoading = ref(false)
const newComment = ref('')
const submitting = ref(false)

// 推荐列表状态
const recommendList = ref<any[]>([])
const recommendLoading = ref(false)

const fetchMVDetail = async () => {
    const sid = route.query.sid
    if (!sid) return
    loading.value = true
    try {
        const res = await axios.get(`/api/song/detail`, {
            params: { sid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) {
            videoData.value = res.data.data
            fetchComments()
        } else {
            ElMessage.error(res.data.msg || '获取视频失败')
        }
    } catch (error) {
        ElMessage.error('视频加载异常')
    } finally {
        loading.value = false
    }
}

const fetchComments = async () => {
    const sid = route.query.sid
    commentsLoading.value = true
    try {
        const res = await axios.get(`/api/comment/list`, {
            params: { sid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) {
            commentList.value = res.data.data
        }
    } catch (error) {
        console.error('加载评论失败', error)
    } finally {
        commentsLoading.value = false
    }
}

const fetchRecommendations = async () => {
    const sid = route.query.sid
    if (!sid) return
    recommendLoading.value = true
    try {
        const res = await axios.get(`/api/song/mv/recommend`, {
            params: { sid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) {
            recommendList.value = res.data.data
        }
    } catch (error) {
        console.error('加载推荐失败', error)
    } finally {
        recommendLoading.value = false
    }
}

const submitComment = async () => {
    if (!newComment.value.trim()) {
        return ElMessage.warning('评论内容不能为空')
    }
    const sid = route.query.sid
    submitting.value = true
    try {
        const res = await axios.post(`/api/comment/add`, {
            sid: Number(sid),
            content: newComment.value,
            parentCid: null
        }, {
            headers: { token: userStore.token }
        })

        if (res.data.code === 1) {
            ElMessage.success('发表成功')
            newComment.value = ''
            fetchComments()
        } else {
            ElMessage.error(res.data.msg || '发表失败')
        }
    } catch (error) {
        ElMessage.error('网络异常，发表失败')
    } finally {
        submitting.value = false
    }
}

const playRecommend = (sid: number) => {
    router.push({ path: '/video-play', query: { sid } }).then(() => {
        fetchMVDetail()
        fetchRecommendations()
    })
}

const formatTime = (timeStr: string) => {
    if (!timeStr) return ''
    return timeStr.replace('T', ' ').substring(0, 16)
}

const goBack = () => {
    if (window.history.length > 1) {
        router.back()
    } else {
        window.close()
    }
}

onMounted(() => {
    fetchMVDetail()
    fetchRecommendations()
})
</script>

<style scoped>
.video-play-container {
    width: 100vw;
    height: 100vh;
    background-color: #f5f5f7;
    color: #333;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.video-header {
    padding: 12px 40px;
    background: #fff;
    border-bottom: 1px solid #ebeef5;
    flex-shrink: 0;
}

.header-title {
    color: #333;
    font-size: 18px;
    font-weight: 600;
}

:deep(.el-page-header__content) {
    color: #333 !important;
}

:deep(.el-page-header__title) {
    color: #666 !important;
}

.main-layout {
    flex: 1;
    display: flex;
    padding: 20px 80px;
    gap: 40px;
    overflow-y: auto;
}

.video-section {
    flex: 3;
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.video-wrapper {
    background-color: #000;
    border-radius: 12px;
    overflow: hidden;
    width: 100%;
    aspect-ratio: 16 / 9;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
    display: flex;
    justify-content: center;
    align-items: center;
    flex-shrink: 0;
}

.main-video {
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.info-card {
    margin-top: 20px;
    background: #fff;
    padding: 25px 30px;
    border-radius: 16px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    flex-shrink: 0;
}

.title-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
}

.song-name {
    font-size: 24px;
    color: #1a1a1a;
    margin: 0;
    font-weight: bold;
}

.stats {
    font-size: 14px;
    color: #909399;
    display: flex;
    gap: 20px;
}

.stat-item {
    display: flex;
    align-items: center;
    gap: 5px;
}

.artist-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 20px;
    padding-top: 20px;
    border-top: 1px solid #f0f0f2;
}

.artist-left {
    display: flex;
    align-items: center;
    gap: 15px;
}

.artist-avatar {
    border: 2px solid #fff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.name-box {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.artist-name {
    font-size: 17px;
    font-weight: 600;
    color: #333;
}

.album-name {
    font-size: 13px;
    color: #666;
}

.comment-section {
    margin-top: 25px;
    background: #fff;
    padding: 30px;
    border-radius: 16px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    margin-bottom: 30px;
}

.section-title {
    font-size: 18px;
    font-weight: bold;
    margin-bottom: 20px;
    color: #1a1a1a;
}

.comment-input-box {
    margin-bottom: 30px;
}

.input-footer {
    display: flex;
    justify-content: flex-end;
    margin-top: 10px;
}

.comment-item {
    display: flex;
    gap: 15px;
    padding: 20px 0;
    border-bottom: 1px solid #f0f0f2;
}

.comment-item:last-child {
    border-bottom: none;
}

.comment-content-box {
    flex: 1;
}

.comment-user-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

.comment-nickname {
    font-weight: 600;
    font-size: 15px;
    color: #333;
}

.comment-time {
    font-size: 12px;
    color: #999;
}

.comment-text {
    font-size: 14px;
    line-height: 1.6;
    color: #444;
    margin: 0;
}

.side-section {
    width: 280px;
    flex-shrink: 0;
}

.side-title {
    margin: 0 0 15px 0;
    font-size: 18px;
    font-weight: bold;
    color: #333;
}

.recommend-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.recommend-item {
    display: flex;
    gap: 10px;
    padding: 6px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s ease;
}

.recommend-item:hover {
    background-color: #fff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.recommend-cover-box {
    position: relative;
    width: 64px;
    height: 64px;
    border-radius: 6px;
    overflow: hidden;
    flex-shrink: 0;
}

.recommend-cover {
    width: 100%;
    height: 100%;
}

.play-mask {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.3s;
    color: #fff;
    font-size: 20px;
}

.recommend-item:hover .play-mask {
    opacity: 1;
}

.recommend-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    overflow: hidden;
}

.recommend-title {
    font-size: 13px;
    font-weight: 500;
    color: #333;
    margin-bottom: 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.recommend-singer {
    font-size: 12px;
    color: #999;
}

.image-slot {
    background: #e4e7ed;
    color: #909399;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
}

@media (max-width: 1400px) {
    .main-layout {
        padding: 20px 40px;
    }
}

@media (max-width: 1100px) {
    .main-layout {
        flex-direction: column;
        padding: 15px;
        overflow-y: auto;
    }

    .video-wrapper {
        aspect-ratio: 16 / 9;
    }

    .side-section {
        width: 100%;
    }
}
</style>