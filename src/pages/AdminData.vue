<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { exportSql } from '@/api/admin'

const backing = ref(false)
const restoring = ref(false)

async function handleBackup() {
  backing.value = true
  try {
    const blob = await exportSql()
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const now = new Date()
    const timestamp = now.toISOString().replace(/[-:T.]/g, '').slice(0, 14)
    link.download = `backup-${timestamp}.sql`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    ElMessage.success('备份已开始下载')
  } catch (e: any) {
    ElMessage.error(e?.message || '备份失败')
  } finally {
    backing.value = false
  }
}
</script>

<template>
  <el-row :gutter="16">
    <el-col :span="12">
      <el-card style="border-radius:12px">
        <div style="font-size:16px;font-weight:700;color:#0f172a">数据库备份</div>
        <div style="margin-top:8px;color:#64748b">点击下方按钮可下载当前数据库的 SQL 备份文件。</div>
        <div style="margin-top:12px">
          <el-button type="primary" :loading="backing" @click="handleBackup">开始备份</el-button>
        </div>
      </el-card>
    </el-col>
    <el-col :span="12">
      <el-card style="border-radius:12px">
        <div style="font-size:16px;font-weight:700;color:#0f172a">数据库恢复</div>
        <div style="margin-top:8px;color:#64748b">后端暂未提供恢复接口，当前功能不可用。</div>
        <div style="margin-top:12px">
          <el-button type="primary" :loading="restoring" disabled>开始恢复</el-button>
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

