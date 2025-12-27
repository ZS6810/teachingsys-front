<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { checkEnrolled, enrollCourse, getChaptersByCourseId, getCourseById, getMaterialsByChapterId } from '@/api/student'
import type { Chapter, Course, CourseMaterial } from '@/types'

type TreeNode = { id: number; label: string; children: TreeNode[] }

const route = useRoute()
const router = useRouter()

const courseId = computed(() => Number(route.params.id))
const loading = ref(false)
const course = ref<Course | null>(null)
const chapters = ref<Chapter[]>([])
const chapterTree = ref<TreeNode[]>([])
const selectedChapterId = ref<number | null>(null)
const materials = ref<CourseMaterial[]>([])
const enrolled = ref(false)
const enrolling = ref(false)

function buildTree(list: Chapter[]) {
  const map = new Map<number, TreeNode>()
  const roots: TreeNode[] = []
  list.forEach((c) => {
    if (typeof c.id !== 'number') return
    map.set(c.id, { id: c.id, label: c.chapterName || `章节${c.id}`, children: [] })
  })
  list.forEach((c) => {
    if (typeof c.id !== 'number') return
    const node = map.get(c.id)!
    const pid = c.parent?.id
    if (typeof pid === 'number' && map.has(pid)) {
      map.get(pid)!.children.push(node)
    } else {
      roots.push(node)
    }
  })
  chapterTree.value = roots
}

async function loadCourse() {
  loading.value = true
  try {
    course.value = await getCourseById(courseId.value)
    chapters.value = await getChaptersByCourseId(courseId.value)
    buildTree(chapters.value)
    enrolled.value = await checkEnrolled(courseId.value).catch(() => false)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function loadMaterials(chapterId: number) {
  selectedChapterId.value = chapterId
  materials.value = []
  try {
    materials.value = await getMaterialsByChapterId(chapterId)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载资料失败')
  }
}

async function onEnroll() {
  if (enrolled.value || enrolling.value) return
  enrolling.value = true
  try {
    await enrollCourse(courseId.value)
    enrolled.value = true
    ElMessage.success('报名成功')
  } catch (e: any) {
    ElMessage.error(e?.message || '报名失败')
  } finally {
    enrolling.value = false
  }
}

onMounted(loadCourse)
</script>

<template>
  <el-skeleton :loading="loading" animated>
    <template #template>
      <el-card style="border-radius:12px;height:210px" />
      <el-row :gutter="16" style="margin-top:16px">
        <el-col :span="7"><el-card style="border-radius:12px;height:420px" /></el-col>
        <el-col :span="17"><el-card style="border-radius:12px;height:420px" /></el-col>
      </el-row>
    </template>
    <template #default>
      <el-card style="border-radius:12px;overflow:hidden">
        <div style="display:flex;gap:16px;align-items:stretch">
          <div style="width:260px;height:160px;background:#0f172a0d;border-radius:12px;overflow:hidden">
            <img v-if="course?.coverImage" :src="course.coverImage" style="width:100%;height:100%;object-fit:cover" />
            <div v-else style="height:100%;display:flex;align-items:center;justify-content:center;color:#64748b">暂无封面</div>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between">
            <div>
              <div style="font-size:20px;font-weight:800;color:#0f172a">{{ course?.courseName || '-' }}</div>
              <div style="margin-top:8px;color:#64748b;line-height:1.6">
                {{ course?.description || '暂无简介' }}
              </div>
              <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
                <el-tag v-if="course?.category" type="info">{{ course.category }}</el-tag>
                <el-tag v-if="course?.level" type="info">{{ course.level }}</el-tag>
                <el-tag v-if="course?.teacherName || course?.teacher?.realName" type="success">
                  {{ course?.teacherName || course?.teacher?.realName }}
                </el-tag>
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px">
              <div style="font-weight:800;color:#0f172a;font-size:18px">
                {{ course?.price != null ? `¥${course.price}` : '免费' }}
              </div>
              <div style="display:flex;gap:10px">
                <el-button @click="router.push('/student/courses')">返回列表</el-button>
                <el-button v-if="enrolled" type="primary" @click="router.push(`/student/learn/${courseId}`)">进入学习</el-button>
                <el-button v-else type="primary" :loading="enrolling" @click="onEnroll">报名课程</el-button>
              </div>
            </div>
          </div>
        </div>
      </el-card>

      <el-row :gutter="16" style="margin-top:16px">
        <el-col :span="7">
          <el-card style="border-radius:12px">
            <div style="font-size:16px;font-weight:600;color:#0f172a;margin-bottom:10px">章节列表</div>
            <el-tree
              :data="chapterTree"
              node-key="id"
              :highlight-current="true"
              default-expand-all
              @node-click="(n: any) => loadMaterials(n.id)"
            />
            <div style="margin-top:12px;color:#64748b;font-size:12px">点击章节查看资料</div>
          </el-card>
        </el-col>
        <el-col :span="17">
          <el-card style="border-radius:12px">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
              <div style="font-size:16px;font-weight:600;color:#0f172a">章节资料</div>
              <el-tag v-if="selectedChapterId" type="info">章节 ID: {{ selectedChapterId }}</el-tag>
            </div>
            <el-empty v-if="!selectedChapterId" description="请先选择左侧章节" />
            <el-table v-else :data="materials" style="width:100%">
              <el-table-column prop="materialName" label="资料名称" min-width="220" />
              <el-table-column prop="materialType" label="类型" width="120" />
              <el-table-column label="访问" width="160">
                <template #default="{ row }">
                  <el-button type="primary" link @click="row.fileUrl && window.open(row.fileUrl, '_blank')">打开</el-button>
                  <el-button type="primary" link @click="row.fileUrl && (location.href = row.fileUrl)">下载</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </template>
  </el-skeleton>
</template>

