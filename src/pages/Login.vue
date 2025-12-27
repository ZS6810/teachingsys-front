<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login, me } from '@/api/auth'

const router = useRouter()
const form = ref({ username: '', password: '' })
const loading = ref(false)
async function onSubmit() {
  loading.value = true
  try {
    const res = await login(form.value)
    // token is handled by request interceptor via headers
    
    // Fetch full profile to get role and status
    console.log('Fetching profile...')
    const profile = await me()
    console.log('Profile received:', profile)
    
    if (profile.status === 'pending') {
      ElMessage.warning('账号审核中，请耐心等待管理员批准')
      return
    }
    if (profile.status === 'inactive') {
      ElMessage.error('账号已被禁用')
      return
    }

    // Save essential info
    const userType = profile.userType || 'student'
    console.log('Determined userType:', userType)
    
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
    console.log('Redirecting to:', target)
    
    await router.replace(target)
    console.log('Redirect called')
  } catch (e: any) {
    console.error('Login error:', e)
    ElMessage.error(e?.message || '登录失败，请检查用户名或密码')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div style="height:100%;display:flex;align-items:center;justify-content:center;padding:24px">
    <el-card style="width: 420px;border-radius:12px">
      <div style="font-size:18px;font-weight:600;margin-bottom:16px">登录</div>
      <el-form :model="form" label-width="88px">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" placeholder="请输入密码" show-password />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" style="width:100%" @click="onSubmit">登录</el-button>
        </el-form-item>
        <el-form-item>
          <el-button text style="width:100%" @click="router.push('/register')">没有账号？去注册</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
</style>
