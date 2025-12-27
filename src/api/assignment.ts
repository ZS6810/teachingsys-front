import request from '@/utils/request'
import type { Assignment } from '@/types'

export async function createAssignment(body: Assignment): Promise<Assignment> {
  const res = await request.post('/assignments', body)
  return res as Assignment
}

export async function getAssignmentsByCourseId(courseId: number): Promise<Assignment[]> {
  const res = await request.get(`/assignments/course/${courseId}`)
  return Array.isArray(res) ? (res as Assignment[]) : []
}

export async function updateAssignment(id: number, body: Assignment): Promise<Assignment> {
  const res = await request.put(`/assignments/${id}`, body)
  return res as Assignment
}

export async function deleteAssignment(id: number): Promise<void> {
  await request.delete(`/assignments/${id}`)
}

export async function getAssignmentById(id: number): Promise<Assignment> {
  const res = await request.get(`/assignments/${id}`)
  return res as Assignment
}
