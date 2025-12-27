<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getQuestionBanks } from '@/api/questionBank'
import { getCoursesByTeacherId } from '@/api/api'
import { createAssignment } from '@/api/assignment'
import { createExam } from '@/api/exam'
import { createAssignmentBank } from '@/api/assignmentBank'
import type { QuestionBank, Course, Assignment, Exam } from '@/types'

const router = useRouter()
const activeStep = ref(0)
const loading = ref(false)
const publishing = ref(false)

// Step 1: Questions
const questions = ref<QuestionBank[]>([])
const totalQuestions = ref(0)
const questionPage = ref(1)
const questionSize = ref(10)
const selectedQuestions = ref<QuestionBank[]>([])

// Step 2: Configuration
const form = reactive({
  title: '',
  description: '',
  assignmentType: 'homework', // 'homework' | 'exam'
  startTime: '',
  deadline: '',
  totalScore: 100,
  passingScore: 60,
  maxAttempts: 1,
  // Exam specific
  shuffleQuestions: false,
  showCorrectAnswer: false,
  allowReview: true
})

// Step 3: Course Selection
const courses = ref<Course[]>([])
const selectedCourseId = ref<number>()
const hasCourses = ref(true)

// Loaders
async function loadQuestions() {
  loading.value = true
  try {
    const res = await getQuestionBanks({ page: questionPage.value - 1, size: questionSize.value })
    questions.value = res.content || []
    totalQuestions.value = res.totalElements || 0
  } catch (e) {
    ElMessage.error('加载题库失败')
  } finally {
    loading.value = false
  }
}

async function loadCourses() {
  const userId = localStorage.getItem('userId')
  if (!userId) {
    ElMessage.error('未登录')
    return
  }
  try {
    const res = await getCoursesByTeacherId(Number(userId))
    courses.value = res || []
    if (courses.value.length === 0) {
      hasCourses.value = false
      ElMessageBox.alert('您当前没有任何课程，无法发布作业或考试。', '无法发布', {
        type: 'warning',
        confirmButtonText: '返回',
        callback: () => router.back()
      })
    }
  } catch (e) {
    ElMessage.error('加载课程失败')
  }
}

// Handlers
function handleSelectionChange(val: QuestionBank[]) {
  selectedQuestions.value = val
}

function handlePageChange(page: number) {
  questionPage.value = page
  loadQuestions()
}

function next() {
  if (activeStep.value === 0) {
    if (selectedQuestions.value.length === 0) {
      return ElMessage.warning('请至少选择一道题目')
    }
  } else if (activeStep.value === 1) {
    if (!form.title) return ElMessage.warning('请输入标题')
    if (!form.startTime || !form.deadline) return ElMessage.warning('请设置时间')
  }
  activeStep.value++
}

function prev() {
  activeStep.value--
}

async function submit() {
  if (!selectedCourseId.value) return ElMessage.warning('请选择发布课程')
  
  publishing.value = true
  try {
    // 1. Create Entity
    let assignmentId: number | undefined
    
    const baseAssignment: Assignment = {
      title: form.title,
      description: form.description,
      assignmentType: form.assignmentType as any,
      startTime: form.startTime,
      deadline: form.deadline,
      totalScore: form.totalScore,
      passingScore: form.passingScore,
      maxAttempts: form.maxAttempts,
      status: 'published',
      course: { id: selectedCourseId.value }
    }

    if (form.assignmentType === 'exam') {
      const examBody: Exam = {
        assignment: baseAssignment,
        shuffleQuestions: form.shuffleQuestions,
        showCorrectAnswer: form.showCorrectAnswer,
        allowReview: form.allowReview
      }
      const examRes = await createExam(examBody)
      assignmentId = examRes.assignment?.id
    } else {
      const assignRes = await createAssignment(baseAssignment)
      assignmentId = assignRes.id
    }

    if (!assignmentId) throw new Error('创建失败，未返回ID')

    // 2. Bind Questions
    // Sequential binding to ensure order or just parallel
    // The requirement says "Select from question bank", so we bind them.
    // Assuming createAssignmentBank binds one by one.
    for (const q of selectedQuestions.value) {
      if (q.id) {
        await createAssignmentBank(assignmentId, q.id)
      }
    }

    ElMessage.success('发布成功')
    router.push('/teacher/assignments')
  } catch (e: any) {
    console.error(e)
    ElMessage.error(e.message || '发布失败')
  } finally {
    publishing.value = false
  }
}

onMounted(() => {
  loadCourses()
  loadQuestions()
})
</script>

