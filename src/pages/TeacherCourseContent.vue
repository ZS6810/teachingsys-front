<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getChaptersByCourseId, createChapter, updateChapter, deleteChapter, createCourseMaterial, deleteCourseMaterial, getCourseMaterialsByChapterId } from '@/api/api'
import { uploadCourseMaterial } from '@/api/fileUpload'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { Chapter, CourseMaterial } from '@/types'

const route = useRoute()
const router = useRouter()
const courseId = Number(route.params.id)
const chapters = ref<(Chapter & { materials?: CourseMaterial[] })[]>([])
const loading = ref(false)

const chapterDialog = ref(false)
const materialDialog = ref(false)
const currentChapter = ref<Partial<Chapter>>({})
const currentMaterial = ref<Partial<CourseMaterial>>({})

async function load() {
  loading.value = true
  try {
    const res = await getChaptersByCourseId(courseId)
    chapters.value = res.map(c => ({ ...c, materials: [] }))
    
    // Load materials for each chapter
    for (const c of chapters.value) {
      if (c.id) {
        try {
          c.materials = await getCourseMaterialsByChapterId(c.id)
        } catch {
          c.materials = []
        }
      }
    }
  } catch (e) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

function openChapterDialog(c?: Chapter) {
  currentChapter.value = c ? { ...c } : { chapterName: '', description: '', chapterOrder: chapters.value.length + 1 }
  chapterDialog.value = true
}

async function saveChapter() {
  if (!currentChapter.value.chapterName) return
  try {
    if (currentChapter.value.id) {
      await updateChapter(currentChapter.value.id, currentChapter.value as any)
    } else {
      await createChapter({ ...currentChapter.value, course: { id: courseId } } as any)
    }
    chapterDialog.value = false
    load()
    ElMessage.success('保存成功')
  } catch (e) {
    ElMessage.error('保存失败')
  }
}

async function removeChapter(id?: number) {
  if (!id) return
  await ElMessageBox.confirm('确认删除章节？这将同时删除章节下的所有内容。', '警告', { type: 'warning' })
  await deleteChapter(id)
  load()
}

function openMaterialDialog(chapterId?: number) {
  if (!chapterId) return
  currentMaterial.value = { chapter: { id: chapterId } as any, materialName: '', materialType: 'video', fileUrl: '' }
  materialDialog.value = true
}

async function saveMaterial() {
  if (!currentMaterial.value.materialName || !currentMaterial.value.fileUrl) return ElMessage.warning('请填写完整信息')
  try {
    await createCourseMaterial(currentMaterial.value as any)
    materialDialog.value = false
    load()
    ElMessage.success('添加成功')
  } catch (e) {
    ElMessage.error('添加失败')
  }
}

async function removeMaterial(id?: number) {
  if (!id) return
  await ElMessageBox.confirm('确认删除资料？', '警告', { type: 'warning' })
  await deleteCourseMaterial(id)
  load()
}

async function onUploadMaterial(file: any) {
  const raw = file.raw
  if (!raw) return
  try {
    const res = await uploadCourseMaterial(raw)
    currentMaterial.value.fileUrl = res.url || Object.values(res)[0]
    ElMessage.success('上传成功')
  } catch {
    ElMessage.error('上传失败')
  }
}

onMounted(load)
</script>

<template>
  <el-card>
    <div slot="header" style="margin-bottom:16px;display:flex;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:12px">
        <el-button @click="router.back()">返回</el-button>
        <div style="font-size:18px;font-weight:600">课程内容管理</div>
      </div>
      <el-button type="primary" @click="openChapterDialog()">添加章节</el-button>
    </div>

    <div v-loading="loading">
      <div v-for="c in chapters" :key="c.id" style="border:1px solid #e2e8f0;border-radius:8px;margin-bottom:16px;padding:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div style="font-weight:600;font-size:16px">{{ c.chapterName }}</div>
          <div>
            <el-button size="small" @click="openMaterialDialog(c.id)">添加资料</el-button>
            <el-button size="small" @click="openChapterDialog(c)">编辑</el-button>
            <el-button size="small" type="danger" @click="removeChapter(c.id)">删除</el-button>
          </div>
        </div>
        <div style="color:#64748b;font-size:14px;margin-bottom:12px">{{ c.description }}</div>
        
        <div v-if="c.materials && c.materials.length">
          <div v-for="m in c.materials" :key="m.id" style="display:flex;align-items:center;justify-content:space-between;padding:8px;background:#f8fafc;border-radius:4px;margin-bottom:4px">
            <div style="display:flex;align-items:center;gap:8px">
              <el-tag size="small">{{ m.materialType }}</el-tag>
              <a :href="m.fileUrl" target="_blank" style="color:#2563eb;text-decoration:none">{{ m.materialName }}</a>
            </div>
            <el-button link type="danger" size="small" @click="removeMaterial(m.id)">删除</el-button>
          </div>
        </div>
        <div v-else style="font-size:13px;color:#94a3b8;font-style:italic">暂无资料</div>
      </div>
      <div v-if="!chapters.length" style="text-align:center;color:#94a3b8;padding:32px">暂无章节，请添加</div>
    </div>

    <!-- Chapter Dialog -->
    <el-dialog v-model="chapterDialog" :title="currentChapter.id ? '编辑章节' : '添加章节'">
      <el-form :model="currentChapter" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="currentChapter.chapterName" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="currentChapter.description" type="textarea" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="currentChapter.chapterOrder" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="chapterDialog = false">取消</el-button>
        <el-button type="primary" @click="saveChapter">保存</el-button>
      </template>
    </el-dialog>

    <!-- Material Dialog -->
    <el-dialog v-model="materialDialog" title="添加资料">
      <el-form :model="currentMaterial" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="currentMaterial.materialName" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="currentMaterial.materialType">
            <el-option label="视频" value="video" />
            <el-option label="文档" value="doc" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="文件">
          <el-upload
            action=""
            :auto-upload="false"
            :show-file-list="false"
            :on-change="onUploadMaterial"
          >
            <el-button v-if="!currentMaterial.fileUrl">上传文件</el-button>
            <div v-else style="color:#10b981">已上传</div>
          </el-upload>
        </el-form-item>
        <el-form-item label="链接">
          <el-input v-model="currentMaterial.fileUrl" placeholder="或直接输入链接" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="materialDialog = false">取消</el-button>
        <el-button type="primary" @click="saveMaterial">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>
