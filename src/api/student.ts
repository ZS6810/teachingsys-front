import request from '@/utils/request'
import type { Assignment, AssignmentSubmission, Chapter, Comment, Course, CourseMaterial, LearningProgress, Post, UserCourse } from '@/types'

export async function getAllCourses(): Promise<Course[]> {
  const page = await request.get('/courses')
  const content = (page as any)?.content
  return Array.isArray(content) ? (content as Course[]) : []
}

export async function getCourseById(id: number): Promise<Course> {
  const res = await request.get(`/courses/${id}`)
  return res as Course
}

export async function enrollCourse(courseId: number): Promise<UserCourse> {
  const res = await request.post(`/course-enrollment/${courseId}`)
  return res as UserCourse
}

export async function checkEnrolled(courseId: number): Promise<boolean> {
  const res = await request.get(`/course-enrollment/check/${courseId}`)
  return Boolean(res)
}

export async function getMyEnrolledCourses(): Promise<UserCourse[]> {
  const res = await request.get('/course-enrollment/my-courses')
  return Array.isArray(res) ? (res as UserCourse[]) : []
}

export async function getChaptersByCourseId(courseId: number): Promise<Chapter[]> {
  const res = await request.get(`/chapters/course/${courseId}`)
  if (Array.isArray(res)) return res as Chapter[]
  if ((res as any)?.data && Array.isArray((res as any).data)) return (res as any).data
  if ((res as any)?.content && Array.isArray((res as any).content)) return (res as any).content
  return []
}

export async function getMaterialsByChapterId(chapterId: number): Promise<CourseMaterial[]> {
  const res = await request.get(`/course-materials/chapter/${chapterId}`)
  return Array.isArray(res) ? (res as CourseMaterial[]) : []
}

export async function getAssignmentsByCourseId(courseId: number): Promise<Assignment[]> {
  const res = await request.get(`/assignments/course/${courseId}`)
  return Array.isArray(res) ? (res as Assignment[]) : []
}

export async function submitAssignment(assignmentId: number, body: Record<string, string>): Promise<AssignmentSubmission> {
  const res = await request.post(`/assignment-submissions/business/${assignmentId}/submit`, body)
  return res as AssignmentSubmission
}

export async function getMySubmissions(assignmentId?: number): Promise<AssignmentSubmission[]> {
  const res = await request.get('/assignment-submissions/business/my-submissions', { params: { assignmentId } })
  return Array.isArray(res) ? (res as AssignmentSubmission[]) : []
}

export async function getPostsByCourseId(courseId: number): Promise<Post[]> {
  const res = await request.get(`/posts/course/${courseId}`)
  return Array.isArray(res) ? (res as Post[]) : []
}

export async function createPost(body: {
  courseId: number
  title: string
  content: string
  postType: Post['postType']
}): Promise<Post> {
  const userId = localStorage.getItem('userId')
  const res = await request.post('/posts', {
    course: { id: body.courseId },
    author: userId ? { id: Number(userId) } : undefined,
    title: body.title,
    content: body.content,
    postType: body.postType,
  })
  return res as Post
}

export async function getCommentsByPostId(postId: number): Promise<Comment[]> {
  const res = await request.get(`/comments/post/${postId}`)
  return Array.isArray(res) ? (res as Comment[]) : []
}

export async function createComment(body: { postId: number; content: string; parentId?: number; status?: Comment['status'] }): Promise<Comment> {
  const userId = localStorage.getItem('userId')
  const res = await request.post('/comments', {
    post: { id: body.postId },
    user: userId ? { id: Number(userId) } : undefined,
    parent: body.parentId ? { id: body.parentId } : undefined,
    content: body.content,
    status: body.status || 'normal',
  })
  return res as Comment
}

export async function updateChapterProgress(body: Record<string, any>): Promise<LearningProgress> {
  const userId = localStorage.getItem('userId')
  const payload = {
    userId: userId ? Number(userId) : undefined,
    courseId: body.courseId,
    chapterId: body.chapterId,
    completionPercentage: body.completionPercentage,
  }
  const res = await request.post('/learning-progress/chapter', payload)
  return res as LearningProgress
}

export async function updateMaterialProgress(body: Record<string, any>): Promise<LearningProgress> {
  const userId = localStorage.getItem('userId')
  const payload = {
    userId: userId ? Number(userId) : undefined,
    courseId: body.courseId,
    materialId: body.materialId,
    watchTime: body.videoWatchTime ?? 0,
    totalTime: body.totalVideoTime ?? 0,
  }
  const res = await request.post('/learning-progress/material', payload)
  return res as LearningProgress
}

export async function getLearningProgress(courseId?: number): Promise<LearningProgress[]> {
  const res = await request.get('/learning-progress', { params: { courseId } })
  return Array.isArray(res) ? (res as LearningProgress[]) : []
}
