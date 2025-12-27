<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { getCoursesByTeacherId } from '@/api/api'
import { getAssignmentsByCourseId } from '@/api/assignment'
import { getEnrolledStudents, getAssignmentSubmissions, gradeSubmission } from '@/api/teacher'
import { ElMessage } from 'element-plus'
import type { Course, UserCourse, Assignment, AssignmentSubmission } from '@/types'

const courses = ref<Course[]>([])
const selectedCourseId = ref<number>()
const activeTab = ref('students')
const students = ref<UserCourse[]>([])
const assignments = ref<Assignment[]>([])
const selectedAssignmentId = ref<number>()
const submissions = ref<AssignmentSubmission[]>([])
const loading = ref(false)

const gradeDialog = ref(false)
const currentSubmission = ref<AssignmentSubmission>()
const gradeForm = ref({ score: 0, feedback: '' })

async function loadCourses() {
  const userId = localStorage.getItem('userId')
  if (!userId) return
  courses.value = await getCoursesByTeacherId(Number(userId))
  if (courses.value.length) {
    selectedCourseId.value = courses.value[0].id
    loadData()
  }
}

function loadData() {
  if (activeTab.value === 'students') loadStudents()
  else loadAssignments()
}

watch(selectedCourseId, loadData)
watch(activeTab, loadData)

async function loadStudents() {
  if (!selectedCourseId.value) return
  loading.value = true
  try {
    students.value = await getEnrolledStudents(selectedCourseId.value)
  } catch (e) {
    ElMessage.error('加载学生列表失败')
  } finally {
    loading.value = false
  }
}

async function loadAssignments() {
  if (!selectedCourseId.value) return
  try {
    assignments.value = await getAssignmentsByCourseId(selectedCourseId.value)
    if (assignments.value.length) {
      if (!selectedAssignmentId.value || !assignments.value.find(a => a.id === selectedAssignmentId.value)) {
        selectedAssignmentId.value = assignments.value[0].id
      }
      loadSubmissions()
    } else {
      submissions.value = []
    }
  } catch (e) {
    ElMessage.error('加载作业失败')
  }
}

async function loadSubmissions() {
  if (!selectedAssignmentId.value) return
  loading.value = true
  try {
    submissions.value = await getAssignmentSubmissions(selectedAssignmentId.value)
  } catch (e) {
    ElMessage.error('加载提交记录失败')
  } finally {
    loading.value = false
  }
}

function openGrade(sub: AssignmentSubmission) {
  currentSubmission.value = sub
  gradeForm.value = { score: sub.totalScore || 0, feedback: sub.teacherFeedback || '' }
  gradeDialog.value = true
}

async function submitGrade() {
  if (!currentSubmission.value?.id) return
  try {
    await gradeSubmission(currentSubmission.value.id, gradeForm.value)
    gradeDialog.value = false
    loadSubmissions()
    ElMessage.success('批改成功')
  } catch (e) {
    ElMessage.error('批改失败')
  }
}

onMounted(loadCourses)
</script>

<template>
  <el-card>
    <div slot="header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div style="font-size:18px;font-weight:600">学生与成绩管理</div>
      <el-select v-model="selectedCourseId" placeholder="选择课程" style="width:240px">
        <el-option v-for="c in courses" :key="c.id" :label="c.courseName" :value="c.id" />
      </el-select>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="学生列表" name="students">
        <el-table :data="students" v-loading="loading">
          <el-table-column label="姓名" prop="user.realName">
            <template #default="{ row }">{{ row.user?.realName || row.user?.username }}</template>
          </el-table-column>
          <el-table-column label="学号/用户名" prop="user.username" />
          <el-table-column label="报名时间" prop="enrolledTime" />
          <el-table-column label="学习进度">
            <template #default="{ row }">
              <el-progress :percentage="Number((row.progressRate || 0).toFixed(1))" />
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="作业批改" name="grading">
        <div style="margin-bottom:16px">
          <span style="margin-right:12px">选择作业:</span>
          <el-select v-model="selectedAssignmentId" @change="loadSubmissions" placeholder="请选择作业">
            <el-option v-for="a in assignments" :key="a.id" :label="a.title" :value="a.id" />
          </el-select>
        </div>
        
        <el-table :data="submissions" v-loading="loading">
          <el-table-column label="学生" prop="student.realName">
             <template #default="{ row }">{{ row.student?.realName || row.student?.username }}</template>
          </el-table-column>
          <el-table-column label="提交时间" prop="submittedTime" />
          <el-table-column label="状态" prop="status">
            <template #default="{ row }">
              <el-tag :type="row.status === 'graded' ? 'success' : 'warning'">
                {{ row.status === 'graded' ? '已批改' : '待批改' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="分数" prop="totalScore" />
          <el-table-column label="操作" width="120">
            <template #default="{ row }">
              <el-button link type="primary" @click="openGrade(row)">批改</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="gradeDialog" title="作业批改" width="500px">
      <div style="margin-bottom:16px" v-if="currentSubmission?.submissionData">
        <div style="font-weight:600;margin-bottom:8px">提交内容:</div>
        <div style="background:#f8fafc;padding:12px;border-radius:4px;white-space:pre-wrap">{{ currentSubmission.submissionData }}</div>
      </div>
      <el-form :model="gradeForm" label-width="60px">
        <el-form-item label="评分">
          <el-input-number v-model="gradeForm.score" :min="0" :max="100" />
        </el-form-item>
        <el-form-item label="评语">
          <el-input v-model="gradeForm.feedback" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="gradeDialog = false">取消</el-button>
        <el-button type="primary" @click="submitGrade">提交成绩</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>
