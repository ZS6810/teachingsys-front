<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { logout } from '@/api/auth'

const router = useRouter()
const userName = ref('')
watchEffect(() => {
  userName.value = localStorage.getItem('username') || localStorage.getItem('userName') || ''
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
</script>

<template>
  <el-container style="height: 100vh">
    <el-aside width="220px" style="background:#111827;color:#fff">
      <div style="height:56px;display:flex;align-items:center;padding:0 16px;font-weight:600">教学系统 (教师)</div>
      <el-menu
        background-color="#111827"
        text-color="#cbd5e1"
        active-text-color="#fff"
        :default-active="$route.path"
        router
      >
        <el-menu-item index="/teacher/home">首页</el-menu-item>
        <el-menu-item index="/teacher/courses">课程管理</el-menu-item>
        <el-menu-item index="/teacher/assignments">作业与考试</el-menu-item>
        <el-menu-item index="/teacher/students">学生管理</el-menu-item>
        <el-menu-item index="/teacher/discussions">讨论区</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header
        style="height:56px;background:#ffffff;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #eef2f7"
      >
        <div style="color:#64748b">教师端</div>
        <div style="display:flex;align-items:center;gap:10px">
          <el-avatar size="small">{{ (userName || 'T').slice(0, 1) }}</el-avatar>
          <div style="color:#0f172a">{{ userName || '未登录' }}</div>
          <el-button type="danger" plain size="small" @click="onLogout">退出</el-button>
        </div>
      </el-header>
      <el-main style="padding:16px;overflow:auto">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

