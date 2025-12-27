<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getMyEnrolledCourses } from '@/api/student'
import type { UserCourse } from '@/types'

const router = useRouter()
const loading = ref(false)
const myCourses = ref<UserCourse[]>([])

const activeCourses = computed(() => myCourses.value.filter((c) => c.status !== 'dropped'))
const finishedCourses = computed(() => myCourses.value.filter((c) => c.status === 'completed'))

async function load() {
  loading.value = true
  try {
    myCourses.value = await getMyEnrolledCourses()
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <el-row :gutter="16">
    <el-col :span="8">
      <el-card style="border-radius:12px">
        <div style="font-size:14px;color:#64748b">已报名课程</div>
        <div style="font-size:28px;font-weight:700;margin-top:8px;color:#0f172a">{{ activeCourses.length }}</div>
      </el-card>
    </el-col>
    <el-col :span="8">
      <el-card style="border-radius:12px">
        <div style="font-size:14px;color:#64748b">已完成课程</div>
        <div style="font-size:28px;font-weight:700;margin-top:8px;color:#0f172a">{{ finishedCourses.length }}</div>
      </el-card>
    </el-col>
    <el-col :span="8">
      <el-card style="border-radius:12px">
        <div style="font-size:14px;color:#64748b">快捷入口</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <el-button type="primary" @click="router.push('/student/courses')">浏览课程</el-button>
          <el-button @click="router.push('/student/my-courses')">我的课程</el-button>
          <el-button @click="router.push('/student/assignments')">作业与考试</el-button>
        </div>
      </el-card>
    </el-col>
  </el-row>

  <el-card style="margin-top:16px;border-radius:12px" :loading="loading">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <div style="font-size:16px;font-weight:600;color:#0f172a">我的课程</div>
      <el-button text @click="load">刷新</el-button>
    </div>
    <el-table :data="activeCourses" style="width:100%">
      <el-table-column label="课程" min-width="220">
        <template #default="{ row }">
          <div style="display:flex;flex-direction:column;gap:2px">
            <div style="font-weight:600;color:#0f172a">{{ row.course?.courseName || '-' }}</div>
            <div style="font-size:12px;color:#64748b">{{ row.course?.teacherName || row.course?.teacher?.realName || '' }}</div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="进度" width="220">
        <template #default="{ row }">
          <el-progress :percentage="Math.round((row.progressRate || 0) * 100)" :stroke-width="10" />
        </template>
      </el-table-column>
      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="row.status === 'completed' ? 'success' : 'info'">
            {{ row.status === 'completed' ? '已完成' : '学习中' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="140" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="router.push(`/student/learn/${row.course?.id}`)">进入学习</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

