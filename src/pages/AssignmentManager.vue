<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getQuestionBanks } from '@/api/questionBank'
import { createAssignmentBank } from '@/api/assignmentBank'
import type { QuestionBank, ResponseEntityPageQuestionBank } from '@/types'

const tableData = ref<QuestionBank[]>([])
const loading = ref(false)
const selected = ref<QuestionBank[]>([])
const filterType = ref<string>('')
const assignmentId = ref<number | null>(null)
async function load() {
  loading.value = true
  try {
    const page = (await getQuestionBanks()) as ResponseEntityPageQuestionBank
    tableData.value = page.content || []
  } finally {
    loading.value = false
  }
}
function onSelectionChange(rows: QuestionBank[]) {
  selected.value = rows
}
async function bindToAssignment() {
  if (!assignmentId.value || selected.value.length === 0) return
  loading.value = true
  try {
    for (const q of selected.value) {
      await createAssignmentBank(assignmentId.value, q.id as number)
    }
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <el-card>
    <el-form inline>
      <el-form-item label="题型">
        <el-select v-model="filterType" style="width:200px" placeholder="全部">
          <el-option label="全部" value="" />
          <el-option label="选择题" value="choice" />
          <el-option label="简答题" value="short_answer" />
        </el-select>
      </el-form-item>
      <el-form-item label="作业ID">
        <el-input-number v-model="assignmentId" :min="1" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="bindToAssignment">作业组卷</el-button>
      </el-form-item>
    </el-form>
    <el-table :data="tableData.filter(d => !filterType || d.questionType === filterType)" style="width: 100%" @selection-change="onSelectionChange" :loading="loading">
      <el-table-column type="selection" width="55" />
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="questionType" label="类型" width="120" />
      <el-table-column prop="score" label="分值" width="100" />
      <el-table-column prop="difficulty" label="难度" width="120" />
      <el-table-column prop="questionText" label="题目" />
    </el-table>
  </el-card>
</template>

<style scoped>
</style>
