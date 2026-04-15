<template>
    <div class="admin-container">
        <div class="admin-header">
            <div class="header-content">
                <h1 class="page-title">歌手管理</h1>
                <p class="page-desc">平台歌手库数据维护与信息管理</p>
            </div>
            <el-button type="primary" class="btn-add-artist" @click="openAddDialog">
                <el-icon>
                    <Plus />
                </el-icon>
                <span>新增歌手</span>
            </el-button>
        </div>

        <div class="table-card">
            <el-table :data="artistList" v-loading="loading" stripe class="admin-table"
                :header-cell-style="{ background: '#f5f7fa', color: '#606266', fontWeight: 'bold' }">
                <el-table-column type="index" width="60" label="#" align="center" />

                <el-table-column label="头像" width="100" align="center">
                    <template #default="scope">
                        <el-tooltip content="点击修改头像" placement="top">
                            <el-upload class="avatar-uploader" action="" :show-file-list="false"
                                :http-request="(options) => handleAvatarUpload(options, scope.row.aid)">
                                <el-avatar :size="45" :src="scope.row.avatar || '/default-artist.png'"
                                    class="clickable-avatar" />
                            </el-upload>
                        </el-tooltip>
                    </template>
                </el-table-column>

                <el-table-column prop="aid" label="ID" width="80" align="center" />

                <el-table-column prop="name" label="歌手名称" min-width="150">
                    <template #default="scope">
                        <span class="artist-name-link" @click="router.push(`/artist/${scope.row.aid}`)">
                            {{ scope.row.name }}
                        </span>
                    </template>
                </el-table-column>

                <el-table-column prop="area" label="地区" width="120" align="center">
                    <template #default="scope">
                        <el-tag effect="plain" type="info" class="area-tag">{{ scope.row.area || '未知' }}</el-tag>
                    </template>
                </el-table-column>

                <el-table-column prop="intro" label="简介" min-width="300" show-overflow-tooltip>
                    <template #default="scope">
                        <span class="intro-text">{{ scope.row.intro || '暂无简介' }}</span>
                    </template>
                </el-table-column>

                <el-table-column label="操作" width="160" align="center" fixed="right">
                    <template #default="scope">
                        <div class="action-buttons">
                            <el-button link type="primary" @click="openEditDialog(scope.row)">
                                <el-icon>
                                    <Edit />
                                </el-icon>编辑
                            </el-button>
                            <el-divider direction="vertical" />
                            <el-button link type="danger" @click="handleDelete(scope.row.aid, scope.row.name)">
                                <el-icon>
                                    <Delete />
                                </el-icon>删除
                            </el-button>
                        </div>
                    </template>
                </el-table-column>
            </el-table>
        </div>

        <el-dialog v-model="showAddDialog" title="新增歌手信息" width="480px" destroy-on-close class="custom-dialog">
            <el-form :model="artistForm" label-width="80px" class="dialog-form">
                <el-form-item label="歌手姓名" required>
                    <el-input v-model="artistForm.name" placeholder="请输入歌手姓名" maxlength="50" />
                </el-form-item>

                <el-form-item label="歌手头像" required>
                    <el-upload class="upload-demo" action="#" :auto-upload="false" :limit="1" accept="image/*"
                        @change="handleFileChange">
                        <template #trigger>
                            <el-button size="small">选择图片</el-button>
                        </template>
                    </el-upload>
                </el-form-item>

                <el-form-item label="所属地区">
                    <el-select v-model="artistForm.area" placeholder="请选择地区" style="width: 100%">
                        <el-option label="华语" value="华语" />
                        <el-option label="欧美" value="欧美" />
                        <el-option label="日本" value="日本" />
                        <el-option label="韩国" value="韩国" />
                        <el-option label="其他" value="其他" />
                    </el-select>
                </el-form-item>

                <el-form-item label="歌手简介">
                    <el-input v-model="artistForm.intro" type="textarea" :rows="4" placeholder="请输入简介..." />
                </el-form-item>
            </el-form>
            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="showAddDialog = false">取消</el-button>
                    <el-button type="primary" class="btn-submit" :loading="submitLoading"
                        @click="submitAddArtist">确认添加</el-button>
                </div>
            </template>
        </el-dialog>

        <el-dialog v-model="showEditDialog" title="编辑歌手信息" width="480px" class="custom-dialog">
            <el-form :model="artistForm" label-width="80px">
                <el-form-item label="歌手姓名" required>
                    <el-input v-model="artistForm.name" />
                </el-form-item>
                <el-form-item label="更新头像">
                    <el-upload action="#" :auto-upload="false" :limit="1" @change="handleFileChange">
                        <el-button size="small">更换图片</el-button>
                    </el-upload>
                </el-form-item>
                <el-form-item label="所属地区">
                    <el-select v-model="artistForm.area" style="width: 100%">
                        <el-option label="华语" value="华语" />
                        <el-option label="欧美" value="欧美" />
                        <el-option label="日本" value="日本" />
                        <el-option label="韩国" value="韩国" />
                    </el-select>
                </el-form-item>
                <el-form-item label="简介">
                    <el-input v-model="artistForm.intro" type="textarea" :rows="4" />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="showEditDialog = false">取消</el-button>
                <el-button type="primary" class="btn-submit" :loading="submitLoading"
                    @click="submitEditArtist">提交修改</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useUserStore } from '../store/user'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete, Edit } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const userStore = useUserStore()
const artistList = ref([])
const loading = ref(false)
const submitLoading = ref(false)

