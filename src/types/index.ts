export type ApiResponse<T> = {
  success: boolean
  message: string
  data: T
}

export interface Sort {
  direction?: 'ASC' | 'DESC'
  property?: string
  ignoreCase?: boolean
  nullHandling?: 'NATIVE' | 'NULLS_FIRST' | 'NULLS_LAST'
  ascending?: boolean
  descending?: boolean
}

export interface Pageable {
  paged?: boolean
  unpaged?: boolean
  pageNumber?: number
  pageSize?: number
  offset?: number
  sort?: Sort[]
}

export interface User {
  id?: number
  username?: string
  password?: string
  email?: string
  realName?: string
  phone?: string
  avatar?: string
  userType?: 'student' | 'teacher' | 'admin'
  status?: 'active' | 'inactive' | 'pending'
  qualificationProof?: string
  lastLoginTime?: string
  createdTime?: string
  updatedTime?: string
}

export interface AuthResponse {
  userId?: number
  username?: string
  email?: string
  realName?: string
  userType?: 'student' | 'teacher' | 'admin'
  status?: 'active' | 'inactive' | 'pending'
  roles?: string[]
  message?: string
}

export interface Course {
  id?: number
  teacher?: User
  teacherName?: string
  teacherAvatar?: string
  courseName?: string
  description?: string
  price?: number
  category?: string
  coverImage?: string
  status?: 'draft' | 'pending' | 'approved' | 'rejected' | 'published'
  level?: 'beginner' | 'intermediate' | 'advanced'
  totalStudents?: number
  averageRating?: number
  reviewCount?: number
  statsUpdatedTime?: string
  approvalTime?: string
  rejectionReason?: string
  createdTime?: string
  updatedTime?: string
}

export type ResponseEntityApiResponseAuthResponse = ApiResponse<AuthResponse>

export interface Post {
  id?: number
  course?: Course
  author?: User
  authorName?: string
  authorAvatar?: string
  title?: string
  content?: string
  postType?: 'discussion' | 'question' | 'announcement'
  status?: 'normal' | 'pinned' | 'deleted'
  viewCount?: number
  replyCount?: number
  hotScore?: number
  statsUpdatedTime?: string
  lastReplyTime?: string
  lastReplyAuthorName?: string
  createdTime?: string
  updatedTime?: string
}

export interface RegisterRequest {
  username?: string
  password?: string
  email?: string
  realName?: string
  phone?: string
  userType?: 'student' | 'teacher' | 'admin'
  qualificationProof?: string
}

export interface Comment {
  id?: number
  post?: Post
  user?: User
  parent?: Comment
  content?: string
  status?: 'normal' | 'deleted'
  likeCount?: number
  createdTime?: string
  updatedTime?: string
}

export interface LoginRequest {
  username?: string
  password?: string
}

export type ResponseEntityComment = Comment
export type ResponseEntityApiResponseVoid = ApiResponse<null>
export type ListComment = Comment

export interface Page<T> {
  content?: T[]
  pageable?: Pageable
  total?: number
  empty?: boolean
  number?: number
  size?: number
  numberOfElements?: number
  sort?: Sort[]
  first?: boolean
  last?: boolean
  totalPages?: number
  totalElements?: number
}

export type ResponseEntityPageComment = Page<Comment>
export type ResponseEntityCourse = Course
export type ListCourse = Course
export type ResponseEntityPageCourse = Page<Course>
export type ResponseEntityPost = Post
export type ListPost = Post
export type ResponseEntityPagePost = Page<Post>

export interface Chapter {
  id?: number
  course?: Course
  chapterName?: string
  chapterOrder?: number
  description?: string
  parent?: Chapter
  isPublic?: boolean
  createdTime?: string
  updatedTime?: string
}

export interface CourseMaterial {
  id?: number
  chapter?: Chapter
  materialName?: string
  materialType?: 'video' | 'ppt' | 'pdf' | 'doc' | 'text'
  fileUrl?: string
  fileSize?: number
  duration?: number
  description?: string
  downloadCount?: number
  viewCount?: number
  isFree?: boolean
  materialOrder?: number
  createdTime?: string
  updatedTime?: string
}

export type ResponseEntityCourseMaterial = CourseMaterial
export type ListCourseMaterial = CourseMaterial
export type ResponseEntityPageCourseMaterial = Page<CourseMaterial>

export interface Role {
  id?: number
  roleName?: string
  roleCode?: string
  description?: string
  permissions?: string
  createdTime?: string
}

export type ResponseEntityUserRole = UserRole

export interface UserRole {
  id?: number
  user?: User
  role?: Role
  createdTime?: string
}

export type ListUserRole = UserRole
export type ResponseEntityPageUserRole = Page<UserRole>

export interface Assignment {
  id?: number
  course?: Course
  title?: string
  description?: string
  assignmentType?: 'homework' | 'exam'
  startTime?: string
  deadline?: string
  totalScore?: number
  passingScore?: number
  timeLimit?: number
  maxAttempts?: number
  submissionCount?: number
  gradedCount?: number
  averageScore?: number
  highestScore?: number
  lowestScore?: number
  statsUpdatedTime?: string
  status?: 'draft' | 'published' | 'closed'
  createdTime?: string
  updatedTime?: string
}

export type ResponseEntityAssignmentSubmission = AssignmentSubmission

export interface AssignmentSubmission {
  id?: number
  assignment?: Assignment
  student?: User
  grader?: User
  attemptNumber?: number
  submittedTime?: string
  totalScore?: number
  autoGradedScore?: number
  teacherFeedback?: string
  gradedTime?: string
  submissionData?: string
  hasQuestionSnapshot?: boolean
  status?: 'submitted' | 'graded' | 'returned'
}

