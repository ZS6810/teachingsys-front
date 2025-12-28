<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAssignmentBanksByAssignmentId } from '@/api/assignmentBank'
import { submitAssignment } from '@/api/student'
import { getChoiceQuestionByQuestionId } from '@/api/question'
import type { ListAssignmentBank, ChoiceQuestion } from '@/types'

const route = useRoute()
const router = useRouter()
const assignmentId = Number(route.params.id)

const loading = ref(false)
const submitting = ref(false)
const questions = ref<ListAssignmentBank[]>([])
const choiceDetails = ref<Record<number, ChoiceQuestion>>({})
const currentIndex = ref(0)
const answers = ref<Record<number, string>>({})

const currentAssignmentBank = computed(() => questions.value[currentIndex.value])
const currentQuestion = computed(() => currentAssignmentBank.value?.question)
const currentChoiceDetail = computed(() => {
  const qid = currentQuestion.value?.id
  return qid ? choiceDetails.value[qid] : null
})

const progress = computed(() => {
  if (questions.value.length === 0) return 0
  return Math.round(((currentIndex.value + 1) / questions.value.length) * 100)
})

async function loadQuestions() {
  console.log('[StudentAssignmentTake] Start loading questions, assignmentId:', assignmentId)
  loading.value = true
  
  // Safety timeout to prevent infinite spinning
  const timeout = setTimeout(() => {
    if (loading.value) {
      console.warn('[StudentAssignmentTake] Loading timed out')
      loading.value = false
      ElMessage.warning('加载超时，请刷新重试')
    }
  }, 10000)

  try {
    const res = await getAssignmentBanksByAssignmentId(assignmentId)
    console.log('[StudentAssignmentTake] getAssignmentBanks response:', res)
    
    // Handle potential non-array response (e.g., Page object)
    const list = Array.isArray(res) ? res : (res as any)?.content || []
    questions.value = list
    console.log('[StudentAssignmentTake] Questions list:', list)
    
    if (questions.value.length === 0) {
      console.log('[StudentAssignmentTake] No questions found')
      return
    }

    // Fetch details for choice questions in parallel
    const promises = questions.value
      .filter(q => q.question?.questionType === 'choice' && q.question.id)
      .map(async (q) => {
        try {
          if (!q.question?.id) return
          console.log('[StudentAssignmentTake] Fetching detail for question:', q.question.id)
          const detail = await getChoiceQuestionByQuestionId(q.question.id)
          choiceDetails.value[q.question.id] = detail
        } catch (e) {
          console.error('Failed to load choice detail for question', q.question?.id, e)
        }
      })
    
    if (promises.length > 0) {
      console.log(`[StudentAssignmentTake] Waiting for ${promises.length} detail requests`)
      await Promise.all(promises)
      console.log('[StudentAssignmentTake] All detail requests finished')
    }
  } catch (e: any) {
    console.error('[StudentAssignmentTake] Error loading questions:', e)
    ElMessage.error(e?.message || '加载题目失败')
  } finally {
    console.log('[StudentAssignmentTake] Finally block reached, setting loading = false')
    clearTimeout(timeout)
    loading.value = false
  }
}

function next() {
  if (currentIndex.value < questions.value.length - 1) {
    currentIndex.value++
  }
}

function prev() {
  if (currentIndex.value > 0) {
    currentIndex.value--
  }
}

