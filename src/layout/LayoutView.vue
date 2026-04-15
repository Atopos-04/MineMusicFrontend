<template>
    <div class="homePage">
        <el-container style="height: 100vh;">
            <!-- 顶部导航栏 -->
            <el-header class="app-header">
                <div class="header-left">
                    <el-image src="/MineMusicLogo.png" class="logo-image" />
                </div>

                <div class="header-center">
                    <div class="search-wrapper">
                        <el-icon class="search-icon-left">
                            <Search />
                        </el-icon>
                        <el-input v-model="keyWord" placeholder="搜索歌曲/歌手/专辑" clearable class="search-input"
                            @keyup.enter="handleSearch" />
                    </div>
                </div>

                <div class="header-right">
                    <el-dropdown trigger="click" class="user-dropdown">
                        <el-avatar class="user-avatar" size="40"
                            :src="userStore.userInfo.avatar || '/default-avatar.png'" />
                        <template #dropdown>
                            <el-dropdown-menu>
                                <el-dropdown-item @click="router.push('/profile')">个人中心</el-dropdown-item>
                                <el-dropdown-item v-if="userStore.userInfo.role === 1" @click="router.push('/admin')">
                                    管理员中心
                                </el-dropdown-item>
                                <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
                            </el-dropdown-menu>
                        </template>
                    </el-dropdown>
                </div>
            </el-header>

            <!-- 主容器 -->
            <el-container class="main-container">
                <!-- 侧边栏 -->
                <el-aside class="sidebar" width="250px">
                    <el-scrollbar class="sidebar-scrollbar">
                        <el-menu :default-active="route.path" router class="side-menu" router-base-index="/discover">

                            <!-- 推荐菜单项 -->
                            <el-menu-item index="/discover" class="menu-item">
                                <el-icon class="menu-icon">
                                    <Compass />
                                </el-icon>
                                <span class="menu-label">推荐</span>
                            </el-menu-item>

                            <!-- 歌单分组 -->
                            <div class="menu-divider">
                                <div class="menu-title">
                                    <span>我的歌单</span>
                                    <el-icon class="add-icon" @click="openAddDialog">
                                        <Plus />
                                    </el-icon>
                                </div>
                            </div>

                            <!-- 歌单列表 -->
                            <el-menu-item v-for="item in userStore.playlists" :key="item.pid"
                                :index="'/playlist/' + item.pid" class="playlist-item">
                                <el-icon class="menu-icon">
                                    <List />
                                </el-icon>
                                <span class="playlist-name">{{ item.name }}</span>
                                <el-icon class="delete-icon" @click.stop="handleDeletePlaylist(item)">
                                    <Close />
                                </el-icon>
                            </el-menu-item>
                        </el-menu>
                    </el-scrollbar>
                </el-aside>

                <!-- 主内容区 -->
                <el-main class="main-content">
                    <router-view />
                </el-main>
            </el-container>

            <!-- 底部播放器 -->
            <el-footer class="footer-player">
                <lbAudio v-if="playerStore.formattedMusicList.length > 0"
                    :key="playerStore.currentSong?.sid || 'player'" :musicList="playerStore.formattedMusicList"
                    :index="playerStore.currentIndex" :lyrics="true" :playOrder="playOrder" style="width: 100%;" />
                <div v-else class="empty-player">
                    <span>暂无正在播放的歌曲</span>
                </div>
            </el-footer>
        </el-container>

        <!-- 新建歌单弹窗 -->
        <el-dialog v-model="addDialogVisible" title="新建歌单" width="400px" class="add-playlist-dialog"
            @close="resetAddForm">
            <el-form :model="addForm" label-width="80px">
                <el-form-item label="歌单名称">
                    <el-input v-model="addForm.name" placeholder="输入歌单名称" class="form-input" />
                </el-form-item>
                <el-form-item label="描述">
                    <el-input v-model="addForm.description" type="textarea" placeholder="输入歌单描述（可选）"
                        class="form-input" />
                </el-form-item>
            </el-form>
            <template #footer>
                <span class="dialog-footer">
                    <el-button class="btn-cancel" @click="addDialogVisible = false">
                        取消
                    </el-button>
                    <el-button type="primary" class="btn-confirm" @click="handleAddPlaylist" :loading="btnLoading">
                        确定
                    </el-button>
                </span>
            </template>
        </el-dialog>
    </div>
