<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getCoursesByTeacherId } from '@/api/api'
import { getEnrolledStudents } from '@/api/teacher'
import { ElMessage } from 'element-plus'
import type { Course, UserCourse } from '@/types'

// 扩展 Course 类型以包含学生列表，方便前端展示
interface CourseWithStudents extends Course {
  students?: UserCourse[]
  studentCount?: number
  loading?: boolean
}

const courses = ref<CourseWithStudents[]>([])
const loading = ref(false)
const activeNames = ref<string[]>([]) // 控制折叠面板展开

async function loadData() {
  const userId = localStorage.getItem('userId')
  if (!userId) {
    ElMessage.warning('未找到教师信息，请重新登录')
    return
  }

  loading.value = true
  try {
    // 1. 获取该教师的所有课程
    const courseList = await getCoursesByTeacherId(Number(userId))
    
    // 2. 初始化课程数据结构
    const coursesWithMeta = courseList.map(c => ({
      ...c,
      students: [],
      studentCount: 0,
      loading: true
    }))
    
    courses.value = coursesWithMeta

    // 3. 并行获取每门课的学生名单 (嵌套逻辑)
    // 使用 Promise.allSettled 避免某个请求失败导致整体崩溃
    const promises = coursesWithMeta.map(async (course) => {
      if (!course.id) return
      try {
        const students = await getEnrolledStudents(course.id)
        course.students = students
        course.studentCount = students.length
      } catch (e) {
        console.error(`Failed to load students for course ${course.id}`, e)
        course.students = []
      } finally {
        course.loading = false
      }
    })

    await Promise.all(promises)
    
    // 默认展开第一个有学生的课程
    if (courses.value.length > 0 && activeNames.value.length === 0) {
      activeNames.value = [String(courses.value[0].id)]
    }

  } catch (e: any) {
    ElMessage.error(e?.message || '加载数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="font-size:18px;font-weight:600;color:#0f172a">我的学生</div>
        <el-button type="primary" :loading="loading" @click="loadData">刷新</el-button>
      </div>
    </template>

    <div v-if="loading && courses.length === 0" style="padding:20px;text-align:center">
      <el-skeleton :rows="5" animated />
    </div>

    <el-empty v-else-if="courses.length === 0" description="暂无课程" />

    <el-collapse v-else v-model="activeNames">
      <el-collapse-item v-for="course in courses" :key="course.id" :name="String(course.id)">
        <template #title>
          <div style="font-size:15px;font-weight:500;display:flex;align-items:center;gap:8px">
            <span>{{ course.courseName }}</span>
            <el-tag size="small" type="info" round effect="plain">
              {{ course.loading ? '加载中...' : `${course.studentCount} 人报名` }}
            </el-tag>
          </div>
        </template>

        <el-table 
          :data="course.students" 
          v-loading="course.loading" 
          style="width: 100%" 
          empty-text="暂无学生报名"
          border
          stripe
        >
          <el-table-column label="姓名" min-width="120">
            <template #default="{ row }">
              <div style="font-weight:500">{{ row.user?.realName || '-' }}</div>
            </template>
          </el-table-column>
          
          <el-table-column label="用户名" prop="user.username" min-width="120" />
          
          <el-table-column label="联系方式" min-width="140">
            <template #default="{ row }">
              {{ row.user?.phone || row.user?.email || '-' }}
            </template>
          </el-table-column>
          
          <el-table-column label="报名时间" prop="createdTime" min-width="160">
            <template #default="{ row }">
              {{ row.createdTime || row.enrolledTime || '-' }}
            </template>
          </el-table-column>

          <el-table-column label="学习进度" width="180">
            <template #default="{ row }">
              <el-progress 
                :percentage="Number(((row.progressRate || 0) * 100).toFixed(0))" 
                :status="row.status === 'completed' ? 'success' : ''"
              />
            </template>
          </el-table-column>
        </el-table>
      </el-collapse-item>
    </el-collapse>
  </el-card>
</template>

<style scoped>
:deep(.el-collapse-item__header) {
  font-size: 16px;
  padding-left: 10px;
}
:deep(.el-collapse-item__content) {
  padding-bottom: 10px;
}
</style>
