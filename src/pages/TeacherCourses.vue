<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getCoursesByTeacherId, deleteCourse } from '@/api/api'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { Course } from '@/types'

const router = useRouter()
const courses = ref<Course[]>([])
const loading = ref(false)

async function load() {
  const userId = localStorage.getItem('userId')
  if (!userId) return
  loading.value = true
  try {
    courses.value = await getCoursesByTeacherId(Number(userId))
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function onAdd() {
  router.push('/teacher/courses/new/edit')
}

function onEdit(c: Course) {
  router.push(`/teacher/courses/${c.id}/edit`)
}

function onContent(c: Course) {
  router.push(`/teacher/courses/${c.id}/content`)
}

async function onDelete(c: Course) {
  if (!c.id) return
  await ElMessageBox.confirm('确认删除该课程？', '警告', { type: 'warning' })
  try {
    await deleteCourse(c.id)
    ElMessage.success('已删除')
    load()
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败')
  }
}

onMounted(load)
</script>

<template>
  <el-card>
    <div style="display:flex;justify-content:space-between;margin-bottom:16px">
      <div style="font-size:18px;font-weight:600">我的课程</div>
      <el-button type="primary" @click="onAdd">创建课程</el-button>
    </div>
    <el-table :data="courses" v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="courseName" label="课程名称" min-width="150" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag>{{ row.status || 'draft' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="学生数" width="100">
          <template #default="{row}">{{ row.totalStudents || 0 }}</template>
      </el-table-column>
      <el-table-column label="操作" width="250" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="onEdit(row)">编辑信息</el-button>
          <el-button link type="primary" @click="onContent(row)">章节内容</el-button>
          <el-button link type="danger" @click="onDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>
