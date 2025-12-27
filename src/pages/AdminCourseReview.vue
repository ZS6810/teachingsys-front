<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAllCourses, updateCourseStatus } from '@/api/admin'
import type { Course } from '@/types'

const loading = ref(false)
const courses = ref<Course[]>([])
const tab = ref<'pending' | 'approved' | 'rejected' | 'published' | 'draft'>('pending')
const keyword = ref('')

const visibleCourses = computed(() =>
  courses.value
    .filter((c) => (tab.value ? c.status === tab.value : true))
    .filter((c) => {
      const kw = keyword.value.trim()
      if (!kw) return true
      return (c.courseName || '').includes(kw) || (c.teacherName || '').includes(kw)
    }),
)

async function load() {
  loading.value = true
  try {
    const res = await getAllCourses()
    courses.value = res.content || []
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function approve(c: Course) {
  if (!c.id) return
  try {
    await updateCourseStatus(c.id, 'approved', undefined, c)
    ElMessage.success('已通过审核')
    await load()
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败')
  }
}

async function publish(c: Course) {
  if (!c.id) return
  try {
    await updateCourseStatus(c.id, 'published', undefined, c)
    ElMessage.success('已发布')
    await load()
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败')
  }
}

async function reject(c: Course) {
  if (!c.id) return
  const reason = await ElMessageBox.prompt('请输入驳回原因', '驳回课程', { inputPlaceholder: '原因', confirmButtonText: '确定', cancelButtonText: '取消' }).catch(() => null)
  if (!reason || typeof reason.value !== 'string') return
  try {
    await updateCourseStatus(c.id, 'rejected', reason.value, c)
    ElMessage.success('已驳回')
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
      <div style="font-size:16px;font-weight:700;color:#0f172a">课程审核</div>
      <div style="display:flex;gap:8px">
        <el-input v-model="keyword" placeholder="搜索课程/教师" clearable style="width:240px" />
        <el-radio-group v-model="tab">
          <el-radio-button label="draft">草稿</el-radio-button>
          <el-radio-button label="pending">待审核</el-radio-button>
          <el-radio-button label="approved">已通过</el-radio-button>
          <el-radio-button label="published">已发布</el-radio-button>
          <el-radio-button label="rejected">已驳回</el-radio-button>
        </el-radio-group>
        <el-button @click="load">刷新</el-button>
      </div>
    </div>

    <el-table :data="visibleCourses" style="width:100%" empty-text="暂无数据">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column label="课程" min-width="220">
        <template #default="{ row }">
          <div style="display:flex;flex-direction:column;gap:4px">
            <div style="font-weight:700;color:#0f172a">{{ row.courseName || '-' }}</div>
            <div style="color:#64748b;font-size:12px">{{ row.description || '' }}</div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="teacherName" label="教师" width="140" />
      <el-table-column prop="category" label="类别" width="120" />
      <el-table-column prop="price" label="价格" width="100" />
      <el-table-column prop="status" label="状态" width="120" />
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button v-if="row.status === 'draft'" type="primary" link @click="publish(row)">强制发布</el-button>
          <el-button v-if="row.status === 'draft'" type="danger" link @click="reject(row)">删除/驳回</el-button>
          <el-button v-if="row.status === 'pending'" type="primary" link @click="approve(row)">通过</el-button>
          <el-button v-if="row.status === 'approved'" type="success" link @click="publish(row)">发布</el-button>
          <el-button v-if="row.status === 'pending' || row.status === 'approved'" type="danger" link @click="reject(row)">驳回</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>
