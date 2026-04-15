<template>
    <div class="artist-detail-container">
        <el-card class="artist-info-card" v-if="artistInfo">
            <div class="artist-header">
                <el-avatar :size="120" :src="artistInfo.avatar || '/default-artist.png'" />
                <div class="artist-text">
                    <div class="name-row">
                        <h2 class="artist-name">{{ artistInfo.name }}</h2>
                        <el-tag size="small" effect="plain" class="area-tag">{{ artistInfo.area }}</el-tag>

                        <el-button :type="isSubscribed ? 'info' : 'danger'" :icon="isSubscribed ? 'Check' : 'Star'"
                            round size="default" class="sub-btn" @click="toggleSubscription">
                            {{ isSubscribed ? '已收藏' : '收藏歌手' }}
                        </el-button>
                    </div>
                    <p class="artist-intro">{{ artistInfo.intro || '暂无歌手简介' }}</p>
                </div>
            </div>
        </el-card>

        <el-card class="album-manager-card">
            <template #header>
                <div class="card-header">
                    <span class="title">专辑列表</span>
                    <el-button v-if="userStore.userInfo.role === 1" type="primary" icon="Plus"
                        @click="openAlbumDialog()">
                        新增专辑
                    </el-button>
                </div>
            </template>

            <el-table :data="albums" border stripe style="width: 100%" v-loading="loading">
                <!-- <el-table-column prop="alid" label="ID" width="80" align="center" /> -->

                <el-table-column label="封面" width="100" align="center">
                    <template #default="scope">
                        <el-image :src="scope.row.cover" class="album-cover"
                            @click="router.push(`/album/${scope.row.alid}`)">
                            <template #error>
                                <div class="image-slot">无封面</div>
                            </template>
                        </el-image>
                    </template>
                </el-table-column>

                <el-table-column prop="title" label="专辑名称">
                    <template #default="scope">
                        <el-link type="primary" @click="router.push(`/album/${scope.row.alid}`)">
                            {{ scope.row.title }}
                        </el-link>
                    </template>
                </el-table-column>

                <el-table-column prop="pubDate" label="发行日期" width="150" align="center" />
                <el-table-column prop="intro" label="专辑介绍" show-overflow-tooltip />

                <el-table-column v-if="userStore.userInfo.role === 1" label="操作" width="150" align="center">
                    <template #default="scope">
                        <el-button size="small" type="danger" plain
                            @click="handleDeleteAlbum(scope.row.alid, scope.row.title)">
                            删除
                        </el-button>
                    </template>
                </el-table-column>
            </el-table>
        </el-card>

        <el-dialog v-model="albumDialogVisible" title="添加新专辑" width="500px" destroy-on-close>
            <el-form :model="albumForm" label-width="90px">
                <el-form-item label="专辑标题">
                    <el-input v-model="albumForm.title" placeholder="如：黑色柳丁" />
                </el-form-item>

                <el-form-item label="专辑封面">
                    <el-upload class="album-uploader" action="#" :auto-upload="false" :show-file-list="true" :limit="1"
                        :on-change="handleFileChange" :on-remove="() => selectedFile = null">
                        <el-button type="info" plain size="small">选择图片文件</el-button>
                        <template #tip>
                            <div class="el-upload__tip">支持 jpg/png 文件，且不超过 2MB</div>
                        </template>
                    </el-upload>
                </el-form-item>

                <el-form-item label="发行日期">
                    <el-date-picker v-model="albumForm.pubDate" type="date" style="width: 100%"
                        value-format="YYYY-MM-DD" placeholder="选择日期" />
                </el-form-item>
                <el-form-item label="专辑简介">
                    <el-input v-model="albumForm.intro" type="textarea" :rows="3" placeholder="介绍一下这张专辑..." />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="albumDialogVisible = false">取消</el-button>
                <el-button type="primary" :loading="submitLoading" @click="submitAddAlbum">确认添加</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Star, Check } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const currentAid = Number(route.params.id)

// 数据状态
const artistInfo = ref<any>(null)
const albums = ref([])
const loading = ref(false)
const submitLoading = ref(false)
const isSubscribed = ref(false)

// 弹窗与文件状态
const albumDialogVisible = ref(false)
const selectedFile = ref<File | null>(null) // 用于存储选中的文件对象
const albumForm = ref({
    title: '',
    aid: currentAid,
    pubDate: '',
    intro: ''
})

// 处理文件选择
const handleFileChange = (file: any) => {
    selectedFile.value = file.raw
}

