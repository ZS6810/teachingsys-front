<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getUsers, updateUser } from '@/api/admin'
import type { User } from '@/types'

const loading = ref(false)
const teachers = ref<User[]>([])
const tab = ref<'pending' | 'active' | 'inactive'>('pending')
const keyword = ref('')

function formatUrl(url?: string) {
  if (!url) return ''
  if (url.startsWith('http') || url.startsWith('//')) return url
  let cleanUrl = url.replace(/\\/g, '/')
  if (!cleanUrl.startsWith('/')) cleanUrl = '/' + cleanUrl
  return cleanUrl
}

const visibleTeachers = computed(() =>
  teachers.value
    .filter((t) => t.userType === 'teacher')
    .filter((t) => t.status === tab.value)
    .filter((t) => {
      const kw = keyword.value.trim()
      if (!kw) return true
      return (t.username || '').includes(kw) || (t.realName || '').includes(kw)
    }),
)

async function load() {
  loading.value = true
  try {
    const res = await getUsers()
    teachers.value = (res.content || []).filter((x) => x.userType === 'teacher')
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function approve(u: User) {
  if (!u.id) return
  try {
    await updateUser(u.id, { status: 'active' })
    ElMessage.success('已通过审核')
    await load()
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败')
  }
}

async function disable(u: User) {
  if (!u.id) return
  try {
    await updateUser(u.id, { status: 'inactive' })
    ElMessage.success('已禁用')
    await load()
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败')
  }
}

onMounted(load)
</script>

<template>
  <el-card style="border-radius:12px" :loading="loading">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <div style="font-size:16px;font-weight:700;color:#0f172a">教师审核</div>
      <div style="display:flex;gap:8px">
        <el-input v-model="keyword" placeholder="搜索用户名/姓名" clearable style="width:240px" />
        <el-radio-group v-model="tab">
          <el-radio-button label="pending">待审核</el-radio-button>
          <el-radio-button label="active">正常</el-radio-button>
          <el-radio-button label="inactive">禁用</el-radio-button>
        </el-radio-group>
        <el-button @click="load">刷新</el-button>
      </div>
    </div>

    <el-table :data="visibleTeachers" style="width:100%" empty-text="暂无数据">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" min-width="160" />
      <el-table-column prop="realName" label="姓名" min-width="140" />
      <el-table-column prop="email" label="邮箱" min-width="200" />
      <el-table-column label="资质证明" min-width="220">
        <template #default="{ row }">
          <el-link v-if="row.qualificationProof" :href="formatUrl(row.qualificationProof)" target="_blank" type="primary">查看</el-link>
          <span v-else style="color:#94a3b8">未上传</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="120" />
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button v-if="row.status === 'pending'" type="primary" link @click="approve(row)">通过</el-button>
          <el-button v-if="row.status !== 'inactive'" type="danger" link @click="disable(row)">禁用</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>
