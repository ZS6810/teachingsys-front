import request from '@/utils/request'
import type { GraphCourseRecommendationDto } from '@/types'

export async function getRecommendations(studentId: number): Promise<GraphCourseRecommendationDto[]> {
  const res = await request.get(`/recommendations/${studentId}`)
  return Array.isArray(res) ? (res as GraphCourseRecommendationDto[]) : []
}
