<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { checkEnrolled, enrollCourse, getAllCourses, getMyEnrolledCourses } from '@/api/student'
import type { Course } from '@/types'

const router = useRouter()
const loading = ref(false)
const courses = ref<Course[]>([])
const keyword = ref('')
const enrolledSet = ref<Set<number>>(new Set())
const enrolling = ref<Set<number>>(new Set())

const visibleCourses = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const list = courses.value.filter((c) => c.status === 'published' || !c.status)
  if (!kw) return list
  return list.filter((c) => {
    const name = (c.courseName || '').toLowerCase()
    const teacher = (c.teacherName || c.teacher?.realName || '').toLowerCase()
    const category = (c.category || '').toLowerCase()
    return name.includes(kw) || teacher.includes(kw) || category.includes(kw)
  })
})

async function load() {
  loading.value = true
  try {
    const [all, mine] = await Promise.all([getAllCourses(), getMyEnrolledCourses()])
    courses.value = all
    enrolledSet.value = new Set(mine.map((x) => x.course?.id).filter((x): x is number => typeof x === 'number'))
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function onEnroll(courseId?: number) {
  if (!courseId) return
  if (enrolling.value.has(courseId)) return
  enrolling.value.add(courseId)
  try {
    const enrolled = await checkEnrolled(courseId).catch(() => false)
    if (enrolled) {
      enrolledSet.value.add(courseId)
      ElMessage.success('已报名')
      return
    }
    await enrollCourse(courseId)
    enrolledSet.value.add(courseId)
    ElMessage.success('报名成功')
  } catch (e: any) {
    ElMessage.error(e?.message || '报名失败')
  } finally {
    enrolling.value.delete(courseId)
  }
}

function toDetail(courseId?: number) {
  if (!courseId) return
  router.push(`/student/course/${courseId}`)
}

onMounted(load)
</script>

<template>
  <el-card style="border-radius:12px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
      <div style="font-size:16px;font-weight:600;color:#0f172a">浏览课程</div>
      <div style="display:flex;align-items:center;gap:10px">
        <el-input v-model="keyword" placeholder="搜索课程 / 教师 / 分类" style="width:320px" clearable />
        <el-button @click="load">刷新</el-button>
      </div>
    </div>
  </el-card>

  <el-skeleton :loading="loading" animated style="margin-top:16px">
    <template #template>
      <el-row :gutter="16">
        <el-col v-for="i in 8" :key="i" :span="6" style="margin-bottom:16px">
          <el-card style="height:190px;border-radius:12px" />
        </el-col>
      </el-row>
    </template>
    <template #default>
      <el-row :gutter="16" style="margin-top:16px">
        <el-col v-for="c in visibleCourses" :key="c.id" :span="6" style="margin-bottom:16px">
          <el-card style="border-radius:12px;overflow:hidden" shadow="hover">
            <div style="height:110px;background:#0f172a0d;border-radius:10px;overflow:hidden">
              <img
                v-if="c.coverImage"
                :src="c.coverImage"
                style="width:100%;height:110px;object-fit:cover"
                @click="toDetail(c.id)"
              />
              <div
                v-else
                style="height:110px;display:flex;align-items:center;justify-content:center;color:#64748b"
                @click="toDetail(c.id)"
              >
                暂无封面
              </div>
            </div>

            <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
                <div style="font-weight:700;color:#0f172a;line-height:1.2">
                  {{ c.courseName || '-' }}
                </div>
                <el-tag v-if="c.level" size="small" type="info">{{ c.level }}</el-tag>
              </div>
              <div style="font-size:12px;color:#64748b">
                {{ c.teacherName || c.teacher?.realName || '教师' }} · {{ c.category || '未分类' }}
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px">
                <div style="font-weight:700;color:#0f172a">{{ c.price != null ? `¥${c.price}` : '免费' }}</div>
                <div style="display:flex;gap:8px">
                  <el-button size="small" @click="toDetail(c.id)">详情</el-button>
                  <el-button
                    v-if="enrolledSet.has(c.id || -1)"
                    size="small"
                    type="primary"
                    @click="router.push(`/student/learn/${c.id}`)"
                  >
                    去学习
                  </el-button>
                  <el-button
                    v-else
                    size="small"
                    type="primary"
                    :loading="enrolling.has(c.id || -1)"
                    @click="onEnroll(c.id)"
                  >
                    报名
                  </el-button>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </template>
  </el-skeleton>
</template>

