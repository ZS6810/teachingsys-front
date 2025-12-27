<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getChaptersByCourseId, getCourseById, getMaterialsByChapterId, updateMaterialProgress } from '@/api/student'
import type { Chapter, Course, CourseMaterial } from '@/types'

type TreeNode = { id: number; label: string; children: TreeNode[] }

const route = useRoute()
const router = useRouter()

const courseId = computed(() => Number(route.params.courseId))
const loading = ref(false)
const course = ref<Course | null>(null)
const chapters = ref<Chapter[]>([])
const chapterTree = ref<TreeNode[]>([])
const selectedChapterId = ref<number | null>(null)
const materials = ref<CourseMaterial[]>([])
const selectedMaterial = ref<CourseMaterial | null>(null)
const marking = ref(false)

function formatUrl(url?: string) {
  if (!url) return ''
  if (url.startsWith('http') || url.startsWith('//')) return url
  // Replace backslashes with forward slashes for Windows paths compatibility
  let cleanUrl = url.replace(/\\/g, '/')
  // Ensure it starts with / if it's a relative path
  if (!cleanUrl.startsWith('/')) {
    cleanUrl = '/' + cleanUrl
  }
  return cleanUrl
}

function downloadFile(url?: string, name?: string) {
  if (!url) return
  const finalUrl = formatUrl(url)
  const link = document.createElement('a')
  link.href = finalUrl
  link.target = '_blank'
  link.download = name || finalUrl.split('/').pop() || 'download'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function buildTree(list: Chapter[]) {
  const map = new Map<number, TreeNode>()
  const roots: TreeNode[] = []
  
  // Initialize map
  list.forEach((c) => {
    const id = Number(c.id)
    if (!id) return
    map.set(id, { 
      id: id, 
      label: c.chapterName || `章节${id}`, 
      children: [] 
    })
  })

  // Build tree
  list.forEach((c) => {
    const id = Number(c.id)
    if (!id) return
    const node = map.get(id)!
    
    // Check if parent exists and is valid
    // Handle various possible parent formats: parent object, parentId property, or parent as ID
    let pId: any = null
    if (c.parent && typeof c.parent === 'object' && 'id' in c.parent) {
      pId = c.parent.id
    } else if ((c as any).parentId) {
      pId = (c as any).parentId
    }
    
    const parentId = pId ? Number(pId) : null
    
    if (parentId && map.has(parentId)) {
      map.get(parentId)!.children.push(node)
    } else {
      // If no parent or parent not found, it's a root
      roots.push(node)
    }
  })
  
  chapterTree.value = roots
}

async function load() {
  loading.value = true
  try {
    course.value = await getCourseById(courseId.value)
    chapters.value = await getChaptersByCourseId(courseId.value)
    buildTree(chapters.value)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function onChapterClick(node: any) {
  const chapterId = Number(node.id)
  if (!chapterId) return
  selectedChapterId.value = chapterId
  selectedMaterial.value = null
  try {
    materials.value = await getMaterialsByChapterId(chapterId)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载资料失败')
  }
}

function onSelectMaterial(row: CourseMaterial) {
  selectedMaterial.value = row
}

          async function markCompleted() {
  if (!selectedMaterial.value?.id || !selectedChapterId.value) return
  if (marking.value) return
  marking.value = true
  
  // Format current time as YYYY-MM-DDTHH:mm:ss
  const now = new Date()
  const pad = (n: number) => n.toString().padStart(2, '0')
  const lastAccessTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`

  try {
    await updateMaterialProgress({
      courseId: courseId.value,
      chapterId: selectedChapterId.value,
      materialId: selectedMaterial.value.id,
      status: 'completed',
      completionPercentage: 100,
      progressType: 'material',
      videoWatchTime: 0,
      totalVideoTime: 0,
      lastStudiedTime: lastAccessTime
    })
    ElMessage.success('已记录学习进度')
  } catch (e: any) {
    ElMessage.error(e?.message || '记录失败')
  } finally {
    marking.value = false
  }
}

onMounted(load)
</script>

<template>
  <el-row :gutter="16">
    <el-col :span="7">
      <el-card style="border-radius:12px" :loading="loading">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div style="font-size:16px;font-weight:600;color:#0f172a">{{ course?.courseName || '课程学习' }}</div>
          <el-button text @click="router.push(`/student/course/${courseId}`)">课程详情</el-button>
        </div>
        <el-tree
          :data="chapterTree"
          node-key="id"
          default-expand-all
          :highlight-current="true"
          @node-click="onChapterClick"
        />
        <div style="margin-top:12px;color:#64748b;font-size:12px">选择章节后可查看资料</div>
      </el-card>
    </el-col>

    <el-col :span="17">
      <el-card style="border-radius:12px;min-height:520px" :loading="loading">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div style="font-size:16px;font-weight:600;color:#0f172a">学习内容</div>
          <el-tag v-if="selectedChapterId" type="info">章节 ID: {{ selectedChapterId }}</el-tag>
        </div>

        <el-empty v-if="!selectedChapterId" description="请先选择左侧章节" />

        <div v-else style="display:grid;grid-template-columns: 340px 1fr;gap:16px">
          <div>
            <el-table :data="materials" style="width:100%" height="440" @row-click="onSelectMaterial">
              <el-table-column prop="materialName" label="资料" min-width="200" />
              <el-table-column prop="materialType" label="类型" width="90" />
            </el-table>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px">
            <el-empty v-if="!selectedMaterial" description="选择一个资料开始学习" />
            <template v-else>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
                <div style="font-weight:700;color:#0f172a">{{ selectedMaterial.materialName || '-' }}</div>
                <div style="display:flex;gap:8px">
                  <el-button size="small" @click="selectedMaterial.fileUrl && window.open(formatUrl(selectedMaterial.fileUrl), '_blank')">
                    新窗口打开
                  </el-button>
                  <el-button size="small" type="primary" :loading="marking" @click="markCompleted">标记已学完</el-button>
                </div>
              </div>

              <div v-if="selectedMaterial.materialType === 'video' && selectedMaterial.fileUrl" style="border-radius:12px;overflow:hidden;background:#000">
                <video :src="formatUrl(selectedMaterial.fileUrl)" controls style="width:100%;height:380px;object-fit:contain" />
              </div>
              <el-card v-else style="border-radius:12px">
                <div style="display:flex;align-items:center;justify-content:space-between">
                  <div style="color:#64748b">该类型暂不内嵌预览，可直接打开或下载</div>
                  <el-button type="primary" link @click="downloadFile(selectedMaterial.fileUrl, selectedMaterial.materialName)">下载</el-button>
                </div>
              </el-card>
            </template>
          </div>
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

