<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { logout } from '@/api/auth'

const router = useRouter()
const route = useRoute()

const collapsed = ref(false)
const active = computed(() => route.path)

const userName = ref('')
const realName = ref('')
watchEffect(() => {
  userName.value = localStorage.getItem('username') || localStorage.getItem('userName') || ''
  realName.value = localStorage.getItem('realName') || ''
})

async function onLogout() {
  await ElMessageBox.confirm('确认退出登录？', '提示', { type: 'warning', confirmButtonText: '退出', cancelButtonText: '取消' })
  try {
    await logout()
  } catch {}
  localStorage.removeItem('token')
  localStorage.removeItem('userType')
  localStorage.removeItem('userId')
  localStorage.removeItem('username')
  localStorage.removeItem('realName')
  router.replace('/login')
}

function go(path: string) {
  router.push(path)
}
</script>

<template>
  <el-container style="height: 100vh">
    <el-aside :width="collapsed ? '68px' : '220px'" style="background:#0f172a;color:#fff">
      <div
        style="height:56px;display:flex;align-items:center;padding:0 16px;font-weight:600;letter-spacing:0.5px"
      >
        <span v-if="!collapsed">TeachingSys</span>
        <span v-else>TS</span>
      </div>
      <el-menu
        :default-active="active"
        background-color="#0f172a"
        text-color="#cbd5e1"
        active-text-color="#ffffff"
        :collapse="collapsed"
        :collapse-transition="false"
        @select="go"
      >
        <el-menu-item index="/student/home">首页</el-menu-item>
        <el-menu-item index="/student/courses">浏览课程</el-menu-item>
        <el-menu-item index="/student/my-courses">我的课程</el-menu-item>
        <el-menu-item index="/student/assignments">作业与考试</el-menu-item>
        <el-menu-item index="/student/discussions">讨论区</el-menu-item>
        <el-menu-item index="/student/progress">学习进度</el-menu-item>
        <el-menu-item index="/student/recommendations">猜你喜欢</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header
        style="height:56px;background:#ffffff;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #eef2f7"
      >
        <div style="display:flex;align-items:center;gap:12px">
          <el-button text @click="collapsed = !collapsed">{{ collapsed ? '展开' : '收起' }}</el-button>
          <div style="color:#64748b">{{ route.meta?.title || '' }}</div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <el-avatar size="small">{{ (realName || userName || 'U').slice(0, 1) }}</el-avatar>
          <div style="color:#0f172a">
            {{ realName || userName || '未登录' }}
          </div>
          <el-button type="danger" plain size="small" @click="onLogout">退出</el-button>
        </div>
      </el-header>
      <el-main style="padding:16px;overflow:auto">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

