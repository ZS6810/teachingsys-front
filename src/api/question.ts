import request from '@/utils/request'
import type { QuestionBank } from '@/types'

export async function createQuestion(body: QuestionBank): Promise<QuestionBank> {
  const res = await request.post('/question-banks', body)
  return res as QuestionBank
}

export async function getQuestions(): Promise<QuestionBank[]> {
  const res = await request.get('/question-banks')
  // Handle pagination response if needed, assuming array for now or data.content
  return Array.isArray(res) ? (res as QuestionBank[]) : (res as any)?.content || []
}

export async function deleteQuestion(id: number): Promise<void> {
  await request.delete(`/question-banks/${id}`)
}
