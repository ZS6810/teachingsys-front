<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getCoursesByTeacherId } from '@/api/api'
import { getAssignmentsByCourseId, createAssignment, updateAssignment, deleteAssignment } from '@/api/assignment'
import { getAssignmentBanksByAssignmentId, createAssignmentBank, deleteAssignmentBank } from '@/api/assignmentBank'
import { getQuestions, createQuestion, importQuestions } from '@/api/question'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { Course, Assignment, AssignmentBank, QuestionBank } from '@/types'

const router = useRouter()
const courses = ref<Course[]>([])
const selectedCourseId = ref<number | ''>('')
const assignments = ref<Assignment[]>([])
const loading = ref(false)
const dialog = ref(false)
const currentAssignment = ref<Partial<Assignment>>({})

const questionDrawer = ref(false)
const currentAssignmentId = ref<number>()
const currentAssignmentCourseId = ref<number>()
const assignmentQuestions = ref<AssignmentBank[]>([])
const allQuestions = ref<QuestionBank[]>([])
const questionDialog = ref(false)
const currentQuestion = ref<Partial<QuestionBank>>({})

// Import Logic
const importDialog = ref(false)
const importJson = ref('')
const importLoading = ref(false)
const importResult = ref<any>(null)
const exampleJson = `[
  {
    "question_type": "choice",
    "question_text": "示例选择题",
    "difficulty": "easy",
    "score": 5.0,
    "option_a": "选项A",
    "option_b": "选项B",
    "correct_answer": "A",
    "is_multiple": 0
  },
  {
    "question_type": "short_answer",
    "question_text": "示例简答题",
    "score": 10.0,
    "reference_answer": "参考答案",
    "answer_length_limit": 500
  }
]`

function openImportDialog() {
  importJson.value = exampleJson
  importResult.value = null
  importDialog.value = true
}

async function handleImport() {
  if (!importJson.value) return ElMessage.warning('请输入JSON数据')
  let questions = []
  try {
    questions = JSON.parse(importJson.value)
  } catch (e) {
    return ElMessage.error('JSON格式错误，请检查语法')
  }

  if (!Array.isArray(questions)) return ElMessage.error('JSON必须是数组格式 [...]')

  importLoading.value = true
  importResult.value = null
  try {
    const res = await importQuestions({
      courseId: currentAssignmentCourseId.value || (typeof selectedCourseId.value === 'number' ? selectedCourseId.value : undefined),
      assignmentId: currentAssignmentId.value,
      questions
    })
    
    // Check response structure based on doc
    if (res.success) {
       ElMessage.success(res.message || '导入完成')
       importResult.value = res.data
       loadAssignmentQuestions()
       loadAllQuestions()
    } else {
       ElMessage.error(res.message || '导入失败')
       // Even if success is false, there might be data if it's partial failure? 
       // Doc says: success: false if not logged in etc. 
       // If partial success, success might be true but errorCount > 0.
    }
  } catch (e) {
    ElMessage.error('导入请求失败')
    console.error(e)
  } finally {
    importLoading.value = false
  }
}

async function loadCourses() {
  const userId = localStorage.getItem('userId')
  if (!userId) return
  courses.value = await getCoursesByTeacherId(Number(userId))
  // Default to all courses ('')
  selectedCourseId.value = ''
  loadAssignments()
}

async function loadAssignments() {
  loading.value = true
  try {
    if (selectedCourseId.value) {
      // Load for specific course
      assignments.value = await getAssignmentsByCourseId(selectedCourseId.value)
    } else {
      // Load for all courses
      const allAssignments: Assignment[] = []
      for (const course of courses.value) {
        if (!course.id) continue
        const courseAssignments = await getAssignmentsByCourseId(course.id)
        // Manually attach course info if missing (though API might return it)
        courseAssignments.forEach(a => {
          if (!a.course) a.course = course
          // If course object exists but is just ID ref, enhance it? 
          // Assuming we want display name.
          if (a.course && !a.course.courseName) a.course.courseName = course.courseName
        })
        allAssignments.push(...courseAssignments)
      }
      assignments.value = allAssignments
    }
  } catch (e) {
    ElMessage.error('加载作业失败')
  } finally {
    loading.value = false
  }
}

