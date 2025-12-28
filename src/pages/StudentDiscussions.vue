<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Reading, CollectionTag, ChatDotRound, Search, EditPen, User } from '@element-plus/icons-vue'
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

const courseOptions = computed(() => {
  const list = myCourses.value
    .map((x) => ({ 
      id: x.course?.id, 
      name: x.course?.courseName || '-',
      cover: x.course?.coverImage
    }))
    .filter((x): x is { id: number; name: string; cover?: string } => typeof x.id === 'number')
  return list
})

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

function getCourseCover(courseId?: number) {
  if (!courseId) return ''
  // 尝试从已选课程中找到该课程的封面
  const found = myCourses.value.find(c => c.course?.id === courseId)
  return found?.course?.coverImage || ''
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
  <div style="padding-bottom: 40px;">
    <!-- 顶部课程导航 -->
    <div class="course-nav-container">
      <div class="course-nav-scroll">
        <div 
          v-for="c in courseOptions" 
          :key="c.id" 
          class="course-nav-item"
          :class="{ active: selectedCourseId === c.id }"
          @click="selectedCourseId = c.id; loadPosts()"
        >
          <div class="course-nav-cover">
            <el-image :src="c.cover" fit="cover" style="width:100%;height:100%">
              <template #error>
                <div class="course-nav-placeholder">
                  <el-icon><Reading /></el-icon>
                </div>
              </template>
            </el-image>
          </div>
          <div class="course-nav-name">{{ c.name }}</div>
        </div>
      </div>
    </div>

    <!-- 操作栏 -->
    <div style="display:flex;align-items:center;justify-content:space-between;margin:20px 0;">
      <div style="font-size:20px;font-weight:700;color:#0f172a">
        {{ courseOptions.find(c => c.id === selectedCourseId)?.name || '讨论区' }}
      </div>
      <div style="display:flex;gap:12px">
        <el-input 
          v-model="keyword" 
          placeholder="搜索帖子..." 
          style="width:240px" 
          :prefix-icon="Search"
          clearable 
        />
        <el-button type="primary" :icon="EditPen" round @click="createVisible = true">发布帖子</el-button>
        <el-button round @click="loadPosts">刷新</el-button>
      </div>
    </div>

    <!-- 瀑布流帖子列表 -->
    <div v-loading="loading" class="post-grid">
      <div 
        v-for="post in visiblePosts" 
        :key="post.id" 
        class="post-card"
        @click="openPost(post)"
      >
        <!-- 卡片封面（使用课程封面作为背景图） -->
        <div class="post-card-cover">
          <el-image :src="getCourseCover(post.course?.id)" fit="cover" style="width:100%;height:100%">
            <template #error>
              <div class="post-cover-placeholder">
                <div class="post-cover-course-name">{{ post.course?.courseName }}</div>
              </div>
            </template>
          </el-image>
          <div class="post-type-badge">
            <el-tag :type="post.postType === 'announcement' ? 'danger' : (post.postType === 'question' ? 'warning' : 'primary')" effect="dark" size="small" round>
              {{ post.postType === 'announcement' ? '公告' : (post.postType === 'question' ? '提问' : '讨论') }}
            </el-tag>
          </div>
        </div>

        <div class="post-card-body">
          <div class="post-card-title">{{ post.title }}</div>
          <div class="post-card-preview">{{ getContentSnippet(post.content, 40) }}</div>
          
          <div class="post-card-footer">
            <div class="post-author">
              <el-avatar :size="20" :src="post.authorAvatar">{{ getUserInitial({ realName: post.authorName }) }}</el-avatar>
              <span class="author-name">{{ post.authorName }}</span>
            </div>
            <div class="post-stats">
              <el-icon><ChatDotRound /></el-icon>
              <span>{{ post.replyCount || 0 }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <el-empty v-if="!loading && !visiblePosts.length" description="暂无帖子，快来发布第一条吧" />
  </div>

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
                 <div class="course-label">来自课程</div>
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
            <el-avatar :size="24" style="background:#3b82f6;font-size:12px">{{ getUserInitial({ realName: activePost?.authorName }) }}</el-avatar>
            <span style="font-weight:600;color:#334155">{{ activePost?.authorName || '匿名' }}</span>
            <span style="color:#cbd5e1">|</span>
            <span>发布于 {{ activePost?.createdTime }}</span>
          </div>
          <div style="margin-top:20px;color:#334155;line-height:1.8;font-size:15px;white-space:pre-wrap">{{ activePost?.content || '' }}</div>
        </div>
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

/* 课程导航样式 */
.course-nav-container {
  overflow: hidden;
  margin-bottom: 20px;
}

.course-nav-scroll {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  padding: 4px 0;
  scrollbar-width: none; /* Firefox */
}
.course-nav-scroll::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}

.course-nav-item {
  flex-shrink: 0;
  width: 120px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  transition: transform 0.2s;
}
.course-nav-item:hover {
  transform: translateY(-2px);
}
.course-nav-item.active .course-nav-cover {
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
}
.course-nav-item.active .course-nav-name {
  color: #3b82f6;
  font-weight: 700;
}

.course-nav-cover {
  width: 120px;
  height: 80px;
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid transparent;
  background: #fff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  transition: all 0.2s;
}

.course-nav-placeholder {
  width: 100%;
  height: 100%;
  background: #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #cbd5e1;
  font-size: 24px;
}

.course-nav-name {
  font-size: 13px;
  color: #64748b;
  text-align: center;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.2s;
}

/* 瀑布流 Grid 样式 */
.post-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
}

.post-card {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 2px 6px rgba(0,0,0,0.04);
  border: 1px solid #f1f5f9;
  display: flex;
  flex-direction: column;
}

.post-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
}

.post-card-cover {
  height: 140px;
  position: relative;
  background: #f8fafc;
}

.post-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
  padding: 20px;
}
.post-cover-course-name {
  color: #fff;
  font-weight: 700;
  text-align: center;
  font-size: 14px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.post-type-badge {
  position: absolute;
  top: 8px;
  right: 8px;
}

.post-card-body {
  padding: 12px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.post-card-title {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.4;
  margin-bottom: 6px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.post-card-preview {
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
  margin-bottom: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.post-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 10px;
  border-top: 1px solid #f1f5f9;
}

.post-author {
  display: flex;
  align-items: center;
  gap: 6px;
}

.author-name {
  font-size: 12px;
  color: #64748b;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.post-stats {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #94a3b8;
}
</style>
