<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Reading, CollectionTag } from '@element-plus/icons-vue'
import { createComment, createPost, getCommentsByPostId, getPostsByCourseId } from '@/api/student'
import { getCoursesByTeacherId } from '@/api/api'
import { deletePost, updatePost } from '@/api/teacher'
import type { Comment, Post, Course } from '@/types'

const courseLoading = ref(false)
const myCourses = ref<Course[]>([])
const selectedCourseId = ref<number | null>(null)

const loading = ref(false)
const posts = ref<Post[]>([])
const keyword = ref('')

const drawerVisible = ref(false)
const activePost = ref<Post | null>(null)
const comments = ref<Comment[]>([])
const commentLoading = ref(false)
const commentContent = ref('')
const replyingTo = ref<Comment | null>(null)

const createVisible = ref(false)
const createForm = reactive({ title: '', content: '', postType: 'discussion' as Post['postType'] })
const creating = ref(false)

const courseOptions = computed(() =>
  myCourses.value
    .map((x) => ({ id: x.id, name: x.courseName || '-' }))
    .filter((x): x is { id: number; name: string } => typeof x.id === 'number'),
)

const visiblePosts = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return posts.value
  return posts.value.filter((p) => (p.title || '').toLowerCase().includes(kw) || (p.content || '').toLowerCase().includes(kw))
})

async function loadMyCourses() {
  courseLoading.value = true
  try {
    const userId = localStorage.getItem('userId')
    if (userId) {
      myCourses.value = await getCoursesByTeacherId(Number(userId))
    }
    if (myCourses.value.length && selectedCourseId.value == null) {
      selectedCourseId.value = myCourses.value[0].id
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '加载课程失败')
  } finally {
    courseLoading.value = false
  }
}

async function loadPosts() {
  if (!selectedCourseId.value) return
  loading.value = true
  try {
    posts.value = await getPostsByCourseId(selectedCourseId.value)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载帖子失败')
  } finally {
    loading.value = false
  }
}

async function openPost(p: Post) {
  if (!p.id) return
  activePost.value = p
  drawerVisible.value = true
  replyingTo.value = null
  commentContent.value = ''
  await loadComments(p.id)
}

async function loadComments(postId: number) {
  commentLoading.value = true
  try {
    comments.value = await getCommentsByPostId(postId)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载评论失败')
  } finally {
    commentLoading.value = false
  }
}

function getUserDisplayName(u: any) {
  return u?.realName || u?.username || '用户'
}

function getUserInitial(u: any) {
  const name = getUserDisplayName(u)
  return (name || 'U').slice(0, 1)
}

function getContentSnippet(text: any, maxLen = 60) {
  const s = String(text || '').trim()
  if (!s) return ''
  return s.length > maxLen ? `${s.slice(0, maxLen)}…` : s
}

function getCourseCover(courseId?: number) {
  if (!courseId) return ''
  const c = myCourses.value.find(x => x.id === courseId)
  return c?.coverImage || ''
}

async function submitComment() {
  if (!activePost.value?.id) return
  const content = commentContent.value.trim()
  if (!content) return
  try {
    await createComment({
      postId: activePost.value.id,
      content,
      parentId: replyingTo.value?.id,
      status: 'normal',
    })
    commentContent.value = ''
    replyingTo.value = null
    await loadComments(activePost.value.id)
    ElMessage.success('已发布')
  } catch (e: any) {
    ElMessage.error(e?.message || '发布失败')
  }
}

async function doCreatePost() {
  if (!selectedCourseId.value) return
  const title = createForm.title.trim()
  const content = createForm.content.trim()
  if (!title || !content) return
  creating.value = true
  try {
    const userId = localStorage.getItem('userId')
    await createPost({ 
      courseId: selectedCourseId.value, 
      title, 
      content, 
      postType: createForm.postType 
    })
    ElMessage.success('发帖成功')
    createVisible.value = false
    createForm.title = ''
    createForm.content = ''
    createForm.postType = 'discussion'
    await loadPosts()
  } catch (e: any) {
    ElMessage.error(e?.message || '发帖失败')
  } finally {
    creating.value = false
  }
}

async function onDelete(p: Post) {
  if (!p.id) return
  await ElMessageBox.confirm('确认删除该帖子？', '警告', { type: 'warning' })
  await deletePost(p.id)
  loadPosts()
  ElMessage.success('已删除')
}

async function onPin(p: Post) {
  if (!p.id) return
  const newStatus = p.status === 'pinned' ? 'normal' : 'pinned'
  await updatePost(p.id, { status: newStatus })
  loadPosts()
  ElMessage.success(newStatus === 'pinned' ? '已置顶' : '已取消置顶')
}

