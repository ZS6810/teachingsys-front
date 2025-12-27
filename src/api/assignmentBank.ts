import request from '@/utils/request'
import type { AssignmentBank, ResponseEntityPageAssignmentBank, ListAssignmentBank } from '@/types'

export async function createAssignmentBank(assignmentId: number, questionId: number): Promise<AssignmentBank> {
  const body: AssignmentBank = { assignment: { id: assignmentId } as any, question: { id: questionId } as any }
  const res = await request.post('/assignment-banks', body)
  return res as AssignmentBank
}

export async function getAssignmentBanks(): Promise<ResponseEntityPageAssignmentBank> {
  const res = await request.get('/assignment-banks')
  return res as ResponseEntityPageAssignmentBank
}

export async function getAssignmentBanksByAssignmentId(assignmentId: number): Promise<ListAssignmentBank[]> {
  const res = await request.get(`/assignment-banks/assignment/${assignmentId}`)
  return res as ListAssignmentBank[]
}

export async function deleteAssignmentBank(id: number): Promise<void> {
  await request.delete(`/assignment-banks/${id}`)
}