export type ListAssignmentSubmission = AssignmentSubmission
export type ResponseEntityPageAssignmentSubmission = Page<AssignmentSubmission>

export interface Exam {
  id?: number
  assignment?: Assignment
  shuffleQuestions?: boolean
  showCorrectAnswer?: boolean
  allowReview?: boolean
  settings?: string
}

export interface QuestionBank {
  id?: number
  questionType?: 'choice' | 'short_answer'
  questionText?: string
  difficulty?: 'easy' | 'medium' | 'hard'
  score?: number
  explanation?: string
  tags?: string
  createdTime?: string
  updatedTime?: string
}

export type ResponseEntityExamBank = ExamBank

export interface ExamBank {
  id?: number
  exam?: Exam
  question?: QuestionBank
  questionOrder?: number
}

export type ListExamBank = ExamBank
export type ResponseEntityPageExamBank = Page<ExamBank>
export type ResponseEntityChoiceQuestion = ChoiceQuestion

export interface ChoiceQuestion {
  id?: number
  question?: QuestionBank
  optionA?: string
  optionB?: string
  optionC?: string
  optionD?: string
  optionE?: string
  optionF?: string
  correctAnswer?: string
  isMultiple?: boolean
}

export type ResponseEntityPageChoiceQuestion = Page<ChoiceQuestion>
export type ResponseEntityExam = Exam
export type ResponseEntityPageExam = Page<Exam>
export type ResponseEntityChapter = Chapter
export type ListChapter = Chapter
export type ResponseEntityPageChapter = Page<Chapter>
export type ResponseEntityAssignmentBank = AssignmentBank

export interface AssignmentBank {
  id?: number
  assignment?: Assignment
  question?: QuestionBank
  questionOrder?: number
}

export type MapString = Record<string, string>
export type ListAssignmentBank = AssignmentBank
export type ResponseEntityApiResponseMapString = ApiResponse<MapString>
export type ResponseEntityPageAssignmentBank = Page<AssignmentBank>

export type Key = Record<string, never>
export type ResponseEntityUserCourse = UserCourse
export type MapObject = Record<string, unknown>

export interface UserCourse {
  id?: number
  user?: User
  course?: Course
  enrolledTime?: string
  progressRate?: number
  completedChapters?: number
  totalChapters?: number
  completedMaterials?: number
  totalMaterials?: number
  progressUpdatedTime?: string
  lastAccessed?: string
  completionTime?: string
  status?: 'active' | 'completed' | 'dropped'
}

export type ResponseEntityApiResponseMapObject = ApiResponse<MapObject>
export type ListUserCourse = UserCourse
export type ResponseEntityPageUserCourse = Page<UserCourse>
export type ResponseEntityAssignment = Assignment
export type ListAssignment = Assignment
export type ResponseEntityPageAssignment = Page<Assignment>
export type PageCourse = Page<Course>
export type ResponseEntityShortAnswerQuestion = ShortAnswerQuestion
export type ResponseEntityApiResponsePageCourse = ApiResponse<PageCourse>

export interface ShortAnswerQuestion {
  id?: number
  question?: QuestionBank
  referenceAnswer?: string
  answerLengthLimit?: number
}

export type ResponseEntityPageShortAnswerQuestion = Page<ShortAnswerQuestion>
export type ResponseEntityRole = Role
export type ResponseEntityPageRole = Page<Role>
export type ResponseEntityQuestionBank = QuestionBank
export type ResponseEntityPageQuestionBank = Page<QuestionBank>
export type ResponseEntityUser = User
export type ResponseEntityPageUser = Page<User>

export interface LearningProgress {
  id?: number
  user?: User
  course?: Course
  courseName?: string
  chapter?: Chapter
  chapterName?: string
  material?: CourseMaterial
  materialName?: string
  materialType?: 'video' | 'ppt' | 'pdf' | 'doc' | 'text'
  progressType?: 'chapter' | 'material'
  status?: 'not_started' | 'in_progress' | 'completed'
  completionPercentage?: number
  videoWatchTime?: number
  totalVideoTime?: number
  lastStudiedTime?: string
  completedTime?: string
  notes?: string
}

export type ResponseEntityLearningProgress = LearningProgress
export type ResponseEntityApiResponseCourse = ApiResponse<Course>
export type ListLearningProgress = LearningProgress
export type ResponseEntityApiResponseListCourse = ApiResponse<Course[]>
export type ResponseEntityPageLearningProgress = Page<LearningProgress>
export type ResponseEntityApiResponseListUser = ApiResponse<User[]>
export type ResponseEntityApiResponseUser = ApiResponse<User>
export type ResponseEntityApiResponseUserCourse = ApiResponse<UserCourse>
export type ResponseEntityApiResponseListUserCourse = ApiResponse<UserCourse[]>
export type ResponseEntityApiResponseBoolean = ApiResponse<boolean>
export type ResponseEntityApiResponseLearningProgress = ApiResponse<LearningProgress>
export type ResponseEntityApiResponseListLearningProgress = ApiResponse<LearningProgress[]>
export type ResponseEntityApiResponseAssignmentSubmission = ApiResponse<AssignmentSubmission>
export type ResponseEntityApiResponseListAssignmentSubmission = ApiResponse<AssignmentSubmission[]>

export interface GraphCourseRecommendationDto {
  id: number
  name: string
  frequency: number
}


