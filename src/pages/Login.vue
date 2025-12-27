<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login, me } from '@/api/auth'

// --- Logic Section ---
const router = useRouter()
const form = ref({ username: '', password: '' })
const loading = ref(false)

// Mouse tracking for Flashlight Effect
const cardRef = ref<HTMLElement | null>(null)
const mouse = reactive({ x: 0, y: 0 })

const handleMouseMove = (e: MouseEvent) => {
  if (cardRef.value) {
    const rect = cardRef.value.getBoundingClientRect()
    mouse.x = e.clientX - rect.left
    mouse.y = e.clientY - rect.top
    cardRef.value.style.setProperty('--mouse-x', `${mouse.x}px`)
    cardRef.value.style.setProperty('--mouse-y', `${mouse.y}px`)
  }
}

async function onSubmit() {
  loading.value = true
  try {
    const res = await login(form.value)

    // Fetch full profile
    const profile = await me()

    if (profile.status === 'pending') {
      ElMessage.warning('账号审核中，请耐心等待管理员批准')
      return
    }
    if (profile.status === 'inactive') {
      ElMessage.error('账号已被禁用')
      return
    }

    const userType = profile.userType || 'student'

    localStorage.setItem('userType', userType)
    if (profile.userId) localStorage.setItem('userId', String(profile.userId))
    if (profile.username) localStorage.setItem('username', profile.username)
    if (profile.realName) localStorage.setItem('realName', profile.realName)

    ElMessage.success('登录成功')

    const target =
        userType === 'teacher'
            ? '/teacher/home'
            : userType === 'admin'
                ? '/admin/home'
                : '/student/home'

    await router.replace(target)
  } catch (e: any) {
    console.error('Login error:', e)
    ElMessage.error(e?.message || '登录失败，请检查用户名或密码')
  } finally {
    loading.value = false
  }
}

// Background Marquee Data (Purely Visual/Chinese)
const features = ['安全稳定', '极简设计', '高效协作', '智能管理', '数据加密', '云端同步']
</script>

<template>
  <div class="page-container">

    <div class="marquee-wrapper">
      <div class="marquee-content">
        <div class="marquee-item" v-for="(item, i) in [...features, ...features, ...features]" :key="i">
          {{ item }}
        </div>
      </div>
    </div>

    <div class="login-wrapper">

      <div class="flashlight-card" ref="cardRef" @mousemove="handleMouseMove">
        <div class="card-content">

          <div class="headline-container">
            <h1 class="clip-text">
              <span v-for="(char, index) in '欢迎回来'" :key="index" :style="{ animationDelay: `${index * 0.1}s` }">
                {{ char }}
              </span>
            </h1>
            <p class="sub-text fade-in-delayed">请输入您的账号信息以继续</p>
          </div>

          <el-form :model="form" class="custom-form" label-position="top">

            <el-form-item label="用户名 / 账号">
              <div class="input-group">
                <span class="input-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                </span>
                <el-input
                    v-model="form.username"
                    placeholder="请输入您的用户名"
                    class="clean-input"
                />
              </div>
            </el-form-item>

            <el-form-item label="密码">
              <div class="input-group">
                <span class="input-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </span>
                <el-input
                    v-model="form.password"
                    type="password"
                    placeholder="请输入您的密码"
                    show-password
                    class="clean-input"
                />
              </div>
            </el-form-item>

            <div class="actions">
              <button
                  class="pill-button border-beam"
                  :class="{ 'is-loading': loading }"
                  @click="onSubmit"
                  :disabled="loading"
              >
                <span>{{ loading ? '登录中...' : '立即登录' }}</span>
              </button>

              <div class="secondary-actions">
                <a @click="router.push('/register')" class="link-text">没有账号？注册新用户</a>
              </div>
            </div>

          </el-form>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
/* --- Color Palette (Matte/Swiss) --- */
:root {
  --bg-color: #F3F4F6; /* Soft cool grey */
  --card-bg: #FFFFFF;
  --text-primary: #334155; /* Slate 700 */
  --text-secondary: #64748B; /* Slate 500 */
  --accent-color: #475569; /* Slate 600 - The main matte color */
  --border-color: #E2E8F0;
  --focus-ring: #94A3B8;
}