</template>

<script setup lang="ts" name="HomePage">
import { ref, onMounted, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import { usePlayerStore } from '../store/player'
import { Search, Compass, List, Plus, Close } from '@element-plus/icons-vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import axios from 'axios'
import Cookies from 'js-cookie'
import lbAudio, { type playOrderType } from 'lb-audio-v3';
import 'lb-audio-v3/style'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const playerStore = usePlayerStore()

const keyWord = ref('')
const playOrder = ref<playOrderType>('along');

// 新增功能相关的状态
const addDialogVisible = ref(false)
const btnLoading = ref(false)
const addForm = reactive({
    name: '',
    description: '',
    type: 1
})

/**
 * 监听播放状态并写入 Cookie
 */
watch(
    () => ({
        list: playerStore.formattedMusicList,
        index: playerStore.currentIndex
    }),
    (newVal) => {
        if (newVal.list && newVal.list.length > 0) {
            Cookies.set('last_play_list', JSON.stringify(newVal.list), { expires: 7 });
            Cookies.set('last_play_index', newVal.index.toString(), { expires: 7 });
        }
    },
    { deep: true }
);

/**
 * 从 Cookie 恢复播放状态
 */
const restorePlayState = () => {
    const savedList = Cookies.get('last_play_list');
    const savedIndex = Cookies.get('last_play_index');

    if (savedList) {
        try {
            const list = JSON.parse(savedList);
            const index = savedIndex ? parseInt(savedIndex) : 0;

            playerStore.setPlayList(list);
            playerStore.setCurrentIndex(index);
        } catch (e) {
            console.error('恢复播放记录失败:', e);
        }
    }
}

/**
 * 获取歌单列表
 */
const getUserPlaylists = async () => {
    try {
        const res = await axios.get('/api/playlist/list', {
            params: { uid: userStore.userInfo.uid },
            headers: { token: userStore.token }
        })
        if (res.data.code === 1) {
            userStore.setPlaylists(res.data.data)
        }
    } catch (error) {
        console.error('获取歌单失败:', error)
    }
}

/**
 * 打开添加弹窗
 */
const openAddDialog = () => {
    addForm.name = ''
    addForm.description = ''
    addDialogVisible.value = true
}

/**
 * 重置表单
 */
const resetAddForm = () => {
    addForm.name = ''
    addForm.description = ''
}

/**
 * 提交添加歌单
 */
const handleAddPlaylist = async () => {
    if (!addForm.name.trim()) return ElMessage.warning('请输入歌单名称')
    btnLoading.value = true
    try {
        const res = await axios.post('/api/playlist/add', {
            uid: userStore.userInfo.uid,
            ...addForm
        }, {
            headers: { token: userStore.token }
        })

        if (res.data.code === 1) {
            ElMessage.success('创建成功')
            addDialogVisible.value = false
            getUserPlaylists()
        } else {
            ElMessage.error(res.data.msg || '创建失败')
        }
    } catch (error) {
        ElMessage.error('服务器错误')
    } finally {
        btnLoading.value = false
    }
}

/**
 * 删除歌单
 */
const handleDeletePlaylist = (item: any) => {
    ElMessageBox.confirm(`确定要删除歌单《${item.name}》吗？`, '警告', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error',
    }).then(async () => {
        try {
            const res = await axios.delete(`/api/playlist/delete/${item.pid}`, {
                params: { uid: userStore.userInfo.uid },
                headers: { token: userStore.token }
            })
            if (res.data.code === 1) {
                ElMessage.success('删除成功')
                if (route.path === `/playlist/${item.pid}`) {
                    router.push('/discover')
                }
                getUserPlaylists()
            }
        } catch (error) {
            ElMessage.error('删除请求失败')
        }
    }).catch(() => { })
}

