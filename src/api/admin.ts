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
export async function getUsers(page?: number, size?: number): Promise<ResponseEntityPageUser> {
  const params: any = {}
  if (page !== undefined) params.page = page
  if (size !== undefined) params.size = size
  const res = await request.get('/users', { params })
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

export async function updateCourseStatus(id: number, status: Course['status'], rejectionReason?: string, existingCourse?: Partial<Course>): Promise<ResponseEntityCourse> {
  const body: Partial<Course> = existingCourse ? { ...existingCourse } : {}
  body.status = status
  if (rejectionReason) body.rejectionReason = rejectionReason
  // Ensure ID is present
  body.id = id
  
  // If existingCourse wasn't provided or lacks essential fields like courseName, 
  // we might want to fetch it first, but typically the caller should provide it to avoid extra requests.
  // However, the error 'not-null property references a null or transient value: com.teach.teachingsys.entity.Course.courseName'
  // strongly suggests the backend expects the full object for a PUT update.
  // If the caller didn't provide enough data, we should probably fetch it here if we wanted to be robust,
  // but better to just update the signature and have the caller pass the full object.
  
  const res = await request.put(`/courses/${id}`, body)
  return res as ResponseEntityCourse
}

// System
export async function exportSql(): Promise<Blob> {
  const res = await request.get('/system/export-sql', { responseType: 'blob' })
  return res as unknown as Blob
}