onMounted(async () => {
  await loadMyCourses()
  await loadPosts()
})
</script>

<template>
  <el-card style="border-radius:12px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
      <div style="font-size:16px;font-weight:600;color:#0f172a">讨论区管理</div>
      <div style="display:flex;gap:10px;align-items:center">
        <el-select v-model="selectedCourseId" placeholder="选择课程" style="width:260px" :loading="courseLoading" @change="loadPosts">
          <el-option v-for="c in courseOptions" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-input v-model="keyword" placeholder="搜索帖子标题/内容" style="width:260px" clearable />
        <el-button type="primary" @click="createVisible = true">教师发帖</el-button>
        <el-button @click="loadPosts">刷新</el-button>
      </div>
    </div>
  </el-card>

  <el-card style="margin-top:16px;border-radius:12px" :loading="loading">
    <el-table :data="visiblePosts" style="width:100%" @row-dblclick="openPost">
      <el-table-column label="标题" min-width="240">
        <template #default="{ row }">
          <div style="display:flex;flex-direction:column;gap:4px">
            <div style="display:flex;align-items:center;gap:8px">
              <el-tag v-if="row.status === 'pinned'" size="small" type="danger" effect="dark">置顶</el-tag>
              <div style="font-weight:700;color:#0f172a">{{ row.title || '-' }}</div>
            </div>
            <div style="font-size:12px;color:#64748b" class="line-clamp">
              {{ row.content || '' }}
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="postType" label="类型" width="100">
         <template #default="{row}">
             <el-tag :type="row.postType === 'announcement' ? 'danger' : (row.postType === 'question' ? 'warning' : 'primary')" size="small" effect="light" round>
                 {{ row.postType === 'announcement' ? '公告' : (row.postType === 'question' ? '提问' : '讨论') }}
             </el-tag>
         </template>
      </el-table-column>
      <el-table-column prop="course.courseName" label="课程" width="180" show-overflow-tooltip>
          <template #default="{ row }">
             <div style="display:flex;align-items:center;gap:6px">
                <el-icon color="#94a3b8"><CollectionTag /></el-icon>
                <span style="color:#475569;font-weight:500">{{ row.course?.courseName }}</span>
             </div>
          </template>
      </el-table-column>
      <el-table-column prop="authorName" label="作者" width="120" />
      <el-table-column prop="createdTime" label="发布时间" width="180" />
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openPost(row)">查看</el-button>
          <el-button type="warning" link @click="onPin(row)">{{ row.status === 'pinned' ? '取消置顶' : '置顶' }}</el-button>
          <el-button type="danger" link @click="onDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="createVisible" title="教师发帖" width="720px">
    <el-form label-width="70px">
      <el-form-item label="类型">
        <el-segmented v-model="createForm.postType" :options="[
          { label: '公告', value: 'announcement' },
          { label: '讨论', value: 'discussion' },
          { label: '提问', value: 'question' },
        ]" />
      </el-form-item>
      <el-form-item label="标题">
        <el-input v-model="createForm.title" placeholder="请输入标题" />
      </el-form-item>
      <el-form-item label="内容">
        <el-input v-model="createForm.content" type="textarea" :rows="8" placeholder="请输入内容" />
      </el-form-item>
      <el-form-item>
        <div style="display:flex;justify-content:flex-end;gap:10px;width:100%">
          <el-button @click="createVisible = false">取消</el-button>
          <el-button type="primary" :loading="creating" @click="doCreatePost">发布</el-button>
        </div>
      </el-form-item>
    </el-form>
  </el-dialog>

  <el-drawer v-model="drawerVisible" size="55%" :with-header="false">
    <div style="display:flex;flex-direction:column;gap:12px;height:100%">
      <el-card style="border-radius:12px;overflow:hidden;border:none;box-shadow:0 4px 6px -1px rgb(0 0 0 / 0.1)">
        <!-- 课程头部 Banner -->
        <div v-if="activePost?.course" class="post-header-banner">
          <div class="banner-content">
             <div class="course-badge">
               <el-image 
                 :src="getCourseCover(activePost.course.id)" 
                 class="course-icon" 
                 fit="cover"
               >
                 <template #error>
                   <div class="icon-placeholder">
                     <el-icon><Reading /></el-icon>
                   </div>
                 </template>
               </el-image>
               <div class="course-text">
                 <div class="course-label">讨论区所属课程</div>
                 <div class="course-name">{{ activePost.course.courseName }}</div>
               </div>
             </div>
             <div class="post-meta-badges">
                <el-tag effect="dark" round :type="activePost.postType === 'announcement' ? 'danger' : (activePost.postType === 'question' ? 'warning' : 'primary')">
                   {{ activePost.postType === 'announcement' ? '公告' : (activePost.postType === 'question' ? '提问' : '讨论') }}
                </el-tag>
             </div>
          </div>
        </div>

        <div style="padding:20px">
          <div style="font-size:20px;font-weight:800;color:#0f172a;line-height:1.4">{{ activePost?.title || '-' }}</div>
          <div style="margin-top:12px;display:flex;align-items:center;gap:12px;font-size:13px;color:#64748b;padding-bottom:16px;border-bottom:1px solid #f1f5f9">
            <span style="font-weight:600;color:#334155">{{ activePost?.authorName || 'Unknown' }}</span>
            <span style="color:#cbd5e1">|</span>
            <span>发布于 {{ activePost?.createdTime }}</span>
          </div>
          <div style="margin-top:20px;font-size:15px;line-height:1.6;color:#334155;white-space:pre-wrap">{{ activePost?.content }}</div>
        </div>
      </el-card>

      <div style="flex:1;overflow:hidden;display:flex;flex-direction:column">
        <div style="font-weight:600;margin-bottom:8px">评论 ({{ comments.length }})</div>
        <el-scrollbar>
          <el-skeleton :rows="5" animated :loading="commentLoading">
            <template #default>
              <div v-if="!comments.length" style="padding:20px;text-align:center;color:#94a3b8">暂无评论</div>
              <div style="display:flex;flex-direction:column;gap:12px;padding-bottom:20px">
                <el-card v-for="c in comments" :key="c.id" shadow="hover" class="comment-card">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start">
                    <div style="display:flex;gap:10px">
                      <el-avatar :size="32" style="background:#3b82f6">{{ getUserInitial(c.user) }}</el-avatar>
                      <div>
                        <div class="comment-user-name">
                          <span>{{ getUserDisplayName(c.user) }}</span>
                          <span v-if="c.parent?.id" class="comment-reply-to">
                            回复 @{{ getUserDisplayName(c.parent?.user) }}
                          </span>
                        </div>
                        <div class="comment-time">{{ c.createdTime || '' }}</div>
                      </div>
                    </div>
                    <el-button size="small" link @click="replyingTo = c">回复</el-button>
                  </div>

                  <div v-if="c.parent?.id" class="comment-quote">
                    <div class="comment-quote-title">
                      引用 @{{ getUserDisplayName(c.parent?.user) }} · #{{ c.parent.id }}
                    </div>
                    <div class="comment-quote-content">
                      {{ getContentSnippet(c.parent?.content, 120) || '（原评论内容未返回）' }}
                    </div>
                  </div>

                  <div class="comment-content">{{ c.content || '' }}</div>
                </el-card>
              </div>
            </template>
          </el-skeleton>
        </el-scrollbar>
        <div v-if="replyingTo" style="margin-top:12px">
          <el-tag closable @close="replyingTo = null">
            回复 @{{ getUserDisplayName(replyingTo.user) }} · #{{ replyingTo.id }}
          </el-tag>
        </div>
        <div style="margin-top:12px;display:flex;gap:10px">
          <el-input v-model="commentContent" placeholder="写下你的评论..." @keyup.enter="submitComment" />
          <el-button type="primary" @click="submitComment">发送</el-button>
        </div>
      </div>
    </div>
  </el-drawer>