const handleLogout = () => {
    ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        type: 'warning',
    }).then(() => {
        userStore.clearUserData()
        playerStore.clearPlayList()
        Cookies.remove('last_play_list');
        Cookies.remove('last_play_index');
        router.push('/login')
    }).catch(() => { })
}

/**
 * 搜索跳转逻辑
 */
const handleSearch = () => {
    const trimmedWord = keyWord.value.trim()
    if (!trimmedWord) {
        return ElMessage.warning('请输入搜索关键词')
    }
    router.push({
        name: 'Search',
        query: { keyword: trimmedWord }
    })
}

onMounted(() => {
    if (userStore.token) {
        getUserPlaylists()
        restorePlayState()
    }
})
</script>

<style scoped>
/* ===== 全局基础样式 ===== */
:root {
    --color-base-black: #121212;
    --color-surface: #181818;
    --color-surface-light: #1f1f1f;
    --color-text-base: #ffffff;
    --color-text-secondary: #b3b3b3;
    --color-text-tertiary: #cbcbcb;
    --color-brand-green: #1ed760;
    --color-brand-green-dark: #1db954;
    --color-border: #4d4d4d;
    --color-border-light: #7c7c7c;
    --color-error: #f3727f;
    --shadow-heavy: rgba(0, 0, 0, 0.5) 0px 8px 24px;
    --shadow-medium: rgba(0, 0, 0, 0.3) 0px 8px 8px;
    --shadow-inset: rgb(18, 18, 18) 0px 1px 0px, rgb(124, 124, 124) 0px 0px 0px 1px inset;
}

/* * {
    font-family: SpotifyMixUI, CircularSp-Arab, CircularSp-Hebr, CircularSp-Cyrl,
        CircularSp-Grek, CircularSp-Deva, Helvetica Neue, helvetica, arial,
        Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, MS Gothic, sans-serif;
} */

/* ===== 容器布局 ===== */
.homePage {
    background-color: var(--color-base-black);
    color: var(--color-text-base);
}

/* ===== 顶部导航栏 ===== */
.app-header {
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background-color: var(--color-base-black);
    border-bottom: 1px solid rgba(124, 124, 124, 0.2);
    padding: 0 32px;
    box-shadow: var(--shadow-medium);
    gap: 24px;
}

.header-left {
    flex-shrink: 0;
    width: 180px;
    display: flex;
    align-items: center;
}

.logo-image {
    max-width: 140px;
    height: 100%;
    object-fit: contain;
}

.header-center {
    flex: 1;
    max-width: 500px;
    margin: 0 auto;
}

.search-wrapper {
    position: relative;
    width: 100%;
    display: flex;
    align-items: center;
}

.search-icon-left {
    position: absolute;
    left: 16px;
    color: var(--color-text-secondary);
    font-size: 16px;
    pointer-events: none;
    z-index: 10;
}

.search-input {
    width: 100%;
}

.search-input :deep(.el-input__wrapper) {
    background-color: var(--color-surface-light);
    border-radius: 500px;
    padding: 8px 16px 8px 48px;
    border: none;
    box-shadow: rgb(18, 18, 18) 0px 1px 0px, #a8e6cf 0px 0px 0px 1px inset;
    transition: all 0.2s ease;
}

.search-input :deep(.el-input__wrapper:hover) {
    background-color: var(--color-surface-light);
    box-shadow: rgb(18, 18, 18) 0px 1px 0px, #a8e6cf 0px 0px 0px 1px inset;
}

.search-input :deep(.el-input__wrapper.is-focus) {
    background-color: var(--color-surface-light);
    box-shadow: rgb(18, 18, 18) 0px 1px 0px, #c8f0e1 0px 0px 0px 2px inset;
}

.search-input :deep(.el-input__inner) {
    color: var(--color-text-base);
    font-size: 14px;
    font-weight: 400;
    background: transparent;
}

.search-input :deep(.el-input__inner::placeholder) {
    color: var(--color-text-secondary);
}

.search-input :deep(.el-input__clear) {
    color: var(--color-text-secondary);
    right: 16px;
}

