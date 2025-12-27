import request from '@/utils/request'
import type { MapObject } from '@/types'

export async function getEnrollmentStatistics(courseId?: number): Promise<MapObject> {
  const res = await request.get('/statistics/enrollment', { params: { courseId } })
  return res as MapObject
}

export async function getRevenueStatistics(courseId?: number, startDate?: string, endDate?: string): Promise<MapObject> {
  const res = await request.get('/statistics/revenue', { params: { courseId, startDate, endDate } })
  return res as MapObject
}

export async function getLearningStatistics(studentId?: number, courseId?: number): Promise<MapObject> {
  const res = await request.get('/statistics/learning', { params: { studentId, courseId } })
  return res as MapObject
}

export async function getCourseComprehensive(courseId: number): Promise<MapObject> {
  const res = await request.get(`/statistics/course/${courseId}/comprehensive`)
  return res as MapObject
}

