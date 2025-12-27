<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import { getEnrollmentStatistics, getRevenueStatistics, getLearningStatistics } from '@/api/statistics'

const courseId = ref<number | null>(null)
const startDate = ref<string>('')
const endDate = ref<string>('')
const enrollmentData = ref<Record<string, number>>({})
const revenueData = ref<Record<string, number>>({})
const learningData = ref<Record<string, number>>({})
const chart1 = ref<HTMLDivElement | null>(null)
const chart2 = ref<HTMLDivElement | null>(null)
const chart3 = ref<HTMLDivElement | null>(null)

function renderEnrollment() {
  if (!chart1.value) return
  const ins = echarts.init(chart1.value)
  const pairs = Object.entries(enrollmentData.value)
  ins.setOption({
    title: { text: '课程报名统计' },
    tooltip: {},
    xAxis: { type: 'category', data: pairs.map(([k]) => k) },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: pairs.map(([, v]) => v) }],
  })
}
function renderRevenue() {
  if (!chart2.value) return
  const ins = echarts.init(chart2.value)
  const pairs = Object.entries(revenueData.value)
  ins.setOption({
    title: { text: '收入统计' },
    tooltip: {},
    xAxis: { type: 'category', data: pairs.map(([k]) => k) },
    yAxis: { type: 'value' },
    series: [{ type: 'line', data: pairs.map(([, v]) => v) }],
  })
}
function renderLearning() {
  if (!chart3.value) return
  const ins = echarts.init(chart3.value)
  const pairs = Object.entries(learningData.value)
  ins.setOption({
    title: { text: '学生活跃度（资料学习）' },
    tooltip: {},
    series: [{ type: 'pie', data: pairs.map(([k, v]) => ({ name: k, value: v })) }],
  })
}

async function load() {
  try {
    const e = await getEnrollmentStatistics(courseId.value || undefined)
    const r = await getRevenueStatistics(courseId.value || undefined, startDate.value || undefined, endDate.value || undefined)
    const l = await getLearningStatistics(undefined, courseId.value || undefined)
    enrollmentData.value = e as any
    revenueData.value = r as any
    learningData.value = l as any
    renderEnrollment()
    renderRevenue()
    renderLearning()
  } catch (e: any) {
    ElMessage.error(e?.message || '加载统计失败')
  }
}

onMounted(load)
watch([courseId, startDate, endDate], load)
</script>

<template>
  <el-card style="border-radius:12px">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <div style="font-size:16px;font-weight:700;color:#0f172a">统计报表</div>
      <div style="display:flex;gap:8px;align-items:center">
        <el-input-number v-model="courseId" :min="1" placeholder="课程ID" />
        <el-date-picker v-model="startDate" type="date" placeholder="开始日期" style="width:160px" />
        <el-date-picker v-model="endDate" type="date" placeholder="结束日期" style="width:160px" />
        <el-button type="primary" @click="load">刷新</el-button>
      </div>
    </div>
    <el-row :gutter="16">
      <el-col :span="12">
        <div ref="chart1" style="height:360px"></div>
      </el-col>
      <el-col :span="12">
        <div ref="chart2" style="height:360px"></div>
      </el-col>
      <el-col :span="24" style="margin-top:16px">
        <div ref="chart3" style="height:360px"></div>
      </el-col>
    </el-row>
  </el-card>
</template>