// 检查订阅
const checkSubscription = async () => {
    try {
        const res = await axios.get('/api/subscription/check', {
            params: { aid: currentAid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) isSubscribed.value = res.data.data
    } catch (err) { console.error(err) }
}

// 切换订阅
const toggleSubscription = async () => {
    try {
        if (isSubscribed.value) {
            const res = await axios.delete(`/api/subscription/unsubscribe?aid=${currentAid}`, {
                headers: { token: userStore.token }
            })
            if (res.data.code === 1) {
                isSubscribed.value = false
                ElMessage.success('已取消收藏')
            }
        } else {
            const res = await axios.post(`/api/subscription/subscribe?aid=${currentAid}`, null, {
                headers: { token: userStore.token }
            })
            if (res.data.code === 1) {
                isSubscribed.value = true
                ElMessage.success('收藏成功')
            }
        }
    } catch (err) { ElMessage.error('操作异常') }
}

const fetchArtistInfo = async () => {
    try {
        const res = await axios.get(`/api/artist/info/${currentAid}`, {
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) artistInfo.value = res.data.data
    } catch (err) { console.error(err) }
}

const fetchAlbums = async () => {
    loading.value = true
    try {
        const res = await axios.get('/api/album/list', {
            params: { aid: currentAid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) albums.value = res.data.data
    } finally { loading.value = false }
}

const openAlbumDialog = () => {
    albumForm.value = { title: '', aid: currentAid, pubDate: '', intro: '' }
    selectedFile.value = null
    albumDialogVisible.value = true
}

/**
 * 修改后的提交逻辑：使用 FormData 上传文件和表单
 */
const submitAddAlbum = async () => {
    if (!albumForm.value.title) return ElMessage.warning('标题不能为空')
    if (!selectedFile.value) return ElMessage.warning('请选择专辑封面图片')

    const formData = new FormData()
    formData.append('file', selectedFile.value) // 对应后端 MultipartFile file
    formData.append('title', albumForm.value.title)
    formData.append('aid', albumForm.value.aid.toString())
    formData.append('pubDate', albumForm.value.pubDate)
    formData.append('intro', albumForm.value.intro)

    submitLoading.value = true
    try {
        const res = await axios.post('/api/album/add', formData, {
            headers: {
                token: userStore.token,
                'Content-Type': 'multipart/form-data' // 关键！
            }
        })
        if (res.data.code === 1) {
            ElMessage.success('专辑添加成功')
            albumDialogVisible.value = false
            fetchAlbums()
        } else {
            ElMessage.error(res.data.msg || '添加失败')
        }
    } catch (err) {
        ElMessage.error('服务器响应错误')
    } finally {
        submitLoading.value = false
    }
}

const handleDeleteAlbum = (alid: number, title: string) => {
    ElMessageBox.confirm(`确定删除专辑《${title}》吗？`, '警告', {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消'
    }).then(async () => {
        try {
            const res = await axios.delete(`/api/album/delete/${alid}`, {
                params: { aid: currentAid },
                headers: { token: userStore.token }
            })
            if (res.data.code === 1) {
                ElMessage.success('专辑已删除')
                fetchAlbums()
            }
        } catch (err) { ElMessage.error('删除请求失败') }
    }).catch(() => { })
}

onMounted(() => {
    fetchArtistInfo()
    fetchAlbums()
    checkSubscription()
})
</script>

<style scoped>
.artist-detail-container {
    padding: 20px;
    max-width: 1100px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.artist-header {
    display: flex;
    gap: 40px;
    align-items: center;
}

.name-row {
    display: flex;
    align-items: center;
    gap: 15px;
    margin-bottom: 10px;
}

.artist-name {
    margin: 0;
    font-size: 30px;
}

.sub-btn {
    margin-left: 10px;
}

.artist-intro {
    color: #666;
    line-height: 1.6;
    margin: 0;
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.album-cover {
    width: 60px;
    height: 60px;
    border-radius: 4px;
    cursor: pointer;
    object-fit: cover;
}

.image-slot {
    background: #f5f7fa;
    color: #909399;
    font-size: 12px;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.album-uploader {
    border: 1px dashed #dcdfe6;
    border-radius: 6px;
    padding: 10px;
    text-align: center;
}

/* 修改后的歌手头部布局 */
.artist-header {
    display: flex;
    gap: 40px;
    align-items: center;
}

/* 强制头像保持比例，不被 flex 容器拉伸或压缩 */
.artist-header :deep(.el-avatar) {
    flex-shrink: 0;
    /* 防止被压缩成椭圆 */
    min-width: 120px;
    /* 确保最小宽度与 size 一致 */
    min-height: 120px;
    object-fit: cover;
    /* 确保图片内容填充且不变形 */
}

/* 确保内部图片也是圆形的 */
.artist-header :deep(.el-avatar img) {
    width: 100%;
    height: 100%;
    object-fit: cover;
}
</style>