async function submit() {
  try {
    await ElMessageBox.confirm('确认提交作业吗？提交后不可修改。', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    submitting.value = true
    
    // 构造提交内容，将答案序列化为 JSON
    const content = JSON.stringify(answers.value)
    
    // Retry logic
    let retries = 3
    let success = false
    while (retries > 0 && !success) {
      try {
        await submitAssignment(assignmentId, { content })
        success = true
      } catch (e) {
        retries--
        if (retries === 0) throw e
        console.warn(`Submission failed, retrying... (${retries} attempts left)`)
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }

    ElMessage.success('提交成功')
    router.push('/student/assignments')
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e?.message || '提交失败，请重试')
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  if (!assignmentId) {
    ElMessage.error('无效的作业ID')
    router.push('/student/assignments')
    return
  }
  loadQuestions()
})
</script>

<template>
  <div class="assignment-take">
    <el-card v-loading="loading">
      <template #header>
        <div class="header">
          <div class="header-left">
            <el-button link @click="router.back()">返回</el-button>
            <span class="title">正在进行作业/考试</span>
          </div>
          <el-progress :percentage="progress" style="width: 200px" />
        </div>
      </template>

      <div v-if="questions.length > 0" class="question-container">
        <div class="question-header">
          <span class="index">第 {{ currentIndex + 1 }} / {{ questions.length }} 题</span>
          <span class="type-tag">
            {{ currentQuestion?.questionType === 'choice' ? '选择题' : '简答题' }}
          </span>
          <span class="score">({{ currentAssignmentBank?.question?.score || currentAssignmentBank?.score }} 分)</span>
        </div>

        <div class="question-content">
          <pre class="question-text">{{ currentQuestion?.questionText }}</pre>
        </div>

        <div class="answer-area">
          <div v-if="currentQuestion?.questionType === 'choice'">
            <div class="choice-label">请选择答案：</div>
            <el-radio-group v-model="answers[currentQuestion?.id!]" class="choice-group">
              <el-radio label="A" size="large" border>
                A. {{ currentChoiceDetail?.optionA || '选项 A' }}
              </el-radio>
              <el-radio label="B" size="large" border>
                B. {{ currentChoiceDetail?.optionB || '选项 B' }}
              </el-radio>
              <el-radio label="C" size="large" border>
                C. {{ currentChoiceDetail?.optionC || '选项 C' }}
              </el-radio>
              <el-radio label="D" size="large" border>
                D. {{ currentChoiceDetail?.optionD || '选项 D' }}
              </el-radio>
            </el-radio-group>
          </div>
          <div v-else>
            <div class="choice-label">请输入答案：</div>
            <el-input
              v-model="answers[currentQuestion?.id!]"
              type="textarea"
              :rows="8"
              placeholder="在这里输入你的答案..."
            />
          </div>
        </div>

        <div class="actions">
          <el-button @click="prev" :disabled="currentIndex === 0">上一题</el-button>
          
          <div class="right-actions">
            <el-button 
              v-if="currentIndex < questions.length - 1" 
              type="primary" 
              @click="next"
            >
              下一题
            </el-button>
            <el-button 
              v-else 
              type="success" 
              :loading="submitting" 
              @click="submit"
            >
              提交作业
            </el-button>
          </div>
        </div>
      </div>
      
      <el-empty v-else description="暂无题目" />
    </el-card>
  </div>
</template>

<style scoped>
.assignment-take {
  max-width: 900px;
  margin: 0 auto;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.title {
  font-weight: 600;
  font-size: 16px;
}
.question-container {
  padding: 10px 0;
  min-height: 400px;
  display: flex;
  flex-direction: column;
}
.question-header {
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.index {
  font-weight: bold;
  font-size: 18px;
}
.type-tag {
  background: #ecf5ff;
  color: #409eff;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 13px;
}
.score {
  color: #666;
  font-size: 14px;
}
.question-content {
  margin-bottom: 30px;
  padding: 20px;
  background-color: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}
.question-text {
  font-family: inherit;
  font-size: 16px;
  line-height: 1.6;
  white-space: pre-wrap;
  margin: 0;
  color: #1e293b;
}
.answer-area {
  margin-bottom: 40px;
  padding: 0 10px;
}
.choice-label {
  margin-bottom: 12px;
  color: #64748b;
  font-size: 14px;
}
.choice-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: flex-start;
}
:deep(.el-radio) {
  margin-right: 0;
  width: 100%;
  max-width: 400px;
}
.actions {
  display: flex;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 20px;
  border-top: 1px solid #f1f5f9;
}
</style>
