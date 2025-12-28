import request from '@/utils/request'
import type { QuestionBank, ChoiceQuestion } from '@/types'

export async function createQuestion(body: QuestionBank): Promise<QuestionBank> {
  const res = await request.post('/question-banks', body)
  return res as QuestionBank
}

export async function getQuestions(): Promise<QuestionBank[]> {
  const res = await request.get('/question-banks')
  // Handle pagination response if needed, assuming array for now or data.content
  return Array.isArray(res) ? (res as QuestionBank[]) : (res as any)?.content || []
}

export async function getChoiceQuestionByQuestionId(questionId: number): Promise<ChoiceQuestion> {
  const res = await request.get(`/choice-questions/question/${questionId}`)
  return res as ChoiceQuestion
}

export async function importQuestions(body: { courseId?: number; assignmentId?: number; questions: any[] }): Promise<any> {
  return await request.post('/questions/import', body)
}
