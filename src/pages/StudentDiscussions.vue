<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { createComment, createPost, getCommentsByPostId, getMyEnrolledCourses, getPostsByCourseId } from '@/api/student'
import type { Comment, Post, UserCourse } from '@/types'

const courseLoading = ref(false)
const myCourses = ref<UserCourse[]>([])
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
    .map((x) => ({ id: x.course?.id, name: x.course?.courseName || '-' }))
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
    myCourses.value = await getMyEnrolledCourses()
    if (selectedCourseId.value == null && courseOptions.value.length) {
      selectedCourseId.value = courseOptions.value[0].id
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
    await createPost({ courseId: selectedCourseId.value, title, content, postType: createForm.postType })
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

onMounted(async () => {
  await loadMyCourses()
  await loadPosts()
})
</script>

<template>
  <el-card style="border-radius:12px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
      <div style="font-size:16px;font-weight:600;color:#0f172a">讨论区</div>
      <div style="display:flex;gap:10px;align-items:center">
        <el-select v-model="selectedCourseId" placeholder="选择课程" style="width:260px" :loading="courseLoading" @change="loadPosts">
          <el-option v-for="c in courseOptions" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-input v-model="keyword" placeholder="搜索帖子标题/内容" style="width:260px" clearable />
        <el-button type="primary" @click="createVisible = true">发帖</el-button>
        <el-button @click="loadPosts">刷新</el-button>
      </div>
    </div>
  </el-card>

  <el-card style="margin-top:16px;border-radius:12px" :loading="loading">
    <el-table :data="visiblePosts" style="width:100%" @row-dblclick="openPost">
      <el-table-column label="标题" min-width="240">
        <template #default="{ row }">
          <div style="display:flex;flex-direction:column;gap:4px">
            <div style="font-weight:700;color:#0f172a">{{ row.title || '-' }}</div>
            <div style="font-size:12px;color:#64748b" class="line-clamp">
              {{ row.content || '' }}
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="postType" label="类型" width="120" />
      <el-table-column prop="authorName" label="作者" width="140" />
      <el-table-column prop="createdTime" label="发布时间" width="200" />
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openPost(row)">查看</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="createVisible" title="发布帖子" width="720px">
    <el-form label-width="70px">
      <el-form-item label="类型">
        <el-segmented v-model="createForm.postType" :options="[
          { label: '讨论', value: 'discussion' },
          { label: '提问', value: 'question' },
          { label: '公告', value: 'announcement' },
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
      <el-card style="border-radius:12px">
        <div style="font-size:18px;font-weight:800;color:#0f172a">{{ activePost?.title || '-' }}</div>
        <div style="margin-top:6px;color:#64748b;font-size:12px">
          {{ activePost?.authorName || '' }} · {{ activePost?.createdTime || '' }} · {{ activePost?.postType || '' }}
        </div>
        <div style="margin-top:12px;color:#0f172a;line-height:1.8;white-space:pre-wrap">{{ activePost?.content || '' }}</div>
      </el-card>

      <el-card style="border-radius:12px;flex:1;display:flex;flex-direction:column">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div style="font-size:16px;font-weight:700;color:#0f172a">评论</div>
          <el-button text :disabled="!activePost?.id" @click="activePost?.id && loadComments(activePost.id)">刷新</el-button>
        </div>
        <el-scrollbar style="flex:1">
          <el-skeleton :loading="commentLoading" animated>
            <template #default>
              <el-empty v-if="!comments.length" description="暂无评论" />
              <div v-else style="display:flex;flex-direction:column;gap:10px">
                <el-card
                  v-for="c in comments"
                  :key="c.id"
                  class="comment-card"
                  :class="{ 'is-reply': !!c.parent?.id }"
                >
                  <div class="comment-header">
                    <div class="comment-user">
                      <el-avatar size="small">{{ getUserInitial(c.user) }}</el-avatar>
                      <div class="comment-user-meta">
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
          <el-input
            v-model="commentContent"
            :placeholder="replyingTo ? '回复评论…' : '写下你的回复…'"
            @keyup.enter="submitComment"
          />
          <el-button type="primary" @click="submitComment">发送</el-button>
        </div>
      </el-card>
    </div>
  </el-drawer>
</template>

<style scoped>
.line-clamp {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.comment-card {
  border-radius: 12px;
}

.comment-card.is-reply {
  margin-left: 18px;
  border-left: 3px solid #3b82f6;
  background: #f8fafc;
}

.comment-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.comment-user {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.comment-user-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.comment-user-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.2;
}

.comment-reply-to {
  font-weight: 500;
  color: #64748b;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 320px;
}

.comment-time {
  font-size: 12px;
  color: #94a3b8;
}

.comment-quote {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  border-left: 3px solid #cbd5e1;
}

.comment-quote-title {
  font-size: 12px;
  color: #64748b;
  font-weight: 600;
}

.comment-quote-content {
  margin-top: 6px;
  font-size: 12px;
  color: #334155;
  white-space: pre-wrap;
  line-height: 1.6;
}

.comment-content {
  margin-top: 10px;
  color: #0f172a;
  white-space: pre-wrap;
  line-height: 1.8;
}
</style>
