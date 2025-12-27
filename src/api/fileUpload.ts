import request from '@/utils/request'
import type { MapString } from '@/types'

export async function uploadAvatar(file: File): Promise<MapString> {
  const form = new FormData()
  form.append('file', file)
  const res = await request.post('/upload/avatar', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res as MapString
}

export async function uploadCourseMaterial(file: File): Promise<MapString> {
  const form = new FormData()
  form.append('file', file)
  const res = await request.post('/upload/course-material', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res as MapString
}

export async function uploadQualificationProof(file: File): Promise<MapString> {
  const form = new FormData()
  form.append('file', file)
  const res = await request.post('/upload/qualification-proof', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res as MapString
}

export async function uploadCourseCover(file: File): Promise<MapString> {
  const form = new FormData()
  form.append('file', file)
  const res = await request.post('/upload/course-cover', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res as MapString
}

