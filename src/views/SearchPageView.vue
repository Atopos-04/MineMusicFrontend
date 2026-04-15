<template>
    <div class="search-page-container" v-loading="loading">
        <div class="search-header">
            <h2 class="search-title">搜索 "{{ route.query.keyword }}"</h2>
            <div class="result-stats">
                找到 <span class="highlight">{{ searchResult.songs.length }}</span> 首歌曲,
                <span class="highlight">{{ searchResult.artists.length }}</span> 位歌手,
                <span class="highlight">{{ searchResult.albums.length }}</span> 张专辑
            </div>
        </div>

        <section v-if="searchResult.artists.length > 0" class="result-section">
            <div class="section-header">
                <span class="title">相关歌手</span>
            </div>
            <div class="artist-grid">
                <div v-for="artist in searchResult.artists" :key="artist.aid" class="artist-card-item"
                    @click="router.push(`/artist/${artist.aid}`)">
                    <el-avatar :size="120" :src="artist.avatar || '/default-artist.png'" class="hover-shadow" />
                    <span class="artist-name">{{ artist.name }}</span>
                </div>
            </div>
        </section>

        <section v-if="searchResult.songs.length > 0" class="result-section">
            <el-card class="list-card">
                <template #header>
                    <div class="section-header">
                        <span class="title">单曲</span>
                    </div>
                </template>
                <el-table :data="searchResult.songs" stripe style="width: 100%" @row-dblclick="playSong">
                    <el-table-column type="index" width="60" label="#" align="center" />
                    <el-table-column label="标题" min-width="250">
                        <template #default="scope">
                            <div class="song-title-cell">
                                <span class="song-name">{{ scope.row.title }}</span>
                                <el-icon v-if="scope.row.mvUrl" class="mv-icon" @click.stop="openMV(scope.row.sid)">
                                    <VideoCamera />
                                </el-icon>
                            </div>
                        </template>
                    </el-table-column>
                    <el-table-column label="歌手" width="200">
                        <template #default="scope">
                            <span class="clickable-text" @click.stop="router.push(`/artist/${scope.row.aid}`)">
                                {{ scope.row.singerName || '未知歌手' }}
                            </span>
                        </template>
                    </el-table-column>
                    <el-table-column label="专辑" width="200">
                        <template #default="scope">
                            <span class="clickable-text" @click.stop="router.push(`/album/${scope.row.alid}`)">
                                {{ scope.row.albumTitle || '未知专辑' }}
                            </span>
                        </template>
                    </el-table-column>
                    <el-table-column prop="duration" label="时长" width="100" align="center" />
                </el-table>
            </el-card>
        </section>

        <section v-if="searchResult.albums.length > 0" class="result-section">
            <div class="section-header">
                <span class="title">专辑</span>
            </div>
            <div class="album-grid">
                <div v-for="album in searchResult.albums" :key="album.alid" class="album-card-item"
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
        </section>

        <el-empty v-if="!loading && isResultEmpty" description="未找到相关结果" :image-size="200" />
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import { usePlayerStore } from '../store/player'
import { VideoCamera, VideoPlay } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

// --- 类型定义保持一致 ---
interface Song {
    sid: number; title: string; aid: number; alid: number;
    singerName: string; albumTitle: string; duration: string;
    mvUrl?: string; cover?: string;
}
interface Artist { aid: number; name: string; avatar: string; }
interface Album { alid: number; title: string; singerName: string; cover: string; }
interface SearchResultData { songs: Song[]; artists: Artist[]; albums: Album[]; }

const route = useRoute(); const router = useRouter();
const userStore = useUserStore(); const playerStore = usePlayerStore();
const loading = ref(false);
const searchResult = ref<SearchResultData>({ songs: [], artists: [], albums: [] });

const isResultEmpty = computed(() =>
    searchResult.value.songs.length === 0 &&
    searchResult.value.artists.length === 0 &&
    searchResult.value.albums.length === 0
);

const fetchResults = async () => {
    const keyword = route.query.keyword as string;
    if (!keyword) return;
    loading.value = true;
    try {
        const res = await axios.get('/api/search/global', {
            params: { keyword },
            headers: { token: userStore.token }
        });
        if (res.data.code === 1) searchResult.value = res.data.data;
    } catch (error) {
        ElMessage.error('搜索请求失败');
    } finally { loading.value = false; }
};

const playSong = (row: Song) => {
    playerStore.setListAndPlay([row as any], row as any);
    ElMessage.success(`正在播放: ${row.title}`);
};

const openMV = (sid: number) => {
    window.open(router.resolve({ path: '/video-play', query: { sid } }).href, '_blank');
};

watch(() => route.query.keyword, () => fetchResults());
onMounted(() => fetchResults());
</script>

<style scoped>
.search-page-container {
    padding: 20px 40px;
    max-width: 1100px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 30px;
}

.search-header {
    margin-bottom: 10px;
}

.search-title {
    font-size: 26px;
    font-weight: bold;
    margin-bottom: 8px;
}

.result-stats {
    font-size: 14px;
    color: #909399;
}

.highlight {
    color: #f56c6c;
    font-weight: bold;
    margin: 0 2px;
}

.result-section {
    margin-bottom: 20px;
}

.section-header {
    margin-bottom: 20px;
    display: flex;
    align-items: center;
}

.section-header .title {
    font-size: 20px;
    font-weight: bold;
    position: relative;
    padding-left: 12px;
}

.section-header .title::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 18px;
    background: #f56c6c;
    border-radius: 2px;
}

/* 歌手列表样式 */
.artist-grid {
    display: flex;
    gap: 30px;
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
}

/* 歌曲表格卡片 */
.list-card {
    border-radius: 8px;
    border: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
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
    border-radius: 8px;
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
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.album-singer {
    display: block;
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
}

/* 通用链接样式 */
.clickable-text:hover {
    color: #409eff;
    cursor: pointer;
    text-decoration: underline;
}
</style>