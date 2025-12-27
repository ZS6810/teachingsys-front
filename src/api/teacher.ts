import request from '@/utils/request'
import type { AssignmentSubmission, UserCourse, Post } from '@/types'

// Students Management
export async function getEnrolledStudents(courseId: number): Promise<UserCourse[]> {
  const res = await request.get(`/course-enrollment/course/${courseId}`)
  return Array.isArray(res) ? (res as UserCourse[]) : []
}

// Assignment Management (Teacher)
export async function getAssignmentSubmissions(assignmentId: number): Promise<AssignmentSubmission[]> {
  const res = await request.get(`/assignment-submissions/business/${assignmentId}/submissions`)
  return Array.isArray(res) ? (res as AssignmentSubmission[]) : []
}

export async function gradeSubmission(submissionId: number, body: { score: number; feedback: string }): Promise<AssignmentSubmission> {
  const res = await request.post(`/assignment-submissions/business/${submissionId}/grade`, body)
  return res as AssignmentSubmission
}

// Discussion Management
export async function deletePost(id: number): Promise<void> {
  await request.delete(`/posts/${id}`)
}

export async function updatePost(id: number, body: Partial<Post>): Promise<Post> {
  const res = await request.put(`/posts/${id}`, body)
  return res as Post
}
