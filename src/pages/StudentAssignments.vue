<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { getAssignmentsByCourseId, getMyEnrolledCourses, getMySubmissions } from '@/api/student'
import type { Assignment, AssignmentSubmission, UserCourse } from '@/types'

const router = useRouter()
const loading = ref(false)
const courseLoading = ref(false)
const myCourses = ref<UserCourse[]>([])
const selectedCourseId = ref<number | null>(null)

const assignments = ref<Assignment[]>([])
const dialogVisible = ref(false)
const currentAssignment = ref<Assignment | null>(null)
const submissions = ref<AssignmentSubmission[]>([])
const allMySubmissions = ref<AssignmentSubmission[]>([])

const filterStatus = ref<'all' | 'submitted' | 'unsubmitted'>('all')
const filterType = ref<'all' | 'homework' | 'exam'>('all')

const courseOptions = computed(() =>
  myCourses.value
    .map((x) => ({ id: x.course?.id, name: x.course?.courseName || '-' }))
    .filter((x): x is { id: number; name: string } => typeof x.id === 'number'),
)

const filteredAssignments = computed(() => {
  let res = assignments.value

  // Filter by Type
  if (filterType.value !== 'all') {
    res = res.filter(a => a.assignmentType === filterType.value)
  }

  // Filter by Status
  if (filterStatus.value !== 'all') {
    res = res.filter(a => {
      const sub = allMySubmissions.value.find(s => s.assignment?.id === a.id)
      const isSubmitted = !!sub && sub.status !== 'returned' // Assuming 'returned' implies resubmit? Or just submitted.
      // Let's assume presence in submissions list means at least one attempt.
      // But we should check if the latest one is submitted.
      // Simply checking existence for now.
      return filterStatus.value === 'submitted' ? !!sub : !sub
    })
  }

  return res
})

function getSubmissionStatus(assignmentId?: number) {
  const sub = allMySubmissions.value.find(s => s.assignment?.id === assignmentId)
  return sub ? '已提交' : '未提交'
}

function getLastSubmitTime(assignmentId?: number) {
  const sub = allMySubmissions.value.find(s => s.assignment?.id === assignmentId)
  return sub?.submittedTime || '-'
}

function getAttemptsUsed(assignmentId?: number) {
  if (!assignmentId) return 0
  return allMySubmissions.value.filter(s => s.assignment?.id === assignmentId).length
}

function canTakeAssignment(a: Assignment) {
  if (a.status === 'closed') return false
  const used = getAttemptsUsed(a.id)
  const max = a.maxAttempts || 1
  return used < max
}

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
    const [as, subs] = await Promise.all([
      getAssignmentsByCourseId(selectedCourseId.value),
      getMySubmissions()
    ])
    assignments.value = as
    allMySubmissions.value = subs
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

function viewSubmissions(a: Assignment) {
  currentAssignment.value = a
  dialogVisible.value = true
  loadSubmissions(a.id)
}

function startAssignment(a: Assignment) {
  router.push(`/student/assignments/${a.id}/take`)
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
        <el-select v-model="filterStatus" placeholder="状态筛选" style="width:120px">
          <el-option label="全部状态" value="all" />
          <el-option label="已提交" value="submitted" />
          <el-option label="未提交" value="unsubmitted" />
        </el-select>
        <el-select v-model="filterType" placeholder="类型筛选" style="width:120px">
          <el-option label="全部类型" value="all" />
          <el-option label="作业" value="homework" />
          <el-option label="考试" value="exam" />
        </el-select>
        <el-select v-model="selectedCourseId" placeholder="选择课程" style="width:240px" :loading="courseLoading" @change="loadAssignments">
          <el-option v-for="c in courseOptions" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-button @click="loadAssignments">刷新</el-button>
      </div>
    </div>
  </el-card>

  <el-card style="margin-top:16px;border-radius:12px" :loading="loading">
    <el-table :data="filteredAssignments" style="width:100%">
      <el-table-column prop="title" label="标题" min-width="200" />
      <el-table-column label="类型" width="100">
        <template #default="{ row }">
          <el-tag :type="row.assignmentType === 'exam' ? 'warning' : 'info'">
            {{ row.assignmentType === 'exam' ? '考试' : '作业' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getSubmissionStatus(row.id) === '已提交' ? 'success' : 'info'" effect="plain">
            {{ getSubmissionStatus(row.id) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="最后提交时间" width="180">
        <template #default="{ row }">
          {{ getLastSubmitTime(row.id) }}
        </template>
      </el-table-column>
      <el-table-column prop="deadline" label="截止时间" width="180" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button 
            type="primary" 
            link 
            :disabled="!canTakeAssignment(row)" 
            @click="startAssignment(row)"
          >
            {{ canTakeAssignment(row) ? '开始作答' : '次数已满' }}
          </el-button>
          <el-button type="info" link @click="viewSubmissions(row)">记录</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="dialogVisible" title="提交记录" width="860px">
    <div v-if="currentAssignment" style="display:flex;flex-direction:column;gap:12px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="font-weight:600;font-size:16px">{{ currentAssignment.title }}</div>
        <el-button 
          type="primary" 
          size="small" 
          :disabled="!canTakeAssignment(currentAssignment)" 
          @click="startAssignment(currentAssignment); dialogVisible = false"
        >
          再次作答
        </el-button>
      </div>

      <el-table :data="submissions" style="width:100%" empty-text="暂无提交记录">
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
