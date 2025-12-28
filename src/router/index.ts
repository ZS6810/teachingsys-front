import { createRouter, createWebHistory } from 'vue-router'
import { me } from '@/api/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/student/home' },
    { path: '/login', component: () => import('@/pages/Login.vue'), meta: { public: true, title: '登录' } },
    { path: '/register', component: () => import('@/pages/Register.vue'), meta: { public: true, title: '注册' } },
    {
      path: '/student',
      component: () => import('@/layouts/StudentLayout.vue'),
      meta: { role: 'student' },
      children: [
        { path: '', redirect: '/student/home' },
        { path: 'home', component: () => import('@/pages/StudentHome.vue'), meta: { title: '首页' } },
        { path: 'courses', component: () => import('@/pages/StudentCourses.vue'), meta: { title: '浏览课程' } },
        { path: 'course/:id', component: () => import('@/pages/StudentCourseDetail.vue'), meta: { title: '课程详情' } },
        { path: 'my-courses', component: () => import('@/pages/StudentMyCourses.vue'), meta: { title: '我的课程' } },
        { path: 'learn/:courseId', component: () => import('@/pages/StudentLearn.vue'), meta: { title: '学习课程' } },
        { path: 'assignments', component: () => import('@/pages/StudentAssignments.vue'), meta: { title: '作业与考试' } },
        { path: 'assignments/:id/take', component: () => import('@/pages/StudentAssignmentTake.vue'), meta: { title: '进行作业' } },
        { path: 'discussions', component: () => import('@/pages/StudentDiscussions.vue'), meta: { title: '讨论区' } },
        { path: 'progress', component: () => import('@/pages/StudentProgress.vue'), meta: { title: '学习进度' } },
        { path: 'recommendations', component: () => import('@/pages/StudentRecommendations.vue'), meta: { title: '猜你喜欢' } },
      ],
    },
    {
      path: '/teacher',
      component: () => import('@/layouts/TeacherLayout.vue'),
      meta: { role: 'teacher' },
      children: [
        { path: '', redirect: '/teacher/home' },
        { path: 'home', component: () => import('@/pages/TeacherHome.vue'), meta: { title: '教师首页' } },
        { path: 'courses', component: () => import('@/pages/TeacherCourses.vue'), meta: { title: '课程管理' } },
        { path: 'courses/:id/edit', component: () => import('@/pages/TeacherCourseEdit.vue'), meta: { title: '编辑课程' } },
        { path: 'courses/:id/content', component: () => import('@/pages/TeacherCourseContent.vue'), meta: { title: '内容管理' } },
        { path: 'assignments', component: () => import('@/pages/TeacherAssignments.vue'), meta: { title: '作业与考试' } },
        { path: 'assignments/publish', component: () => import('@/pages/TeacherAssignmentPublish.vue'), meta: { title: '发布作业' } },
        { path: 'assignments/:id/grading', component: () => import('@/pages/TeacherAssignmentGrading.vue'), meta: { title: '作业评分' } },
        { path: 'students', component: () => import('@/pages/TeacherStudents.vue'), meta: { title: '学生管理' } },
        { path: 'discussions', component: () => import('@/pages/TeacherDiscussions.vue'), meta: { title: '讨论区' } },
      ],
    },
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { role: 'admin' },
      children: [
        { path: '', redirect: '/admin/home' },
        { path: 'home', component: () => import('@/pages/AdminHome.vue'), meta: { title: '管理员首页' } },
        { path: 'users', component: () => import('@/pages/AdminUsers.vue'), meta: { title: '用户管理' } },
        { path: 'teacher-review', component: () => import('@/pages/AdminTeacherReview.vue'), meta: { title: '教师审核' } },
        { path: 'course-review', component: () => import('@/pages/AdminCourseReview.vue'), meta: { title: '课程审核' } },
        { path: 'settings', component: () => import('@/pages/AdminSettings.vue'), meta: { title: '系统设置' } },
        { path: 'data', component: () => import('@/pages/AdminData.vue'), meta: { title: '数据维护' } },
        { path: 'reports', component: () => import('@/pages/AdminReports.vue'), meta: { title: '统计报表' } },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/login' },
  ],
})

function clearAuth() {
  localStorage.removeItem('token')
  localStorage.removeItem('userType')
  localStorage.removeItem('userId')
  localStorage.removeItem('username')
  localStorage.removeItem('realName')
}

router.beforeEach(async (to, from) => {
  console.log('[Router Guard] Navigating from:', from.path, 'to:', to.path)
  
  if (to.meta?.public) {
    console.log('[Router Guard] Public route, allowing.')
    return true
  }
  
  // SESSION-BASED AUTH UPDATE:
  // The backend uses HttpSession (Cookies), not JWT Headers.
  // So we don't check for 'token' in localStorage.
  // Instead, we check if we have user info, or try to fetch it via me().
  
  // const token = localStorage.getItem('token')
  // console.log('[Router Guard] Token present:', !!token)
  // if (!token) { ... } <-- Removed strict token check

  let userType = localStorage.getItem('userType') as 'student' | 'teacher' | 'admin' | null
  console.log('[Router Guard] userType from storage:', userType)
  
  if (!userType) {
    console.log('[Router Guard] No userType, fetching profile (Session check)...')
    try {
      const profile = await me()
      userType = (profile.userType || 'student') as any
      localStorage.setItem('userType', userType)
      if (profile.userId != null) localStorage.setItem('userId', String(profile.userId))
      if (profile.username) localStorage.setItem('username', profile.username)
      if (profile.realName) localStorage.setItem('realName', profile.realName)
      console.log('[Router Guard] Profile fetched, session is valid. userType:', userType)
    } catch (e) {
      console.error('[Router Guard] Session invalid (Profile fetch failed):', e)
      clearAuth()
      return { path: '/login' }
    }
  }

  const role = to.matched.find((r) => r.meta?.role)?.meta?.role as any
  console.log('[Router Guard] Route role requirement:', role)
  
  // Allow teachers to access student pages for testing/viewing, or handle more gracefully
  // But strictly, if role mismatch, redirect.
  // The issue might be that userType is stored as 'teacher' but role is 'student' for some shared pages?
  // No, the paths are distinct /student vs /teacher.
  
  // Debug log to see why it might redirect back
  // console.log('Guard:', { path: to.path, role, userType })

  if (role && userType && role !== userType) {
    console.log('[Router Guard] Role mismatch. User:', userType, 'Required:', role)
    // Prevent infinite redirect loops
    const target = userType === 'teacher' ? '/teacher/home' : userType === 'admin' ? '/admin/home' : '/student/home'
    if (to.path === target) {
      console.log('[Router Guard] Already at target, allowing.')
      return true
    }
    console.log('[Router Guard] Redirecting to target:', target)
    return { path: target }
  }

  if (to.path === '/' || to.path === '/student' || to.path === '/teacher' || to.path === '/admin') {
    const target = userType === 'teacher' ? '/teacher/home' : userType === 'admin' ? '/admin/home' : '/student/home'
    console.log('[Router Guard] Root/Base path hit, redirecting to:', target)
    return { path: target }
  }
  
  console.log('[Router Guard] Allowing navigation.')
  return true
})

export default router