function openDialog(a?: Assignment) {
  currentAssignment.value = a ? { ...a } : {
    title: '', description: '', assignmentType: 'homework',
    totalScore: 100, passingScore: 60, maxAttempts: 1, status: 'draft'
  }
  dialog.value = true
}

async function saveAssignment() {
  if (!currentAssignment.value.title) return ElMessage.warning('请输入标题')
  if (!selectedCourseId.value) return ElMessage.warning('请先在左上角选择具体的课程，或者在发布页面进行操作')
  try {
    const payload = { ...currentAssignment.value, course: { id: selectedCourseId.value } }
    if (currentAssignment.value.id) {
      await updateAssignment(currentAssignment.value.id, payload as any)
    } else {
      await createAssignment(payload as any)
    }
    dialog.value = false
    loadAssignments()
    ElMessage.success('保存成功')
  } catch (e) {
    ElMessage.error('保存失败')
  }
}

async function removeAssignment(id?: number) {
  if (!id) return
  await ElMessageBox.confirm('确认删除？', '警告', { type: 'warning' })
  await deleteAssignment(id)
  loadAssignments()
}

// Question Management
async function openQuestions(a: Assignment) {
  if (!a.id) return
  currentAssignmentId.value = a.id
  currentAssignmentCourseId.value = a.course?.id
  questionDrawer.value = true
  loadAssignmentQuestions()
  loadAllQuestions()
}

async function loadAssignmentQuestions() {
  if (!currentAssignmentId.value) return
  assignmentQuestions.value = await getAssignmentBanksByAssignmentId(currentAssignmentId.value)
}

async function loadAllQuestions() {
  allQuestions.value = await getQuestions()
}

async function addQuestionToAssignment(q: QuestionBank) {
  if (!currentAssignmentId.value || !q.id) return
  try {
    await createAssignmentBank(currentAssignmentId.value, q.id)
    loadAssignmentQuestions()
    ElMessage.success('添加成功')
  } catch (e) {
    ElMessage.error('添加失败')
  }
}

async function removeQuestionFromAssignment(abId?: number) {
  if (!abId) return
  await deleteAssignmentBank(abId)
  loadAssignmentQuestions()
}

function openQuestionDialog() {
  currentQuestion.value = { questionType: 'choice', difficulty: 'medium', score: 5 }
  questionDialog.value = true
}

async function saveQuestion() {
  if (!currentQuestion.value.questionText) return ElMessage.warning('请输入题目')
  try {
    await createQuestion(currentQuestion.value as any)
    questionDialog.value = false
    loadAllQuestions()
    ElMessage.success('创建成功')
  } catch (e) {
    ElMessage.error('创建失败')
  }
}

onMounted(loadCourses)
</script>

