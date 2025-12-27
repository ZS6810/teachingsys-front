<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getCoursesByTeacherId } from '@/api/api'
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
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <el-row :gutter="16">
      <el-col :span="6">
        <el-card shadow="hover" style="text-align:center;cursor:pointer" @click="router.push('/teacher/courses')">
          <div style="font-size:32px;font-weight:600;color:#3b82f6">{{ courses.length }}</div>
          <div style="color:#64748b;margin-top:8px">我的课程</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" style="text-align:center;cursor:pointer" @click="router.push('/teacher/assignments')">
          <div style="font-size:32px;font-weight:600;color:#10b981">-</div>
          <div style="color:#64748b;margin-top:8px">待批改作业</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" style="text-align:center;cursor:pointer" @click="router.push('/teacher/students')">
          <div style="font-size:32px;font-weight:600;color:#f59e0b">-</div>
          <div style="color:#64748b;margin-top:8px">总学生数</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" style="text-align:center;cursor:pointer" @click="router.push('/teacher/discussions')">
          <div style="font-size:32px;font-weight:600;color:#6366f1">-</div>
          <div style="color:#64748b;margin-top:8px">讨论区新帖</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-top:24px">
      <div slot="header" style="font-weight:600">快捷入口</div>
      <div style="display:flex;gap:16px">
        <el-button type="primary" plain @click="router.push('/teacher/courses/new/edit')">创建新课程</el-button>
        <el-button type="success" plain @click="router.push('/teacher/assignments')">发布作业</el-button>
        <el-button type="warning" plain @click="router.push('/teacher/discussions')">查看讨论</el-button>
      </div>
    </el-card>
  </div>
</template>
