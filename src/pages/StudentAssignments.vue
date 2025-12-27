<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getAssignmentsByCourseId, getMyEnrolledCourses, getMySubmissions, submitAssignment } from '@/api/student'
import type { Assignment, AssignmentSubmission, UserCourse } from '@/types'

const loading = ref(false)
const courseLoading = ref(false)
const myCourses = ref<UserCourse[]>([])
const selectedCourseId = ref<number | null>(null)

const assignments = ref<Assignment[]>([])
const submitting = ref(false)
const dialogVisible = ref(false)
const currentAssignment = ref<Assignment | null>(null)
const submitForm = reactive({ content: '' })
const submissions = ref<AssignmentSubmission[]>([])

const courseOptions = computed(() =>
  myCourses.value
    .map((x) => ({ id: x.course?.id, name: x.course?.courseName || '-' }))
    .filter((x): x is { id: number; name: string } => typeof x.id === 'number'),
)

async function loadMyCourses() {
  courseLoading.value = true
  try {
    myCourses.value = await getMyEnrolledCourses()
    if (selectedCourseId.value == null && courseOptions.value.length) {
      selectedCourseId.value = courseOptions.value[0].id
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '加载课程失败')
  } finally {
    courseLoading.value = false
  }
}

async function loadAssignments() {
  if (!selectedCourseId.value) return
  loading.value = true
  try {
    assignments.value = await getAssignmentsByCourseId(selectedCourseId.value)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载作业失败')
  } finally {
    loading.value = false
  }
}

async function loadSubmissions(assignmentId?: number) {
  try {
    submissions.value = await getMySubmissions(assignmentId)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载提交记录失败')
  }
}

function openSubmit(a: Assignment) {
  currentAssignment.value = a
  submitForm.content = ''
  dialogVisible.value = true
  loadSubmissions(a.id)
}

async function doSubmit() {
  if (!currentAssignment.value?.id) return
  submitting.value = true
  try {
    const body: Record<string, string> = { content: submitForm.content }
    await submitAssignment(currentAssignment.value.id, body)
    ElMessage.success('提交成功')
    dialogVisible.value = false
    await loadSubmissions(currentAssignment.value.id)
  } catch (e: any) {
    ElMessage.error(e?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await loadMyCourses()
  await loadAssignments()
})
</script>

<template>
  <el-card style="border-radius:12px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
      <div style="font-size:16px;font-weight:600;color:#0f172a">作业与考试</div>
      <div style="display:flex;gap:10px;align-items:center">
        <el-select v-model="selectedCourseId" placeholder="选择课程" style="width:320px" :loading="courseLoading" @change="loadAssignments">
          <el-option v-for="c in courseOptions" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-button @click="loadAssignments">刷新</el-button>
      </div>
    </div>
  </el-card>

  <el-card style="margin-top:16px;border-radius:12px" :loading="loading">
    <el-table :data="assignments" style="width:100%">
      <el-table-column prop="title" label="标题" min-width="240" />
      <el-table-column label="类型" width="120">
        <template #default="{ row }">
          <el-tag :type="row.assignmentType === 'exam' ? 'warning' : 'info'">
            {{ row.assignmentType === 'exam' ? '考试' : '作业' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="deadline" label="截止时间" width="200" />
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openSubmit(row)">提交/查看</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="dialogVisible" title="提交作业/考试" width="860px">
    <div v-if="currentAssignment" style="display:flex;flex-direction:column;gap:12px">
      <el-alert
        type="info"
        :closable="false"
        :title="currentAssignment.title || '作业'"
        :description="currentAssignment.description || '可在下方输入提交内容（支持粘贴 JSON / 文本），系统将以 { content: ... } 方式提交。'"
      />

      <el-input v-model="submitForm.content" type="textarea" :rows="8" placeholder="请输入提交内容（建议 JSON 或纯文本）" />
      <div style="display:flex;justify-content:flex-end;gap:10px">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="doSubmit">提交</el-button>
      </div>

      <el-divider content-position="left">我的提交记录</el-divider>
      <el-table :data="submissions" style="width:100%">
        <el-table-column prop="attemptNumber" label="次数" width="80" />
        <el-table-column prop="submittedTime" label="提交时间" width="200" />
        <el-table-column prop="status" label="状态" width="120" />
        <el-table-column label="得分" width="120">
          <template #default="{ row }">{{ row.totalScore ?? '-' }}</template>
        </el-table-column>
        <el-table-column prop="teacherFeedback" label="教师反馈" min-width="260" show-overflow-tooltip />
      </el-table>
    </div>
  </el-dialog>
</template>

