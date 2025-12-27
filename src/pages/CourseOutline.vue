<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getChaptersByCourseId } from '@/api/api'
import { uploadCourseMaterial } from '@/api/fileUpload'
import { createCourseMaterial } from '@/api/api'
import type { ListChapter } from '@/types'

const courseId = ref<number | null>(null)
const chapterTree = ref<any[]>([])
const selectedChapterId = ref<number | null>(null)
const materialType = ref<'video' | 'ppt' | 'pdf' | 'doc' | 'text'>('video')
const materialName = ref('')
const uploading = ref(false)
function buildTree(chapters: ListChapter[]) {
  const map = new Map<number, any>()
  const roots: any[] = []
  chapters.forEach((c) => {
    const node = { id: c.id, label: c.chapterName, children: [] as any[] }
    map.set(c.id as number, node)
  })
  chapters.forEach((c) => {
    const node = map.get(c.id as number)
    const pid = c.parent?.id
    if (pid && map.has(pid)) {
      map.get(pid).children.push(node)
    } else {
      roots.push(node)
    }
  })
  chapterTree.value = roots
}
async function loadChapters() {
  if (!courseId.value) return
  const list = await getChaptersByCourseId(courseId.value)
  buildTree(list)
}
function onNodeClick(data: any) {
  selectedChapterId.value = data.id
}
async function onUploadChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !selectedChapterId.value) return
  uploading.value = true
  try {
    const map = await uploadCourseMaterial(file)
    const url = Object.values(map)[0] as string
    await createCourseMaterial({
      chapter: { id: selectedChapterId.value } as any,
      materialName: materialName.value || file.name,
      materialType: materialType.value,
      fileUrl: url,
    } as any)
  } finally {
    uploading.value = false
  }
}
onMounted(() => {})
</script>

<template>
  <el-row :gutter="16">
    <el-col :span="6">
      <el-card>
        <el-form label-width="80px">
          <el-form-item label="课程ID">
            <el-input-number v-model="courseId" :min="1" />
            <el-button type="primary" style="margin-left:8px" @click="loadChapters">加载</el-button>
          </el-form-item>
        </el-form>
        <el-tree :data="chapterTree" node-key="id" @node-click="onNodeClick" />
      </el-card>
    </el-col>
    <el-col :span="18">
      <el-card>
        <el-form label-width="80px">
          <el-form-item label="资料名称">
            <el-input v-model="materialName" />
          </el-form-item>
          <el-form-item label="资料类型">
            <el-select v-model="materialType" style="width:200px">
              <el-option label="视频" value="video" />
              <el-option label="PPT" value="ppt" />
              <el-option label="PDF" value="pdf" />
              <el-option label="DOC" value="doc" />
              <el-option label="文本" value="text" />
            </el-select>
          </el-form-item>
          <el-form-item label="上传文件">
            <input type="file" @change="onUploadChange" />
          </el-form-item>
          <el-alert v-if="!selectedChapterId" type="warning" title="请先选择左侧章节节点" />
        </el-form>
        <el-button type="primary" :loading="uploading">提交资料绑定</el-button>
      </el-card>
    </el-col>
  </el-row>
</template>

<style scoped>
</style>
