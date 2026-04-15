<template>
    <div class="profile-page-container">
        <div class="profile-header">
            <div class="user-info-wrapper">
                <div class="avatar-area">
                    <el-upload class="avatar-uploader" action="" :http-request="customUpload" :show-file-list="false">
                        <el-avatar :size="160" :src="userStore.userInfo.avatar || '/default-avatar.png'"
                            class="user-avatar" />
                        <div class="avatar-mask">
                            <el-icon>
                                <Camera />
                            </el-icon>
                            <span>更换头像</span>
                        </div>
                    </el-upload>
                </div>

                <div class="info-details">
                    <div class="nickname-row">
                        <h1 v-if="!editingNickname" class="nickname">{{ userStore.userInfo.nickname }}</h1>
                        <div v-else class="nickname-edit-box">
                            <el-input v-model="newNickname" size="large" maxlength="20" class="edit-input" />
                            <el-button type="primary" @click="updateNickname">保存</el-button>
                            <el-button @click="editingNickname = false">取消</el-button>
                        </div>
                        <el-icon v-if="!editingNickname" class="edit-icon" @click="editingNickname = true">
                            <Edit />
                        </el-icon>
                    </div>

                    <div class="user-tags">
                        <el-tag size="small" effect="plain" round>UID: {{ userStore.userInfo.uid }}</el-tag>
                        <el-tag size="small" :type="userStore.userInfo.role === 1 ? 'danger' : 'success'" effect="plain"
                            round>
                            {{ userStore.userInfo.role === 1 ? '管理员' : '普通用户' }}
                        </el-tag>
                    </div>

                    <div class="action-row">
                        <el-button type="info" plain round @click="openPwdDialog">
                            <el-icon>
                                <Lock />
                            </el-icon>&nbsp;安全设置与密码修改
                        </el-button>
                    </div>
                </div>
            </div>
        </div>

        <section class="result-section">
            <div class="section-header">
                <span class="title">关注的歌手</span>
                <span class="count">{{ subscribedArtists.length }} 位</span>
            </div>

            <div v-if="subscribedArtists.length > 0" class="artist-grid">
                <div v-for="artist in subscribedArtists" :key="artist.aid" class="artist-card-item"
                    @click="goToArtist(artist.aid)">
                    <el-avatar :size="120" :src="artist.avatar || '/default-artist.png'" class="hover-shadow" />
                    <span class="artist-name">{{ artist.name }}</span>
                </div>
            </div>
            <el-empty v-else description="还没有关注的歌手" :image-size="100" />
        </section>

        <section class="result-section">
            <div class="section-header">
                <span class="title">收藏的专辑</span>
                <span class="count">{{ subscribedAlbums.length }} 张</span>
            </div>

            <div v-if="subscribedAlbums.length > 0" class="album-grid">
                <div v-for="album in subscribedAlbums" :key="album.alid" class="album-card-item"
                    @click="router.push(`/album/${album.alid}`)">
                    <div class="album-cover-wrapper">
                        <el-image :src="album.cover || '/default-album.png'" class="album-cover" fit="cover" />
                        <div class="play-mask">
                            <el-icon>
                                <VideoPlay />
                            </el-icon>
                        </div>
                    </div>
                    <span class="album-title">{{ album.title }}</span>
                    <span class="album-singer">{{ album.singerName }}</span>
                </div>
            </div>
            <el-empty v-else description="还没有收藏的专辑" :image-size="100" />
        </section>

        <el-dialog v-model="showPwdDialog" title="修改登录密码" width="400px" append-to-body>
            <el-form :model="pwdForm" label-position="top">
                <el-form-item label="原密码">
                    <el-input v-model="pwdForm.oldPassword" type="password" placeholder="请输入当前密码" show-password />
                </el-form-item>
                <el-form-item label="新密码">
                    <el-input v-model="pwdForm.newPassword" type="password" placeholder="请输入新密码" show-password />
                </el-form-item>
                <el-form-item label="确认新密码">
                    <el-input v-model="pwdForm.confirmPassword" type="password" placeholder="请再次输入新密码" show-password />
                </el-form-item>
            </el-form>
            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="showPwdDialog = false">取消</el-button>
                    <el-button type="primary" @click="updatePassword">确认修改</el-button>
                </div>
            </template>
        </el-dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Camera, Lock, Edit, VideoPlay } from '@element-plus/icons-vue'
