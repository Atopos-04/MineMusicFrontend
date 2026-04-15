<template>
  <div class="login-page">
    <div class="login-container">
      <el-card class="login-card" shadow="never">
        <div class="login-header">
          <div class="logo">
            <img src="/MineMusicLogo.png" alt="Logo" class="custom-logo">
          </div>
          <h2 class="title">{{ isLogin ? '欢迎回来' : '创建新账号' }}</h2>
          <p class="subtitle">{{ isLogin ? '在 MineMusic 遇见你的绿色心情' : '开启你的个性化音乐之旅' }}</p>
        </div>

        <el-form :model="form" class="custom-form">
          <el-form-item>
            <el-input v-model="form.username" placeholder="请输入用户名" prefix-icon="User" class="custom-input" />
          </el-form-item>
          <el-form-item>
            <el-input v-model="form.password" type="password" placeholder="请输入密码" prefix-icon="Lock" show-password
              class="custom-input" @keyup.enter="isLogin ? handleLogin() : handleRegister()" />
          </el-form-item>

          <div class="btn-group">
            <el-button type="primary" class="submit-btn" :loading="loading"
              @click="isLogin ? handleLogin() : handleRegister()">
              {{ isLogin ? '登录' : '立即注册' }}
            </el-button>
          </div>

          <div class="form-footer">
            <span class="toggle-text" @click="isLogin = !isLogin">
              {{ isLogin ? '还没有账号？立即注册' : '已有账号？返回登录' }}
            </span>
          </div>
        </el-form>
      </el-card>
      <div class="footer-tips">登录即代表您已阅读并同意用户协议</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { useUserStore } from '../store/user'

const isLogin = ref(true)
const loading = ref(false)
const form = ref({ username: '', password: '' })
const router = useRouter()
const userStore = useUserStore()

const handleLogin = async () => {
  if (!form.value.username || !form.value.password) return ElMessage.warning('请填写完整信息')
  loading.value = true
  try {
    const res = await axios.post('/api/user/login', form.value)
    const result = res.data
    if (result.code === 1) {
      const { token, user } = result.data
      userStore.setUserData(token, user)
      ElMessage.success('登录成功')
      router.push('/')
    } else {
      ElMessage.error(result.msg || '用户名或密码错误')
    }
  } catch (err) {
    ElMessage.error('服务器连接异常')
  } finally {
    loading.value = false
  }
}

const handleRegister = async () => {
  if (!form.value.username || !form.value.password) return ElMessage.warning('请填写完整信息')
  loading.value = true
  try {
    const res = await axios.post('/api/user/register', form.value)
    const result = res.data
    if (result.code === 1) {
      ElMessage.success('注册成功，请登录')
      isLogin.value = true
    } else {
      ElMessage.error(result.msg || '注册失败，用户名可能已存在')
    }
  } catch (err) {
    ElMessage.error('注册服务暂时不可用')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f0f9f4;
  position: relative;
}

.login-container {
  width: 100%;
  max-width: 400px;
  padding: 20px;
}

.login-card {
  border: 1px solid #e1f3d8;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 10px 30px rgba(66, 185, 131, 0.08) !important;
  padding: 30px 10px;
}

.login-header {
  text-align: center;
  margin-bottom: 35px;
}

/* --- 修改：增大了 Logo 尺寸 --- */
.custom-logo {
  width: 120px;
  /* 从 64px 改为 120px */
  height: auto;
  /* 自动维持宽高比 */
  object-fit: contain;
  transition: transform 0.3s ease;
  /* 增加平滑过渡效果 */
}

.custom-logo:hover {
  transform: scale(1.05);
  /* 鼠标悬停时轻微放大 */
}

.title {
  font-size: 24px;
  color: #2c3e50;
  margin: 15px 0 8px;
  font-weight: bold;
}

.subtitle {
  font-size: 14px;
  color: #8492a6;
}

.custom-form {
  padding: 0 15px;
}

.custom-input :deep(.el-input__wrapper) {
  background-color: #fff;
  border-radius: 8px;
  height: 44px;
}

.custom-input :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #42b983 inset !important;
}

.btn-group {
  margin-top: 25px;
}

.submit-btn {
  width: 100%;
  height: 44px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  background-color: #42b983;
  border: none;
}

.submit-btn:hover {
  background-color: #3aa876;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(66, 185, 131, 0.2);
}

.form-footer {
  text-align: center;
  margin-top: 20px;
}

.toggle-text {
  font-size: 13px;
  color: #42b983;
  cursor: pointer;
  font-weight: 500;
}

.toggle-text:hover {
  color: #3aa876;
  text-decoration: underline;
}

.footer-tips {
  text-align: center;
  margin-top: 25px;
  font-size: 12px;
  color: #9db3a9;
}

.login-card {
  animation: slideUp 0.5s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>