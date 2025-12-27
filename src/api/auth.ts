import request from '@/utils/request'
import type { AuthResponse } from '@/types'

export async function register(body: {
  username: string
  password: string
  email?: string
  realName?: string
  phone?: string
  userType?: 'student' | 'teacher' | 'admin'
  qualificationProof?: string
}): Promise<AuthResponse> {
  const res = await request.post('/auth/register', body)
  return res as AuthResponse
}

export async function login(body: { username: string; password: string }): Promise<AuthResponse> {
  const res = await request.post('/auth/login', body)
  return res as AuthResponse
}

export async function logout(): Promise<void> {
  await request.post('/auth/logout')
}

export async function me(): Promise<AuthResponse> {
  const res = await request.get('/auth/me')
  return res as AuthResponse
}