const showAddDialog = ref(false)
const showEditDialog = ref(false)
const selectedFile = ref<File | null>(null)
const artistForm = ref({ name: '', intro: '', area: '', avatar: '', aid: 0 })

const handleFileChange = (file: any) => {
    selectedFile.value = file.raw
}

const getAllArtists = async () => {
    loading.value = true
    try {
        const res = await axios.get('/api/artist/all', {
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) artistList.value = res.data.data
    } catch (error) {
        ElMessage.error('获取列表失败')
    } finally {
        loading.value = false
    }
}

const handleAvatarUpload = async (options: any, aid: number) => {
    const { file } = options
    const formData = new FormData()
    formData.append('file', file)
    formData.append('aid', aid.toString())

    try {
        const res = await axios.post('/api/upload/artist/avatar', formData, {
            headers: { 'token': userStore.token, 'Content-Type': 'multipart/form-data' }
        })
        if (res.data.code === 1) {
            ElMessage.success('头像更新成功')
            getAllArtists()
        }
    } catch (error) {
        ElMessage.error('头像上传失败')
    }
}

const openAddDialog = () => {
    artistForm.value = { name: '', intro: '', area: '', avatar: '', aid: 0 }
    selectedFile.value = null
    showAddDialog.value = true
}

const openEditDialog = (artist: any) => {
    artistForm.value = { ...artist }
    selectedFile.value = null
    showEditDialog.value = true
}

const submitAddArtist = async () => {
    if (!artistForm.value.name.trim()) return ElMessage.warning('姓名不能为空')
    if (!selectedFile.value) return ElMessage.warning('请选择头像')

    const formData = new FormData()
    formData.append('file', selectedFile.value)
    formData.append('name', artistForm.value.name)
    formData.append('area', artistForm.value.area)
    formData.append('intro', artistForm.value.intro)

    submitLoading.value = true
    try {
        const res = await axios.post('/api/artist/add', formData, {
            headers: { token: userStore.token, 'Content-Type': 'multipart/form-data' }
        })
        if (res.data.code === 1) {
            ElMessage.success('添加成功')
            showAddDialog.value = false
            getAllArtists()
        }
    } finally {
        submitLoading.value = false
    }
}

const submitEditArtist = async () => {
    const formData = new FormData()
    if (selectedFile.value) formData.append('file', selectedFile.value)
    formData.append('aid', artistForm.value.aid.toString())
    formData.append('name', artistForm.value.name)
    formData.append('area', artistForm.value.area)
    formData.append('intro', artistForm.value.intro)

    submitLoading.value = true
    try {
        const res = await axios.put(`/api/artist/update/${artistForm.value.aid}`, formData, {
            headers: { token: userStore.token, 'Content-Type': 'multipart/form-data' }
        })
        if (res.data.code === 1) {
            ElMessage.success('修改成功')
            showEditDialog.value = false
            getAllArtists()
        }
    } finally {
        submitLoading.value = false
    }
}

const handleDelete = (aid: number, name: string) => {
    ElMessageBox.confirm(`确定要删除歌手 "${name}" 吗？`, '警告', {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning',
    }).then(async () => {
        const res = await axios.delete(`/api/artist/delete/${aid}`, {
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) {
            ElMessage.success('删除成功')
            getAllArtists()
        }
    }).catch(() => { })
}

onMounted(getAllArtists)
</script>

<style scoped>
/* 全局样式变量 */
.admin-container {
    --primary-color: #ec4141;
    /* 网易云红 */
    --primary-hover: #d73535;
    --bg-color: #f9f9f9;
    --text-main: #333333;
    --text-sub: #666666;
    --border-color: #ebeef5;

    background-color: var(--bg-color);
    min-height: calc(100vh - 70px);
    padding: 30px 40px;
    color: var(--text-main);
}

/* 头部布局 */
.admin-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 25px;
}

.page-title {
    font-size: 24px;
    font-weight: 600;
    margin: 0 0 8px 0;
}

.page-desc {
    font-size: 14px;
    color: var(--text-sub);
    margin: 0;
}

.btn-add-artist {
    background-color: var(--primary-color);
    border-color: var(--primary-color);
    padding: 10px 20px;
}

.btn-add-artist:hover {
    background-color: var(--primary-hover);
    border-color: var(--primary-hover);
}

/* 表格卡片样式 */
.table-card {
    background: #ffffff;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.admin-table {
    font-size: 14px;
}

.artist-name-link {
    color: #409eff;
    cursor: pointer;
    transition: color 0.2s;
}

.artist-name-link:hover {
    color: var(--primary-color);
    text-decoration: underline;
}

.clickable-avatar {
    border: 1px solid var(--border-color);
    cursor: pointer;
    transition: transform 0.2s;
}

.clickable-avatar:hover {
    transform: scale(1.1);
}

.intro-text {
    color: var(--text-sub);
}

/* 操作列 */
.action-buttons {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
}

/* 弹窗样式定制 */
:deep(.el-dialog) {
    border-radius: 12px;
}

:deep(.el-dialog__header) {
    padding-bottom: 15px;
    border-bottom: 1px solid var(--border-color);
    margin-right: 0;
}

:deep(.el-dialog__title) {
    font-weight: bold;
    font-size: 18px;
}

.btn-submit {
    background-color: var(--primary-color);
    border-color: var(--primary-color);
}

.btn-submit:hover {
    background-color: var(--primary-hover);
    border-color: var(--primary-hover);
}

/* 响应式 */
@media (max-width: 768px) {
    .admin-container {
        padding: 20px 15px;
    }

    .admin-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 15px;
    }

    .btn-add-artist {
        width: 100%;
    }
}
</style>