</template>

<style scoped>
.line-clamp {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.comment-card {
  border-radius: 8px;
}
.comment-user-name {
  font-weight: 600;
  font-size: 14px;
  color: #334155;
  display: flex;
  align-items: center;
  gap: 6px;
}
.comment-reply-to {
  font-weight: 400;
  color: #64748b;
  font-size: 13px;
}
.comment-time {
  font-size: 12px;
  color: #94a3b8;
}
.comment-content {
  margin-top: 8px;
  font-size: 14px;
  color: #1e293b;
  line-height: 1.5;
}
.comment-quote {
  margin-top: 8px;
  padding: 8px 12px;
  background-color: #f1f5f9;
  border-left: 3px solid #3b82f6;
  border-radius: 4px;
  font-size: 13px;
}
.comment-quote-title {
  font-weight: 600;
  color: #475569;
  margin-bottom: 4px;
}
.comment-quote-content {
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.post-header-banner {
  background: linear-gradient(to right, #f8fafc, #f1f5f9);
  padding: 16px 20px;
  border-bottom: 1px solid #e2e8f0;
}

.banner-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.course-badge {
  display: flex;
  align-items: center;
  gap: 12px;
}

.course-icon {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 4px rgb(0 0 0 / 0.1);
  background: #fff;
}

.icon-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #e2e8f0;
  color: #64748b;
  font-size: 24px;
}

.course-text {
  display: flex;
  flex-direction: column;
}

.course-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #64748b;
  font-weight: 600;
}

.course-name {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}
</style>