<template>
  <el-card class="publish-card">
    <template #header>
      <div class="card-header">
        <span class="title">发布作业/考试</span>
        <el-button @click="router.back()">取消</el-button>
      </div>
    </template>

    <el-steps :active="activeStep" finish-status="success" align-center style="margin-bottom: 32px">
      <el-step title="选择题目" description="从题库中挑选" />
      <el-step title="配置参数" description="设置基本信息" />
      <el-step title="选择课程" description="发布到目标班级" />
    </el-steps>

    <!-- Step 1: Select Questions -->
    <div v-show="activeStep === 0">
      <el-table
        :data="questions"
        v-loading="loading"
        @selection-change="handleSelectionChange"
        border
        height="400"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="questionText" label="题目内容" min-width="300" show-overflow-tooltip />
        <el-table-column prop="questionType" label="类型" width="100">
          <template #default="{ row }">
            <el-tag>{{ row.questionType === 'choice' ? '选择题' : '简答题' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="difficulty" label="难度" width="100">
          <template #default="{ row }">
            <el-tag :type="row.difficulty === 'hard' ? 'danger' : row.difficulty === 'medium' ? 'warning' : 'success'">
              {{ row.difficulty }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="score" label="分数" width="80" />
      </el-table>
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="questionPage"
          v-model:page-size="questionSize"
          :total="totalQuestions"
          layout="prev, pager, next"
          @current-change="handlePageChange"
        />
        <div class="selection-info">
          已选: {{ selectedQuestions.length }} 题
        </div>
      </div>
    </div>

    <!-- Step 2: Configuration -->
    <div v-show="activeStep === 1" class="step-content">
      <el-form :model="form" label-width="120px" style="max-width: 600px; margin: 0 auto">
        <el-form-item label="类型">
          <el-radio-group v-model="form.assignmentType">
            <el-radio label="homework">普通作业</el-radio>
            <el-radio label="exam">在线考试</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="标题" required>
          <el-input v-model="form.title" placeholder="请输入标题" />
        </el-form-item>
        
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
        
        <el-form-item label="开始时间" required>
          <el-date-picker 
            v-model="form.startTime" 
            type="datetime" 
            placeholder="选择开始时间" 
            value-format="YYYY-MM-DDTHH:mm:ss" 
            style="width: 100%"
          />
        </el-form-item>
        
        <el-form-item label="截止时间" required>
          <el-date-picker 
            v-model="form.deadline" 
            type="datetime" 
            placeholder="选择截止时间" 
            value-format="YYYY-MM-DDTHH:mm:ss"
            style="width: 100%"
          />
        </el-form-item>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="总分">
              <el-input-number v-model="form.totalScore" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="及格分">
              <el-input-number v-model="form.passingScore" :min="0" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="最大尝试次数">
          <el-input-number v-model="form.maxAttempts" :min="1" />
        </el-form-item>

        <!-- Exam Specific Settings -->
        <template v-if="form.assignmentType === 'exam'">
          <el-divider content-position="left">考试设置</el-divider>
          <el-form-item label="随机题目顺序">
            <el-switch v-model="form.shuffleQuestions" />
          </el-form-item>
          <el-form-item label="显示正确答案">
            <el-switch v-model="form.showCorrectAnswer" />
          </el-form-item>
          <el-form-item label="允许回顾">
            <el-switch v-model="form.allowReview" />
          </el-form-item>
        </template>
      </el-form>
    </div>

    <!-- Step 3: Course Selection -->
    <div v-show="activeStep === 2" class="step-content">
      <div v-if="!hasCourses" class="no-courses">
        无可用课程
      </div>
      <div v-else class="course-grid">
        <div 
          v-for="course in courses" 
          :key="course.id" 
          class="course-item"
          :class="{ active: selectedCourseId === course.id }"
          @click="selectedCourseId = course.id"
        >
          <div class="course-name">{{ course.courseName }}</div>
          <div class="course-info">ID: {{ course.id }}</div>
          <div class="course-info">{{ course.description || '无描述' }}</div>
          <div class="check-mark" v-if="selectedCourseId === course.id">
            ✓
          </div>
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="actions">
      <el-button v-if="activeStep > 0" @click="prev">上一步</el-button>
      <el-button v-if="activeStep < 2" type="primary" @click="next">下一步</el-button>
      <el-button v-if="activeStep === 2" type="success" :loading="publishing" @click="submit" :disabled="!selectedCourseId">
        确认发布
      </el-button>
    </div>
  </el-card>
</template>

<style scoped>
.publish-card {
  min-height: 600px;
  display: flex;
  flex-direction: column;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.title {
  font-size: 18px;
  font-weight: 600;
}
.pagination-container {
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.step-content {
  padding: 24px 0;
}
.actions {
  margin-top: 32px;
  display: flex;
  justify-content: center;
  gap: 16px;
}
.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}
.course-item {
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}
.course-item:hover {
  border-color: #94a3b8;
}
.course-item.active {
  border-color: #2563eb;
  background-color: #eff6ff;
}
.course-name {
  font-weight: 600;
  font-size: 16px;
  margin-bottom: 8px;
}
.course-info {
  font-size: 12px;
  color: #64748b;
}
.check-mark {
  position: absolute;
  top: 8px;
  right: 8px;
  color: #2563eb;
  font-weight: bold;
}
</style>