/* --- Layout --- */
.page-container {
  min-height: 100vh;
  background-color: var(--bg-color);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  position: relative;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

/* --- Marquee Animation (Background) --- */
.marquee-wrapper {
  position: absolute;
  bottom: 5vh;
  left: 0;
  width: 100%;
  overflow: hidden;
  opacity: 0.4; /* Subtle background element */
  mask-image: linear-gradient(to right, transparent, black 20%, black 80%, transparent);
  -webkit-mask-image: linear-gradient(to right, transparent, black 20%, black 80%, transparent);
  pointer-events: none;
  z-index: 0;
}

.marquee-content {
  display: flex;
  gap: 32px;
  animation: scroll-left 40s linear infinite;
  width: max-content;
}

.marquee-item {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  background: rgba(255, 255, 255, 0.5);
  padding: 8px 24px;
  border-radius: 20px;
  white-space: nowrap;
  letter-spacing: 1px;
}

@keyframes scroll-left {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

/* --- Flashlight Card --- */
.login-wrapper {
  z-index: 10;
  padding: 24px;
  width: 100%;
  max-width: 460px;
}

.flashlight-card {
  position: relative;
  background: var(--card-bg);
  border-radius: 24px;
  /* Starting state for animation */
  opacity: 0;
  animation: blur-in 1s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  border: 1px solid rgba(0,0,0,0.05);
}

/* The Flashlight Effect Logic */
.flashlight-card::before {
  content: "";
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: radial-gradient(
      800px circle at var(--mouse-x) var(--mouse-y),
      rgba(71, 85, 105, 0.06),
      transparent 40%
  );
  z-index: 1;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s;
}

.flashlight-card:hover::before {
  opacity: 1;
}

.card-content {
  position: relative;
  z-index: 2;
  padding: 48px 40px;
}

/* --- Typography & Animations --- */
.headline-container {
  margin-bottom: 40px;
  text-align: center;
}

.clip-text {
  font-size: 28px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
  letter-spacing: -0.5px;
  display: flex;
  justify-content: center;
  gap: 2px;
}

.clip-text span {
  display: inline-block;
  opacity: 0;
  transform: translateY(-20px);
  animation: slide-down-reveal 0.6s cubic-bezier(0.215, 0.610, 0.355, 1.000) forwards;
}

.sub-text {
  color: var(--text-secondary);
  font-size: 14px;
  margin: 0;
}

.fade-in-delayed {
  opacity: 0;
  animation: fade-in 0.8s ease forwards 0.5s;
}

/* --- Form Styling --- */
.custom-form :deep(.el-form-item__label) {
  color: var(--text-primary);
  font-weight: 500;
  font-size: 13px;
  padding-bottom: 8px;
}

.input-group {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 16px;
  z-index: 10;
  color: var(--text-secondary);
  display: flex;
}

.clean-input :deep(.el-input__wrapper) {
  background-color: #F8FAFC;
  box-shadow: none !important;
  border: 1px solid transparent;
  border-radius: 12px;
  padding: 12px 16px 12px 42px;
  transition: all 0.3s ease;
  height: 50px;
}

.clean-input :deep(.el-input__inner) {
  color: var(--text-primary);
  font-size: 15px;
  height: 100%;
}

.clean-input :deep(.el-input__wrapper.is-focus),
.clean-input :deep(.el-input__wrapper:hover) {
  background-color: #FFFFFF;
  border-color: var(--border-color);
  box-shadow: 0 4px 12px rgba(0,0,0,0.03) !important;
}

/* --- Button & Border Beam --- */
.actions {
  margin-top: 32px;
}

.pill-button {
  position: relative;
  width: 100%;
  height: 52px;
  background-color: black;
  color: white;
  border: none;
  border-radius: 999px; /* Pill shape */
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pill-button:active {
  transform: scale(0.98);
}

.pill-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Border Beam Implementation */
.border-beam::after {
  content: '';
  position: absolute;
  top: -2px; left: -2px; right: -2px; bottom: -2px;
  border-radius: 999px;
  background: linear-gradient(60deg, transparent 20%, rgba(255,255,255,0.6) 50%, transparent 80%);
  z-index: -1;
  opacity: 0;
  transition: opacity 0.3s;
  background-size: 200% 200%;
}

.pill-button:hover::after {
  opacity: 1;
  animation: border-rotate 2s linear infinite;
}

.secondary-actions {
  margin-top: 20px;
  text-align: center;
}

.link-text {
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
  transition: color 0.2s;
  text-decoration: none;
}

.link-text:hover {
  color: var(--accent-color);
}

/* --- Keyframes --- */
@keyframes slide-down-reveal {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fade-in {
  to { opacity: 1; }
}

@keyframes blur-in {
  from {
    opacity: 0;
    transform: scale(0.95);
    filter: blur(10px);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0);
  }
}

@keyframes border-rotate {
  0% { background-position: 0% 50%; }
  100% { background-position: 100% 50%; }
}

/* Responsive */
@media (max-width: 480px) {
  .flashlight-card {
    border-radius: 0;
    box-shadow: none;
    height: 100vh;
    display: flex;
    align-items: center;
  }
  .card-content {
    padding: 24px;
    width: 100%;
  }
  .marquee-wrapper {
    display: none; /* Hide on mobile to keep it clean */
  }
}
</style>