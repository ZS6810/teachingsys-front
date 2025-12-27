import request from '@/utils/request'
import type { Exam } from '@/types'

export async function createExam(body: Exam): Promise<Exam> {
  const res = await request.post('/exams', body)
  return res as Exam
}

export async function getExamByAssignmentId(assignmentId: number): Promise<Exam> {
  const res = await request.get(`/exams/assignment/${assignmentId}`)
  return res as Exam
}
