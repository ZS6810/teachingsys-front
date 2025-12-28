<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getAssignmentSubmissions, gradeSubmission, getSubmissionDetail } from '@/api/teacher'
import type { AssignmentSubmission } from '@/types'

const route = useRoute()
const router = useRouter()
const assignmentId = Number(route.params.id)

const loading = ref(false)
const submissions = ref<AssignmentSubmission[]>([])
const gradingDialog = ref(false)
const currentSubmission = ref<AssignmentSubmission | null>(null)
const gradeForm = ref({ totalScore: 0, feedback: '' })
const submissionDetail = ref<any>(null)
const detailLoading = ref(false)

async function loadSubmissions() {
  if (!assignmentId) return
  loading.value = true
  try {
    submissions.value = await getAssignmentSubmissions(assignmentId)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载提交记录失败')
  } finally {
    loading.value = false
  }
}

async function openGrading(sub: AssignmentSubmission) {
  currentSubmission.value = sub
  gradeForm.value = {
    totalScore: sub.totalScore || 0,
    feedback: sub.teacherFeedback || ''
  }
  gradingDialog.value = true
  
  if (sub.id) {
    detailLoading.value = true
    try {
      submissionDetail.value = await getSubmissionDetail(sub.id)
    } catch (e) {
      console.error(e)
      ElMessage.error('加载详情失败')
    } finally {
      detailLoading.value = false
    }
  }
}

async function submitGrade() {
  if (!currentSubmission.value?.id) return
  try {
    await gradeSubmission(currentSubmission.value.id, gradeForm.value)
    ElMessage.success('评分成功')
    gradingDialog.value = false
    loadSubmissions()
  } catch (e: any) {
    ElMessage.error(e?.message || '评分失败')
  }
}

onMounted(() => {
  if (!assignmentId) {
    ElMessage.error('无效的作业ID')
    router.push('/teacher/assignments')
    return
  }
  loadSubmissions()
})
</script>

<template>
  <el-card>
    <div slot="header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div style="font-size:18px;font-weight:600">
        <el-button link @click="router.back()">返回</el-button>
        作业评分 (ID: {{ assignmentId }})
      </div>
      <el-button @click="loadSubmissions">刷新</el-button>
    </div>

    <el-table :data="submissions" v-loading="loading">
      <el-table-column label="学生" width="120">
        <template #default="{ row }">
          {{ row.student?.realName || row.student?.username }}
        </template>
      </el-table-column>
      <el-table-column prop="submittedTime" label="提交时间" width="180" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'graded' ? 'success' : 'warning'">
            {{ row.status === 'graded' ? '已评分' : '待评分' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="totalScore" label="得分" width="100" />
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="openGrading(row)">评分</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="gradingDialog" title="批改作业" width="800px">
      <div v-if="currentSubmission" style="margin-bottom:20px" v-loading="detailLoading">
        <div style="font-weight:bold;margin-bottom:10px">提交详情：</div>
        <el-scrollbar max-height="400px" style="border:1px solid #eee;padding:15px;border-radius:4px">
          <div v-if="submissionDetail && submissionDetail.questions && submissionDetail.questions.length">
            <div v-for="(q, index) in submissionDetail.questions" :key="index" style="margin-bottom:20px;border-bottom:1px dashed #eee;padding-bottom:15px">
              <div style="font-weight:600;margin-bottom:5px">
                <el-tag size="small" style="margin-right:5px">{{ q.questionType === 'choice' ? '选择题' : '简答题' }}</el-tag>
                第 {{ index + 1 }} 题 ({{ q.score }}分)
              </div>
              <div style="margin-bottom:8px;white-space:pre-wrap">{{ q.questionText }}</div>
              
              <div v-if="q.questionType === 'choice'" style="margin-left:10px;color:#555">
                <div v-if="q.optionA">A. {{ q.optionA }}</div>
                <div v-if="q.optionB">B. {{ q.optionB }}</div>
                <div v-if="q.optionC">C. {{ q.optionC }}</div>
                <div v-if="q.optionD">D. {{ q.optionD }}</div>
              </div>

              <div style="margin-top:10px;padding:8px;background:#f9f9f9;border-radius:4px">
                <div><span style="font-weight:600">学生答案：</span>{{ q.studentAnswer || '(未作答)' }}</div>
                <div style="margin-top:4px;color:#16a34a"><span style="font-weight:600">参考答案：</span>{{ q.correctAnswer }}</div>
                <div v-if="q.explanation" style="margin-top:4px;color:#666;font-size:12px">解析：{{ q.explanation }}</div>
              </div>
            </div>
          </div>
          <div v-else style="color:#999;text-align:center;padding:20px">暂无详细题目信息</div>
        </el-scrollbar>
      </div>

      <el-form :model="gradeForm" label-width="80px">
        <el-form-item label="总评分">
          <el-input-number v-model="gradeForm.totalScore" :min="0" :max="100" />
        </el-form-item>
        <el-form-item label="评语">
          <el-input v-model="gradeForm.feedback" type="textarea" :rows="4" placeholder="请输入评语..." />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="gradingDialog = false">取消</el-button>
        <el-button type="primary" @click="submitGrade">提交评分</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>
