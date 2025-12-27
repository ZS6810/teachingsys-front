<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { me } from '@/api/auth'

const profile = ref<any>(null)
onMounted(async () => {
  try {
    profile.value = await me()
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  }
})
</script>

<template>
  <el-row :gutter="16">
    <el-col :span="24">
      <el-card style="border-radius:12px">
        <div style="font-size:16px;font-weight:700;color:#0f172a">欢迎使用管理端</div>
        <div style="margin-top:8px;color:#64748b">当前用户：{{ profile?.realName || profile?.username || '-' }}</div>
        <div style="margin-top:4px;color:#64748b">角色：{{ profile?.userType || '-' }}</div>
      </el-card>
    </el-col>
  </el-row>
</template>

