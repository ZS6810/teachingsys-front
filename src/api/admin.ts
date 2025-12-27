import request from '@/utils/request'
import type {
  User,
  ResponseEntityUser,
  ResponseEntityPageUser,
  Role,
  ResponseEntityRole,
  ResponseEntityPageRole,
  UserRole,
  ResponseEntityUserRole,
  ResponseEntityPageUserRole,
  Course,
  ResponseEntityCourse,
  ResponseEntityPageCourse,
  ListCourse,
} from '@/types'

// Users
export async function getUsers(): Promise<ResponseEntityPageUser> {
  const res = await request.get('/users')
  return res as ResponseEntityPageUser
}

export async function createUser(body: User): Promise<ResponseEntityUser> {
  const res = await request.post('/users', body)
  return res as ResponseEntityUser
}

export async function updateUser(id: number, body: Partial<User>): Promise<ResponseEntityUser> {
  const res = await request.put(`/users/${id}`, body)
  return res as ResponseEntityUser
}

export async function deleteUser(id: number): Promise<void> {
  await request.delete(`/users/${id}`)
}

export async function getUserById(id: number): Promise<ResponseEntityUser> {
  const res = await request.get(`/users/${id}`)
  return res as ResponseEntityUser
}

// Roles
export async function getRoles(): Promise<ResponseEntityPageRole> {
  const res = await request.get('/roles')
  return res as ResponseEntityPageRole
}

export async function createRole(body: Role): Promise<ResponseEntityRole> {
  const res = await request.post('/roles', body)
  return res as ResponseEntityRole
}

export async function updateRole(id: number, body: Partial<Role>): Promise<ResponseEntityRole> {
  const res = await request.put(`/roles/${id}`, body)
  return res as ResponseEntityRole
}

export async function deleteRole(id: number): Promise<void> {
  await request.delete(`/roles/${id}`)
}

// UserRoles
export async function getUserRoles(): Promise<ResponseEntityPageUserRole> {
  const res = await request.get('/user-roles')
  return res as ResponseEntityPageUserRole
}

export async function getUserRolesByUserId(userId: number): Promise<UserRole[]> {
  const res = await request.get(`/user-roles/user/${userId}`)
  return Array.isArray(res) ? (res as UserRole[]) : (res as any)?.content || []
}

export async function createUserRole(body: UserRole): Promise<ResponseEntityUserRole> {
  const res = await request.post('/user-roles', body)
  return res as ResponseEntityUserRole
}

export async function deleteUserRole(id: number): Promise<void> {
  await request.delete(`/user-roles/${id}`)
}

// Courses for review
export async function getAllCourses(): Promise<ResponseEntityPageCourse> {
  const res = await request.get('/courses')
  return res as ResponseEntityPageCourse
}

export async function updateCourseStatus(id: number, status: Course['status'], rejectionReason?: string): Promise<ResponseEntityCourse> {
  const body: Partial<Course> = { status }
  if (rejectionReason) body.rejectionReason = rejectionReason
  const res = await request.put(`/courses/${id}`, body)
  return res as ResponseEntityCourse
}

// System
export async function exportSql(): Promise<Blob> {
  const res = await request.get('/system/export-sql', { responseType: 'blob' })
  return res as unknown as Blob
}