<template>
  <el-card>
    <div slot="header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div style="font-size:18px;font-weight:600">作业与考试管理</div>
      <div style="display:flex;gap:12px">
        <el-select v-model="selectedCourseId" placeholder="选择课程" @change="loadAssignments">
          <el-option label="全部课程" :value="''" />
          <el-option v-for="c in courses" :key="c.id" :label="c.courseName" :value="c.id" />
        </el-select>
        <el-button type="primary" @click="router.push('/teacher/assignments/publish')">发布作业/考试</el-button>
      </div>
    </div>

    <el-table :data="assignments" v-loading="loading">
      <el-table-column prop="course.courseName" label="所属课程" min-width="120" sortable />
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="assignmentType" label="类型" width="100">
        <template #default="{ row }">
          <el-tag :type="row.assignmentType === 'exam' ? 'danger' : 'primary'">
            {{ row.assignmentType === 'exam' ? '考试' : '作业' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" />
      <el-table-column prop="deadline" label="截止时间" width="180" />
      <el-table-column label="操作" width="280" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="router.push(`/teacher/assignments/${row.id}/grading`)">评分</el-button>
          <el-button link type="primary" @click="openQuestions(row)">题目管理</el-button>
          <el-button link type="primary" @click="openDialog(row)">编辑</el-button>
          <el-button link type="danger" @click="removeAssignment(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- Assignment Dialog -->
    <el-dialog v-model="dialog" :title="currentAssignment.id ? '编辑' : '创建'">
      <el-form :model="currentAssignment" label-width="100px">
        <el-form-item label="标题" required>
          <el-input v-model="currentAssignment.title" />
        </el-form-item>
        <el-form-item label="类型">
          <el-radio-group v-model="currentAssignment.assignmentType">
            <el-radio label="homework">作业</el-radio>
            <el-radio label="exam">考试</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="currentAssignment.description" type="textarea" />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker v-model="currentAssignment.startTime" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" />
        </el-form-item>
        <el-form-item label="截止时间">
          <el-date-picker v-model="currentAssignment.deadline" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" />
        </el-form-item>
        <el-form-item label="总分">
          <el-input-number v-model="currentAssignment.totalScore" />
        </el-form-item>
        <el-form-item label="及格分">
          <el-input-number v-model="currentAssignment.passingScore" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="currentAssignment.status">
            <el-option label="草稿" value="draft" />
            <el-option label="已发布" value="published" />
            <el-option label="已关闭" value="closed" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog = false">取消</el-button>
        <el-button type="primary" @click="saveAssignment">保存</el-button>
      </template>
    </el-dialog>

    <!-- Questions Drawer -->
    <el-drawer v-model="questionDrawer" title="题目管理" size="60%">
      <div style="margin-bottom:16px;display:flex;justify-content:space-between">
        <div style="font-weight:600">已选题目</div>
        <div>
          <el-button type="success" size="small" @click="openImportDialog">批量导入题目</el-button>
          <el-button type="primary" size="small" @click="openQuestionDialog">新建题目到题库</el-button>
        </div>
      </div>
      
      <el-table :data="assignmentQuestions" style="margin-bottom:24px" border>
        <el-table-column label="题目" min-width="200">
          <template #default="{ row }">
            {{ row.question?.questionText }}
          </template>
        </el-table-column>
        <el-table-column label="分数" width="80">
          <template #default="{ row }">
            {{ row.question?.score }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button link type="danger" @click="removeQuestionFromAssignment(row.id)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="font-weight:600;margin-bottom:12px">题库列表 (点击添加)</div>
      <el-table :data="allQuestions" height="300" border>
        <el-table-column prop="questionText" label="题目" min-width="200" show-overflow-tooltip />
        <el-table-column prop="questionType" label="类型" width="100" />
        <el-table-column prop="score" label="分数" width="80" />
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button link type="primary" @click="addQuestionToAssignment(row)">添加</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-drawer>

    <!-- Create Question Dialog -->
    <el-dialog v-model="questionDialog" title="新建题目">
      <el-form :model="currentQuestion" label-width="80px">
        <el-form-item label="题目内容">
          <el-input v-model="currentQuestion.questionText" type="textarea" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="currentQuestion.questionType">
            <el-option label="选择题" value="choice" />
            <el-option label="简答题" value="short_answer" />
          </el-select>
        </el-form-item>
        <el-form-item label="分数">
          <el-input-number v-model="currentQuestion.score" />
        </el-form-item>
        <el-form-item label="难度">
          <el-select v-model="currentQuestion.difficulty">
            <el-option label="简单" value="easy" />
            <el-option label="中等" value="medium" />
            <el-option label="困难" value="hard" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="questionDialog = false">取消</el-button>
        <el-button type="primary" @click="saveQuestion">保存</el-button>
      </template>
    </el-dialog>

    <!-- Import Dialog -->
    <el-dialog v-model="importDialog" title="批量导入题目" width="50%">
      <el-alert title="请粘贴符合格式的JSON数组" type="info" :closable="false" show-icon style="margin-bottom:12px" />
      <el-input
        v-model="importJson"
        type="textarea"
        :rows="15"
        placeholder="在此粘贴JSON..."
      />
      <div v-if="importResult" style="margin-top:16px; padding: 12px; background: #f0f9eb; border: 1px solid #e1f3d8; border-radius: 4px;">
        <div><strong>导入结果：</strong> {{ importResult.message }}</div>
        <div>成功: {{ importResult.importedCount }} | 失败: {{ importResult.errorCount }}</div>
        <div v-if="importResult.errorDetails" style="margin-top:8px; color: #f56c6c; white-space: pre-wrap;">
           错误详情: {{ importResult.errorDetails }}
        </div>
      </div>
      <template #footer>
        <el-button @click="importDialog = false">关闭</el-button>
        <el-button type="primary" :loading="importLoading" @click="handleImport">执行导入</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>