import axios from 'axios'

const userStore = useUserStore()
const router = useRouter()

const newNickname = ref(userStore.userInfo.nickname)
const editingNickname = ref(false)
const subscribedArtists = ref<any[]>([])
const subscribedAlbums = ref<any[]>([])
const showPwdDialog = ref(false)
const pwdForm = ref({ oldPassword: '', newPassword: '', confirmPassword: '' })

// 获取关注歌手列表
const fetchSubscribedArtists = async () => {
    try {
        const res = await axios.get('/api/subscription/list', { headers: { token: userStore.token } })
        if (res.data.code === 1) subscribedArtists.value = res.data.data
    } catch (error) {
        console.error('获取订阅歌手失败', error)
    }
}

// 获取收藏专辑列表
const fetchSubscribedAlbums = async () => {
    try {
        const res = await axios.get('/api/album-subscription/list', { headers: { token: userStore.token } })
        if (res.data.code === 1) subscribedAlbums.value = res.data.data
    } catch (error) {
        console.error('获取收藏专辑失败', error)
    }
}

// 更新头像
const customUpload = async (options: any) => {
    try {
        const formData = new FormData()
        formData.append('file', options.file)
        const res = await axios.post('/api/upload/avatar', formData, {
            params: { uid: userStore.userInfo.uid },
            headers: { token: userStore.token, 'Content-Type': 'multipart/form-data' }
        })
        if (res.data.code === 1) {
            userStore.userInfo.avatar = res.data.data
            ElMessage.success('头像更新成功')
        }
    } catch (error) {
        ElMessage.error('上传失败，请重试')
    }
}

// 修改昵称
const updateNickname = async () => {
    if (!newNickname.value.trim()) return ElMessage.warning('昵称不能为空')
    try {
        const res = await axios.put('/api/user/updateNickname', {
            uid: userStore.userInfo.uid,
            nickname: newNickname.value
        }, { headers: { token: userStore.token } })
        if (res.data.code === 1) {
            ElMessage.success('昵称已更新')
            userStore.userInfo.nickname = newNickname.value
            editingNickname.value = false
        }
    } catch (error) {
        ElMessage.error('修改失败')
    }
}

// 打开密码修改对话框
const openPwdDialog = () => {
    pwdForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
    showPwdDialog.value = true
}

// 修改密码
const updatePassword = async () => {
    if (!pwdForm.value.oldPassword || !pwdForm.value.newPassword || !pwdForm.value.confirmPassword) {
        return ElMessage.warning('请填写所有密码字段')
    }
    if (pwdForm.value.newPassword !== pwdForm.value.confirmPassword) {
        return ElMessage.warning('新密码和确认密码不一致')
    }
    if (pwdForm.value.newPassword.length < 6) {
        return ElMessage.warning('密码长度至少6位')
    }

    try {
        const res = await axios.put('/api/user/updatePassword', {
            uid: userStore.userInfo.uid,
            oldPassword: pwdForm.value.oldPassword,
            newPassword: pwdForm.value.newPassword
        }, { headers: { token: userStore.token } })
        if (res.data.code === 1) {
            ElMessageBox.alert('密码修改成功，请重新登录', '提示', {
                callback: () => {
                    userStore.clearUserData()
                    router.push('/login')
                }
            })
        } else {
            ElMessage.error(res.data.msg || '修改失败')
        }
    } catch (error) {
        ElMessage.error('请求异常')
    }
}