.search-input :deep(.el-input__clear:hover) {
    color: #a8e6cf;
}

.header-right {
    flex-shrink: 0;
    width: 180px;
    display: flex;
    justify-content: flex-end;
    align-items: center;
}

.user-dropdown {
    cursor: pointer;
}

.user-avatar {
    border-radius: 50%;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    border: 2px solid var(--color-brand-green);
}

.user-avatar:hover {
    transform: scale(1.05);
    box-shadow: 0 0 12px rgba(30, 215, 96, 0.3);
}

/* ===== 主容器 ===== */
.main-container {
    height: calc(100vh - 64px - 80px);
    background-color: var(--color-base-black);
}

/* ===== 侧边栏 ===== */
.sidebar {
    width: 250px;
    background-color: var(--color-surface);
    border-right: 1px solid rgba(124, 124, 124, 0.2);
    overflow: hidden;
}

.sidebar-scrollbar {
    height: 100%;
    background-color: var(--color-surface);
}

.side-menu {
    background-color: transparent;
    border: none;
    padding: 16px 0;
}

.menu-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
    color: var(--color-text-secondary);
    font-size: 14px;
    font-weight: 400;
    transition: all 0.2s ease;
}

.menu-item:hover {
    color: var(--color-text-base);
    background-color: rgba(255, 255, 255, 0.05);
}

.menu-item.is-active {
    color: var(--color-brand-green);
    font-weight: 700;
    background-color: rgba(30, 215, 96, 0.1);
    border-left: 3px solid var(--color-brand-green);
    padding-left: 13px;
}

.menu-icon {
    font-size: 16px;
    flex-shrink: 0;
}

.menu-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.menu-divider {
    padding: 16px 16px 8px;
}

.menu-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    font-weight: 700;
    color: var(--color-text-secondary);
    text-transform: uppercase;
    letter-spacing: 1.2px;
    padding: 0 8px;
    margin-bottom: 8px;
}

.add-icon {
    font-size: 16px;
    cursor: pointer;
    color: var(--color-text-secondary);
    transition: all 0.2s ease;
    flex-shrink: 0;
}

.add-icon:hover {
    color: var(--color-brand-green);
    transform: scale(1.1);
}

.playlist-item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
    color: var(--color-text-secondary);
    font-size: 14px;
    font-weight: 400;
    transition: all 0.2s ease;
    margin: 0 8px;
    border-radius: 4px;
}

.playlist-item:hover {
    color: var(--color-text-base);
    background-color: rgba(255, 255, 255, 0.05);
}

.playlist-item.is-active {
    color: var(--color-brand-green);
    font-weight: 700;
    background-color: rgba(30, 215, 96, 0.1);
}

.playlist-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
}

.delete-icon {
    position: absolute;
    right: 16px;
    display: none;
    font-size: 14px;
    color: var(--color-text-secondary);
    cursor: pointer;
    transition: all 0.2s ease;
    flex-shrink: 0;
}

.playlist-item:hover .delete-icon {
    display: block;
}

.delete-icon:hover {
    color: var(--color-error);
    transform: scale(1.15);
}

/* ===== 主内容区 ===== */
.main-content {
    flex: 1;
    padding: 24px;
    background-color: var(--color-base-black);
    overflow-y: auto;
}

/* ===== 底部播放器 ===== */
.footer-player {
    height: 80px;
    padding: 0;
    background-color: var(--color-surface);
    border-top: 1px solid rgba(124, 124, 124, 0.2);
    display: flex;
    align-items: center;
    box-shadow: var(--shadow-heavy);
}

.empty-player {
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    color: var(--color-text-secondary);
    font-size: 14px;
    font-weight: 400;
    background-color: var(--color-surface);
}

:deep(.lb-audio-v3) {
    background-color: var(--color-surface) !important;
    box-shadow: none !important;
    border: none !important;
}

/* ===== 弹窗样式 ===== */
.add-playlist-dialog :deep(.el-dialog) {
    background-color: var(--color-surface);
    border-radius: 8px;
    box-shadow: var(--shadow-heavy);
}

