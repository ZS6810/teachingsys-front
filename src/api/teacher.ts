import request from '@/utils/request'
import type { AssignmentSubmission, UserCourse, Post } from '@/types'

/**
 * 学生管理 / 选课管理
 * 对应后端: UserCourseController
 */
export async function getEnrolledStudents(courseId: number): Promise<UserCourse[]> {
  // 修正：将 /course-enrollment 改为 /user-courses
  // 对应后端 @GetMapping("/course/{courseId}")
  const res = await request.get(`/user-courses/course/${courseId}`)
  // 注意：根据你的后端返回，res 可能是 res.data，取决于你的 request.ts 封装
  return Array.isArray(res) ? (res as UserCourse[]) : []
}

/**
 * 作业提交管理 (教师端)
 * 警告：请确认后端 AssignmentSubmissionController 的真实路径
 * 通常是 /assignment-submissions，但要检查是否有 /business 前缀
 */
export async function getAssignmentSubmissions(assignmentId: number): Promise<AssignmentSubmission[]> {
  // 如果后端报 404，请尝试去掉 /business
  const res = await request.get(`/assignment-submissions/assignment/${assignmentId}`)
  return Array.isArray(res) ? (res as AssignmentSubmission[]) : []
}

export async function getSubmissionDetail(submissionId: number): Promise<any> {
  const res = await request.get(`/assignment-submissions/business/${submissionId}/detail`)
  return res
}

export async function gradeSubmission(submissionId: number, body: { score?: number; totalScore?: number; feedback: string; autoGradedScore?: number }): Promise<AssignmentSubmission> {
  // 评分通常是 PUT 或 POST 更新状态
  // 根据文档，路径是 /assignment-submissions/business/{submissionId}/grade
  const res = await request.post(`/assignment-submissions/business/${submissionId}/grade`, body)
  return res as AssignmentSubmission
}

/**
 * 讨论区管理
 */
export async function deletePost(id: number): Promise<void> {
  await request.delete(`/posts/${id}`)
}

export async function updatePost(id: number, body: Partial<Post>): Promise<Post> {
  const res = await request.put(`/posts/${id}`, body)
  return res as Post
}