<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getLearningProgress, getMyEnrolledCourses } from '@/api/student'
import type { LearningProgress, UserCourse } from '@/types'

const loading = ref(false)
const myCourses = ref<UserCourse[]>([])
const selectedCourseId = ref<number | null>(null)
const progressLoading = ref(false)
const progressList = ref<LearningProgress[]>([])

const courseOptions = computed(() =>
  myCourses.value
    .map((x) => ({ id: x.course?.id, name: x.course?.courseName || '-' }))
    .filter((x): x is { id: number; name: string } => typeof x.id === 'number'),
)

const summaryTable = computed(() =>
  myCourses.value.map((x) => ({
    id: x.id,
    courseId: x.course?.id,
    courseName: x.course?.courseName || '-',
    progress: Math.round((x.progressRate || 0) * 100),
    completedChapters: x.completedChapters ?? '-',
    totalChapters: x.totalChapters ?? '-',
    completedMaterials: x.completedMaterials ?? '-',
    totalMaterials: x.totalMaterials ?? '-',
    status: x.status,
  })),
)

async function loadMyCourses() {
  loading.value = true
  try {
    myCourses.value = await getMyEnrolledCourses()
    if (selectedCourseId.value == null && courseOptions.value.length) {
      selectedCourseId.value = courseOptions.value[0].id
      await loadProgress()
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function loadProgress() {
  progressLoading.value = true
  try {
    progressList.value = await getLearningProgress(selectedCourseId.value || undefined)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载学习记录失败')
  } finally {
    progressLoading.value = false
  }
}

onMounted(loadMyCourses)
</script>

<template>
  <el-row :gutter="16">
    <el-col :span="14">
      <el-card style="border-radius:12px" :loading="loading">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div style="font-size:16px;font-weight:600;color:#0f172a">学习总览</div>
          <el-button @click="loadMyCourses">刷新</el-button>
        </div>
        <el-table :data="summaryTable" style="width:100%">
          <el-table-column prop="courseName" label="课程" min-width="220" />
          <el-table-column label="进度" width="220">
            <template #default="{ row }">
              <el-progress :percentage="row.progress" :stroke-width="10" />
            </template>
          </el-table-column>
          <el-table-column label="章节" width="140">
            <template #default="{ row }">{{ row.completedChapters }}/{{ row.totalChapters }}</template>
          </el-table-column>
          <el-table-column label="资料" width="140">
            <template #default="{ row }">{{ row.completedMaterials }}/{{ row.totalMaterials }}</template>
          </el-table-column>
          <el-table-column label="状态" width="120">
            <template #default="{ row }">
              <el-tag :type="row.status === 'completed' ? 'success' : 'info'">
                {{ row.status === 'completed' ? '已完成' : '学习中' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-col>

    <el-col :span="10">
      <el-card style="border-radius:12px" :loading="progressLoading">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div style="font-size:16px;font-weight:600;color:#0f172a">学习记录</div>
          <div style="display:flex;gap:10px;align-items:center">
            <el-select v-model="selectedCourseId" placeholder="选择课程" style="width:240px" @change="loadProgress">
              <el-option v-for="c in courseOptions" :key="c.id" :label="c.name" :value="c.id" />
            </el-select>
            <el-button @click="loadProgress">刷新</el-button>
          </div>
        </div>
        <el-empty v-if="!progressList.length" description="暂无学习记录" />
        <el-timeline v-else>
          <el-timeline-item v-for="p in progressList" :key="p.id" :timestamp="p.lastStudiedTime || p.completedTime || ''">
            <div style="display:flex;flex-direction:column;gap:4px">
              <div style="font-weight:700;color:#0f172a">
                {{ p.chapterName || p.chapter?.chapterName || '' }} {{ p.materialName || p.material?.materialName ? `· ${p.materialName || p.material?.materialName}` : '' }}
              </div>
              <div style="color:#64748b;font-size:12px">
                {{ p.status || '' }} · {{ p.completionPercentage != null ? `${Math.round(p.completionPercentage)}%` : '-' }}
              </div>
            </div>
          </el-timeline-item>
        </el-timeline>
      </el-card>
    </el-col>
  </el-row>
</template>