.add-playlist-dialog :deep(.el-dialog__header) {
    border-bottom: 1px solid rgba(124, 124, 124, 0.2);
}

.add-playlist-dialog :deep(.el-dialog__title) {
    color: var(--color-text-base);
    font-size: 16px;
    font-weight: 700;
}

.add-playlist-dialog :deep(.el-dialog__body) {
    padding: 24px;
}

.add-playlist-dialog :deep(.el-form-item__label) {
    color: var(--color-text-secondary);
    font-size: 14px;
    font-weight: 600;
}

.form-input :deep(.el-input__wrapper) {
    background-color: var(--color-surface-light);
    border: none;
    border-radius: 4px;
    box-shadow: var(--shadow-inset);
}

.form-input :deep(.el-input__inner) {
    color: var(--color-text-base);
    font-size: 14px;
}

.form-input :deep(.el-input__inner::placeholder) {
    color: var(--color-text-secondary);
}

.form-input :deep(.el-textarea__inner) {
    background-color: var(--color-surface-light);
    color: var(--color-text-base);
    border: none;
    border-radius: 4px;
    box-shadow: var(--shadow-inset);
    resize: vertical;
}

.dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 0;
}

.btn-cancel {
    background-color: var(--color-surface-light);
    color: var(--color-text-base);
    border: 1px solid var(--color-border-light);
    border-radius: 9999px;
    padding: 8px 24px;
    font-size: 14px;
    font-weight: 600;
    transition: all 0.2s ease;
}

.btn-cancel:hover {
    background-color: rgba(255, 255, 255, 0.1);
    border-color: var(--color-brand-green);
    color: var(--color-brand-green);
}

.btn-confirm {
    background-color: var(--color-brand-green);
    color: #000000;
    border: none;
    border-radius: 9999px;
    padding: 8px 24px;
    font-size: 14px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1.4px;
    transition: all 0.2s ease;
}

.btn-confirm:hover {
    background-color: var(--color-brand-green-dark);
    box-shadow: 0 0 16px rgba(30, 215, 96, 0.4);
}

/* Element Plus 组件深度样式覆盖 */
:deep(.el-button.is-plain) {
    background-color: transparent;
    border-color: var(--color-border-light);
    color: var(--color-text-base);
}

:deep(.el-button.is-plain:hover) {
    background-color: rgba(30, 215, 96, 0.1);
    border-color: var(--color-brand-green);
    color: var(--color-brand-green);
}

:deep(.el-dropdown-menu) {
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: 6px;
    box-shadow: var(--shadow-heavy);
}

:deep(.el-dropdown-menu__item) {
    color: var(--color-text-base);
    font-size: 14px;
    padding: 12px 16px;
    transition: all 0.2s ease;
}

:deep(.el-dropdown-menu__item:hover) {
    background-color: rgba(30, 215, 96, 0.1);
    color: var(--color-brand-green);
}

:deep(.el-dropdown-menu__item--divided::before) {
    background-color: rgba(124, 124, 124, 0.2);
}

/* 滚动条样式 */
:deep(.el-scrollbar__wrap) {
    background-color: var(--color-surface);
}

:deep(.el-scrollbar__thumb) {
    background-color: var(--color-border);
    border-radius: 4px;
}

:deep(.el-scrollbar__thumb:hover) {
    background-color: var(--color-border-light);
}

/* 响应式设计 */
@media (max-width: 1024px) {
    .app-header {
        padding: 0 16px;
    }

    .header-left {
        width: 120px;
    }

    .logo-image {
        max-width: 100px;
    }

    .header-right {
        width: auto;
    }

    .sidebar {
        width: 200px;
    }

    .main-content {
        padding: 16px;
    }
}

@media (max-width: 768px) {
    .main-container {
        flex-direction: column;
    }

    .sidebar {
        width: 100%;
        border-right: none;
        border-bottom: 1px solid rgba(124, 124, 124, 0.2);
        max-height: 200px;
    }

    .header-center {
        display: none;
    }

    .app-header {
        flex-wrap: wrap;
        height: auto;
        gap: 12px;
        padding: 12px 16px;
    }
}
</style>