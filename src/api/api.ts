import request from './request'
import type {
  Course,
  ResponseEntityCourse,
  ResponseEntityPageCourse,
  ListCourse,
  Chapter,
  ResponseEntityChapter,
  ResponseEntityPageChapter,
  ListChapter,
  CourseMaterial,
  ResponseEntityCourseMaterial,
  ResponseEntityPageCourseMaterial,
  ListCourseMaterial,
} from './types'

export async function createCourse(body: Course): Promise<ResponseEntityCourse> {
  const res = await request.post<ResponseEntityCourse>('/courses', body)
  return res.data
}

export async function getCourses(): Promise<ResponseEntityPageCourse> {
  const res = await request.get<ResponseEntityPageCourse>('/courses')
  return res.data
}

export async function getCourseById(id: number): Promise<ResponseEntityCourse> {
  const res = await request.get<ResponseEntityCourse>(`/courses/${id}`)
  return res.data
}

export async function updateCourse(id: number, body: Course): Promise<ResponseEntityCourse> {
  const res = await request.put<ResponseEntityCourse>(`/courses/${id}`, body)
  return res.data
}

export async function deleteCourse(id: number): Promise<void> {
  await request.delete(`/courses/${id}`)
}

export async function getCoursesByTeacherId(teacherId: number): Promise<ListCourse[]> {
  const res = await request.get<ListCourse[]>(`/courses/teacher/${teacherId}`)
  return res.data
}

export async function createChapter(body: Chapter): Promise<ResponseEntityChapter> {
  const res = await request.post<ResponseEntityChapter>('/chapters', body)
  return res.data
}

export async function getChapters(): Promise<ResponseEntityPageChapter> {
  const res = await request.get<ResponseEntityPageChapter>('/chapters')
  return res.data
}

export async function getChapterById(id: number): Promise<ResponseEntityChapter> {
  const res = await request.get<ResponseEntityChapter>(`/chapters/${id}`)
  return res.data
}

export async function updateChapter(id: number, body: Chapter): Promise<ResponseEntityChapter> {
  const res = await request.put<ResponseEntityChapter>(`/chapters/${id}`, body)
  return res.data
}

export async function deleteChapter(id: number): Promise<void> {
  await request.delete(`/chapters/${id}`)
}

export async function getChaptersByCourseId(courseId: number): Promise<ListChapter[]> {
  const res = await request.get<ListChapter[]>(`/chapters/course/${courseId}`)
  return res.data
}

export async function getChaptersByParentId(parentId: number): Promise<ListChapter[]> {
  const res = await request.get<ListChapter[]>(`/chapters/parent/${parentId}`)
  return res.data
}

export async function createCourseMaterial(
  body: CourseMaterial,
): Promise<ResponseEntityCourseMaterial> {
  const res = await request.post<ResponseEntityCourseMaterial>('/course-materials', body)
  return res.data
}

export async function getCourseMaterials(): Promise<ResponseEntityPageCourseMaterial> {
  const res = await request.get<ResponseEntityPageCourseMaterial>('/course-materials')
  return res.data
}

export async function getCourseMaterialById(id: number): Promise<ResponseEntityCourseMaterial> {
  const res = await request.get<ResponseEntityCourseMaterial>(`/course-materials/${id}`)
  return res.data
}

export async function updateCourseMaterial(
  id: number,
  body: CourseMaterial,
): Promise<ResponseEntityCourseMaterial> {
  const res = await request.put<ResponseEntityCourseMaterial>(`/course-materials/${id}`, body)
  return res.data
}

export async function deleteCourseMaterial(id: number): Promise<void> {
  await request.delete(`/course-materials/${id}`)
}

export async function getCourseMaterialsByChapterId(chapterId: number): Promise<ListCourseMaterial[]> {
  const res = await request.get<ListCourseMaterial[]>(`/course-materials/chapter/${chapterId}`)
  return res.data
}

