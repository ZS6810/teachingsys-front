import request from '@/utils/request'
import type { ResponseEntityPageQuestionBank, QuestionBank } from '@/types'

export async function getQuestionBanks(params?: { page?: number; size?: number; sort?: string[] }): Promise<ResponseEntityPageQuestionBank> {
  const res = await request.get('/question-banks', { params })
  return res as ResponseEntityPageQuestionBank
}

export async function updateQuestionBank(id: number, body: QuestionBank): Promise<QuestionBank> {
  const res = await request.put(`/question-banks/${id}`, body)
  return res as QuestionBank
}
