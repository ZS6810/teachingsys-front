<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getMyEnrolledCourses } from '@/api/student'
import type { UserCourse } from '@/types'

const router = useRouter()
const loading = ref(false)
const list = ref<UserCourse[]>([])

const tableData = computed(() =>
  list.value.map((x) => ({
    ...x,
    courseName: x.course?.courseName || '-',
    teacherName: x.course?.teacherName || x.course?.teacher?.realName || '',
    progress: Math.round((x.progressRate || 0) * 100),
  })),
)

async function load() {
  loading.value = true
  try {
    list.value = await getMyEnrolledCourses()
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <el-card style="border-radius:12px" :loading="loading">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <div style="font-size:16px;font-weight:600;color:#0f172a">我的课程</div>
      <div style="display:flex;gap:10px">
        <el-button @click="router.push('/student/courses')">去选课</el-button>
        <el-button @click="load">刷新</el-button>
      </div>
    </div>
    <el-table :data="tableData" style="width:100%">
      <el-table-column prop="courseName" label="课程" min-width="220" />
      <el-table-column prop="teacherName" label="教师" width="160" />
      <el-table-column label="进度" width="240">
        <template #default="{ row }">
          <el-progress :percentage="row.progress" :stroke-width="10" />
        </template>
      </el-table-column>
      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="row.status === 'completed' ? 'success' : 'info'">
            {{ row.status === 'completed' ? '已完成' : '学习中' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="router.push(`/student/course/${row.course?.id}`)">详情</el-button>
          <el-button type="primary" link @click="router.push(`/student/learn/${row.course?.id}`)">进入学习</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

