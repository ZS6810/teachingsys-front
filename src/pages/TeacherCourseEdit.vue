<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getCourseById, createCourse, updateCourse } from '@/api/api'
import { uploadCourseCover } from '@/api/fileUpload'
import { ElMessage } from 'element-plus'
import type { Course } from '@/types'

const route = useRoute()
const router = useRouter()
const isNew = route.params.id === 'new'
const loading = ref(false)
const form = ref<Partial<Course>>({
  courseName: '',
  description: '',
  price: 0,
  category: '',
  coverImage: '',
  level: 'beginner',
  status: 'draft',
})

const categories = ['编程', '设计', '商务', '语言', '其他']
const levels = [
  { label: '初级', value: 'beginner' },
  { label: '中级', value: 'intermediate' },
  { label: '高级', value: 'advanced' },
]

async function load() {
  if (isNew) return
  loading.value = true
  try {
    const res = await getCourseById(Number(route.params.id))
    form.value = { ...res }
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function onSubmit() {
  if (!form.value.courseName) return ElMessage.warning('请输入课程名称')
    
  loading.value = true
  try {
    const userId = localStorage.getItem('userId')
    const payload = {
      ...form.value,
      teacher: userId ? { id: Number(userId) } : undefined,
    }
    
    if (isNew) {
      await createCourse(payload as any)
      ElMessage.success('创建成功')
    } else {
      await updateCourse(Number(route.params.id), payload as any)
      ElMessage.success('更新成功')
    }
    router.back()
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    loading.value = false
  }
}

async function onUploadCover(file: any) {
  const raw = file.raw
  if (!raw) return
  if (raw.size / 1024 / 1024 > 2) return ElMessage.error('图片需小于 2MB')
    
  try {
    const res = await uploadCourseCover(raw)
    form.value.coverImage = res.url || Object.values(res)[0]
    ElMessage.success('上传成功')
  } catch (e) {
    ElMessage.error('上传失败')
  }
}

onMounted(load)
</script>

<template>
  <el-card>
    <div slot="header" style="margin-bottom:20px;display:flex;align-items:center;justify-content:space-between">
      <div style="font-size:18px;font-weight:600">{{ isNew ? '创建课程' : '编辑课程' }}</div>
      <el-button @click="router.back()">返回</el-button>
    </div>
    
    <el-form label-width="100px" style="max-width: 600px">
      <el-form-item label="课程名称" required>
        <el-input v-model="form.courseName" />
      </el-form-item>
      <el-form-item label="分类">
        <el-select v-model="form.category" style="width:100%">
          <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
        </el-select>
      </el-form-item>
      <el-form-item label="难度">
        <el-select v-model="form.level" style="width:100%">
          <el-option v-for="l in levels" :key="l.value" :label="l.label" :value="l.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="价格">
        <el-input-number v-model="form.price" :min="0" :precision="2" />
      </el-form-item>
      <el-form-item label="封面图">
        <div style="width:100%">
          <el-upload
            action=""
            :auto-upload="false"
            :show-file-list="false"
            :on-change="onUploadCover"
            accept="image/*"
          >
            <img v-if="form.coverImage" :src="form.coverImage" style="width:120px;height:80px;object-fit:cover;border-radius:4px" />
            <el-button v-else>上传封面</el-button>
          </el-upload>
        </div>
      </el-form-item>
      <el-form-item label="简介">
        <el-input v-model="form.description" type="textarea" :rows="4" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="onSubmit">保存</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>
