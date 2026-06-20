export type CourseStatus = 'draft' | 'published' | 'archived'
export type CourseType   = 'standard' | 'scorm' | 'video'
export type ModuleType   = 'video' | 'scorm' | 'h5p' | 'quiz' | 'survey' | 'assignment' | 'text' | 'file'
export type ActivityKey  = ModuleType | string

export interface CourseModuleIdentityLike {
  activity_key?: string | null
  module_type?: string | null
}

export function getCourseModuleActivityKey(module: CourseModuleIdentityLike): string {
  if (typeof module.activity_key === 'string' && module.activity_key.trim().length > 0) {
    return module.activity_key
  }
  if (typeof module.module_type === 'string' && module.module_type.trim().length > 0) {
    return module.module_type
  }
  return 'text'
}

// Legacy alias kept so learner pages don't break
export type Course = CourseListItem

export interface CourseListItem {
  id: number
  title_ru: string
  title_tj: string
  short_description_ru: string | null
  cover_url: string | null
  course_type: CourseType
  status: CourseStatus
  estimated_minutes: number
  modules_count: number
  created_at: string
  // optional fields some endpoints may include
  enrolled_count?: number
  completion_rate?: number
  // legacy aliases
  thumbnail_url?: string | null
  duration_minutes?: number | null
  description_ru?: string | null
  description_tj?: string | null
}

export interface CourseDetail {
  id: number
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  short_description_ru: string | null
  short_description_tj: string | null
  cover_url: string | null
  course_type: CourseType
  status: CourseStatus
  estimated_minutes: number
  version: number
  completion_threshold: number
  completion_points: number
  certificate_enabled: boolean
  category_id: number | null
  is_public: boolean
  created_by: number
  published_at: string | null
  created_at: string
  updated_at: string
  modules_count: number
  modules: CourseModule[]
  creator_name: string | null
  category_name: string | null
  // legacy alias
  duration_minutes?: number | null
}

export interface CourseModule {
  id: number
  course_id: number
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  activity_key?: ActivityKey | null
  module_type: ModuleType
  estimated_minutes: number
  is_required: boolean
  completion_type: string
  pass_score: number | null
  min_watch_percent: number | null
  sort_order: number
  content_id: number | null
  text_content_ru: string | null
  text_content_tj: string | null
  config_json?: Record<string, unknown> | null
  is_active: boolean
  created_at: string
  // legacy aliases
  order?: number
  content_type?: string
  duration_minutes?: number | null
  is_completed?: boolean
}

export interface Category {
  id: number
  code: string
  name_ru: string
  name_tj: string
  parent_id: number | null
  sort_order: number
  is_active: boolean
}

export interface CourseVersion {
  id: number
  course_id: number
  version: number
  title_ru: string
  title_tj: string
  change_summary: string | null
  changed_by: number
  changed_at: string
  modules_count: number
}

export interface CourseVersionsResponse {
  course_id: number
  current_version: number
  versions: CourseVersion[]
}

// API input types
export interface CourseCreateData {
  title_ru: string
  title_tj: string
  short_description_ru?: string
  short_description_tj?: string
  description_ru?: string
  description_tj?: string
  course_type?: CourseType
  estimated_minutes?: number
  category_id?: number | null
  is_public?: boolean
  completion_threshold?: number
  completion_points?: number
  certificate_enabled?: boolean
  target_roles?: number[] | null
  target_stores?: number[] | null
}

export interface CourseUpdateData {
  title_ru?: string
  title_tj?: string
  short_description_ru?: string | null
  short_description_tj?: string | null
  description_ru?: string | null
  description_tj?: string | null
  cover_url?: string | null
  estimated_minutes?: number
  category_id?: number | null
  is_public?: boolean
  completion_threshold?: number
  completion_points?: number
  certificate_enabled?: boolean
}

export interface ModuleCreateData {
  title_ru: string
  title_tj: string
  activity_key?: ActivityKey
  module_type: ModuleType
  estimated_minutes?: number
  is_required?: boolean
  description_ru?: string
  description_tj?: string
  content_id?: number | null
  config_json?: Record<string, unknown> | null
  text_content_ru?: string | null
  text_content_tj?: string | null
}

export interface ModuleUpdateData {
  title_ru?: string
  title_tj?: string
  activity_key?: ActivityKey
  module_type?: ModuleType
  estimated_minutes?: number
  is_required?: boolean
  description_ru?: string | null
  description_tj?: string | null
  content_id?: number | null
  config_json?: Record<string, unknown> | null
  text_content_ru?: string | null
  text_content_tj?: string | null
  sort_order?: number
}

// My enrolled learning path (from GET /enrollments/my)
export interface MyEnrolledPath {
  id: number
  learning_path_id: number
  learning_path_title_ru: string
  learning_path_title_tj: string
  learning_path_cover_url: string | null
  status: string
  progress_percent: number
  completed_courses: number
  total_courses: number
  deadline_at: string | null
  days_remaining: number | null
  is_overdue: boolean
  next_course_id: number | null
  next_course_title: string | null
}

// Legacy alias
export type LearningPath = MyEnrolledPath

export interface CourseProgress {
  id: number
  user_id: number
  course_id: number
  status: 'not_started' | 'in_progress' | 'completed'
  progress_percent: number
  completed_modules: number
  total_modules: number
  score: number | null
  passed: boolean | null
  time_spent_seconds: number
  started_at: string | null
  completed_at: string | null
}
