<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getRecommendations } from '@/api/recommendation'
import type { GraphCourseRecommendationDto } from '@/types'

const router = useRouter()
const recommendations = ref<GraphCourseRecommendationDto[]>([])
const loading = ref(false)

onMounted(async () => {
  const userId = localStorage.getItem('userId')
  if (userId) {
    loading.value = true
    try {
      recommendations.value = await getRecommendations(Number(userId))
    } catch (e) {
      console.error('Failed to fetch recommendations', e)
    } finally {
      loading.value = false
    }
  }
})

function viewCourse(id: number) {
  router.push(`/student/course/${id}`)
}
</script>

<template>
  <div class="recommendations-page">
    <div style="margin-bottom: 20px;">
      <h2 style="font-weight: 600; color: #1e293b;">猜你喜欢</h2>
      <p style="color: #64748b; font-size: 14px;">根据您的学习兴趣为您推荐的课程</p>
    </div>
    
    <el-card v-loading="loading" shadow="hover">
      <div v-if="recommendations.length === 0 && !loading" class="empty-state">
        <el-empty description="暂无推荐课程，多选几门课试试吧！" />
      </div>
      <el-table v-else :data="recommendations" stripe style="width: 100%">
        <el-table-column prop="name" label="课程名称">
          <template #default="scope">
            <span style="font-weight: 500;">{{ scope.row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="frequency" label="推荐指数">
           <template #default="scope">
            <el-tag type="danger" effect="plain">
              🔥 热度: {{ scope.row.frequency }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="right">
          <template #default="scope">
            <el-button type="primary" size="small" @click="viewCourse(scope.row.id)">查看课程</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.recommendations-page {
  max-width: 1000px;
  margin: 0 auto;
}
</style>
