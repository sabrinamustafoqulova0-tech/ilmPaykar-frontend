export type LearningPathStatus = 'draft' | 'published' | 'archived'
export type EnrollmentStatus = 'assigned' | 'in_progress' | 'completed' | 'overdue' | 'cancelled'
export type ProgressStatus = 'not_started' | 'in_progress' | 'completed' | 'failed'

export interface LearningPathItem {
  id: number
  course_id: number
  sort_order: number
  is_required: boolean
  unlock_after_days: number
  deadline_days: number | null
  course_title_ru: string | null
  course_title_tj: string | null
  course_cover_url: string | null
  course_estimated_minutes: number
}

export interface LearningPathItemCreate {
  course_id: number
  is_required?: boolean
  unlock_after_days?: number
  deadline_days?: number | null
}

export interface LearningPathListItem {
  id: number
  title_ru: string
  title_tj: string
  cover_url: string | null
  status: LearningPathStatus
  estimated_days: number
  courses_count: number
  is_mandatory: boolean
  created_at: string
}

export interface LearningPathDetail extends LearningPathListItem {
  description_ru: string | null
  description_tj: string | null
  is_sequential: boolean
  target_role_id: number | null
  certificate_enabled: boolean
  created_by: number
  published_at: string | null
  items: LearningPathItem[]
  target_role_name: string | null
}

export interface LearningPathCreate {
  title_ru: string
  title_tj: string
  description_ru?: string | null
  description_tj?: string | null
  cover_url?: string | null
  estimated_days?: number
  is_sequential?: boolean
  target_role_id?: number | null
  is_mandatory?: boolean
  certificate_enabled?: boolean
  items?: LearningPathItemCreate[]
}

export interface LearningPathUpdate {
  title_ru?: string
  title_tj?: string
  description_ru?: string | null
  description_tj?: string | null
  cover_url?: string | null
  estimated_days?: number
  is_sequential?: boolean
  target_role_id?: number | null
  is_mandatory?: boolean
  certificate_enabled?: boolean
}

export interface EnrollmentRead {
  id: number
  user_id: number
  learning_path_id: number
  status: EnrollmentStatus
  progress_percent: number
  completed_courses: number
  total_courses: number
  assigned_at: string
  started_at: string | null
  deadline_at: string | null
  completed_at: string | null
  assigned_by: number | null
  assignment_type: string
}

export interface EnrollmentDetail extends EnrollmentRead {
  user_name: string | null
  learning_path_title: string | null
  days_remaining: number | null
  is_overdue: boolean
}

export interface MyEnrollmentRead {
  id: number
  learning_path_id: number
  learning_path_title_ru: string
  learning_path_title_tj: string
  learning_path_cover_url: string | null
  status: EnrollmentStatus
  progress_percent: number
  completed_courses: number
  total_courses: number
  deadline_at: string | null
  days_remaining: number | null
  is_overdue: boolean
  next_course_id: number | null
  next_course_title: string | null
}

export interface EnrollmentCreate {
  user_id: number
  learning_path_id: number
  deadline_at?: string | null
}

export interface BulkEnrollmentCreate {
  learning_path_id: number
  user_ids?: number[]
  role_id?: number | null
  store_id?: number | null
  deadline_at?: string | null
  deadline_days?: number | null
  send_notification?: boolean
}

export interface CourseProgressRead {
  id: number
  user_id: number
  course_id: number
  status: ProgressStatus
  progress_percent: number
  completed_modules: number
  total_modules: number
  score: number | null
  passed: boolean | null
  time_spent_seconds: number
  started_at: string | null
  completed_at: string | null
}
