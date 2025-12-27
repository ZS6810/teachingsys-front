<script setup lang="ts">
import { ref, onMounted } from 'vue'
import * as echarts from 'echarts'
import { getEnrollmentStatistics, getLearningStatistics } from '@/api/statistics'

const courseId = ref<number | null>(null)
const enrollmentData = ref<any>({})
const learningData = ref<any>({})
const chart1 = ref<HTMLDivElement | null>(null)
const chart2 = ref<HTMLDivElement | null>(null)
function renderCharts() {
  if (chart1.value) {
    const ins = echarts.init(chart1.value)
    const seriesData = Object.entries(enrollmentData.value).map(([k, v]) => ({ name: k, value: v as number }))
    ins.setOption({
      title: { text: '课程报名人数' },
      tooltip: {},
      xAxis: { type: 'category', data: seriesData.map((d) => d.name) },
      yAxis: { type: 'value' },
      series: [{ type: 'bar', data: seriesData.map((d) => d.value) }],
    })
  }
  if (chart2.value) {
    const ins = echarts.init(chart2.value)
    const seriesData = Object.entries(learningData.value).map(([k, v]) => ({ name: k, value: v as number }))
    ins.setOption({
      title: { text: '资料观看分布' },
      tooltip: {},
      series: [{ type: 'pie', data: seriesData }],
    })
  }
}
async function load() {
  const e = await getEnrollmentStatistics(courseId.value || undefined)
  const l = await getLearningStatistics(undefined, courseId.value || undefined)
  enrollmentData.value = e
  learningData.value = l
  renderCharts()
}
onMounted(load)
</script>

<template>
  <el-card>
    <el-form inline>
      <el-form-item label="课程ID">
        <el-input-number v-model="courseId" :min="1" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="load">刷新</el-button>
      </el-form-item>
    </el-form>
    <el-row :gutter="16">
      <el-col :span="12">
        <div ref="chart1" style="height:400px"></div>
      </el-col>
      <el-col :span="12">
        <div ref="chart2" style="height:400px"></div>
      </el-col>
    </el-row>
  </el-card>
</template>

<style scoped>
</style>