const goToArtist = (aid: number) => router.push(`/artist/${aid}`)

onMounted(() => {
    newNickname.value = userStore.userInfo.nickname
    fetchSubscribedArtists()
    fetchSubscribedAlbums()
})
</script>

<style scoped>
.profile-page-container {
    padding: 20px 40px;
    max-width: 1100px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 40px;
}

/* 头部样式：采用与背景融合的渐变效果 */
.profile-header {
    background: linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%);
    padding: 40px;
    border-radius: 16px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
}

.user-info-wrapper {
    display: flex;
    align-items: center;
    gap: 40px;
}

.avatar-area {
    position: relative;
    flex-shrink: 0;
}

.user-avatar {
    border: 4px solid #fff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.avatar-mask {
    position: absolute;
    top: 4px;
    left: 4px;
    width: 160px;
    height: 160px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    color: #fff;
    opacity: 0;
    transition: opacity 0.3s;
    cursor: pointer;
}

.avatar-area:hover .avatar-mask {
    opacity: 1;
}

.info-details {
    flex: 1;
}

.nickname-row {
    display: flex;
    align-items: center;
    gap: 15px;
    margin-bottom: 12px;
}

.nickname {
    font-size: 32px;
    font-weight: bold;
    margin: 0;
    color: #303133;
}

.nickname-edit-box {
    display: flex;
    gap: 10px;
    align-items: center;
}

.edit-input {
    width: 200px;
}

.edit-icon {
    font-size: 20px;
    color: #909399;
    cursor: pointer;
    transition: color 0.2s;
}

.edit-icon:hover {
    color: #409eff;
}

.user-tags {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
}

/* 分区头部样式：与 SearchPageView 红色装饰条统一 */
.result-section {
    margin-bottom: 20px;
}

.section-header {
    margin-bottom: 24px;
    display: flex;
    align-items: baseline;
    gap: 10px;
}

.section-header .title {
    font-size: 22px;
    font-weight: bold;
    position: relative;
    padding-left: 15px;
    color: #303133;
}

.section-header .title::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 20px;
    background: #f56c6c;
    border-radius: 2px;
}

.section-header .count {
    color: #909399;
    font-size: 14px;
}

/* 歌手列表网格样式 */
.artist-grid {
    display: flex;
    gap: 35px;
    flex-wrap: wrap;
}

.artist-card-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    transition: transform 0.3s;
}

.artist-card-item:hover {
    transform: translateY(-5px);
}

.hover-shadow {
    transition: box-shadow 0.3s;
}

.artist-card-item:hover .hover-shadow {
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
}

.artist-name {
    margin-top: 12px;
    font-weight: 500;
    font-size: 15px;
    color: #303133;
}

/* 专辑网格样式 */
.album-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 25px;
}

.album-card-item {
    cursor: pointer;
    transition: transform 0.3s;
}

.album-card-item:hover {
    transform: translateY(-5px);
}

.album-cover-wrapper {
    position: relative;
    aspect-ratio: 1;
    border-radius: 10px;
    overflow: hidden;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.album-cover {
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
    justify-content: center;
    align-items: center;
    opacity: 0;
    transition: opacity 0.3s;
}

.play-mask .el-icon {
    font-size: 40px;
    color: #fff;
}

.album-card-item:hover .play-mask {
    opacity: 1;
}

.album-title {
    display: block;
    margin-top: 10px;
    font-size: 14px;
    font-weight: bold;
    color: #303133;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.album-singer {
    display: block;
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
}

/* 响应式适配 */
@media (max-width: 768px) {
    .user-info-wrapper {
        flex-direction: column;
        text-align: center;
        gap: 20px;
    }

    .profile-header {
        padding: 30px 20px;
    }

    .profile-page-container {
        padding: 15px;
    }

    .nickname-row {
        justify-content: center;
    }

    .user-tags {
        justify-content: center;
    }
}
</style>