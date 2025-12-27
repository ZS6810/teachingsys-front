<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { logout } from '@/api/auth'

const router = useRouter()
const route = useRoute()
const collapsed = ref(false)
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

function go(index: string) {
  router.push(index)
}
</script>

<template>
  <el-container style="height: 100vh">
    <el-aside :width="collapsed ? '68px' : '220px'" style="background:#0f172a;color:#fff">
      <div style="height:56px;display:flex;align-items:center;padding:0 16px;font-weight:600;letter-spacing:0.5px">
        <span v-if="!collapsed">TeachingSys 管理端</span>
        <span v-else>Admin</span>
      </div>
      <el-menu
        :default-active="route.path"
        background-color="#0f172a"
        text-color="#cbd5e1"
        active-text-color="#ffffff"
        :collapse="collapsed"
        :collapse-transition="false"
        @select="go"
      >
        <el-menu-item index="/admin/home">首页</el-menu-item>
        <el-menu-item index="/admin/users">用户管理</el-menu-item>
        <el-menu-item index="/admin/teacher-review">教师审核</el-menu-item>
        <el-menu-item index="/admin/course-review">课程审核</el-menu-item>
        <el-menu-item index="/admin/settings">系统设置</el-menu-item>
        <el-menu-item index="/admin/data">数据维护</el-menu-item>
        <el-menu-item index="/admin/reports">统计报表</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header style="height:56px;background:#ffffff;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #eef2f7">
        <div style="display:flex;align-items:center;gap:12px">
          <el-button text @click="collapsed = !collapsed">{{ collapsed ? '展开' : '收起' }}</el-button>
          <div style="color:#64748b">{{ route.meta?.title || '' }}</div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <el-avatar size="small">{{ (realName || userName || 'A').slice(0, 1) }}</el-avatar>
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

