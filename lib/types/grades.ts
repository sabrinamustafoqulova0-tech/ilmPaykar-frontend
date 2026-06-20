export interface GradebookEntry {
  id: number
  user_id: number
  course_id: number | null
  course_module_id: number | null
  source_type: string
  source_id: number | null
  attempt_id: number | null
  submission_id: number | null
  earned_points: number
  max_points: number
  score_percent: number
  weight: number
  passed: boolean | null
  is_final: boolean
  graded_by: number | null
  graded_at: string
  metadata: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export interface UserGradebookResponse {
  user_id: number
  average_score: number | null
  courses_with_grade: number
  graded_items_count: number
  final_entries_count: number
  entries: GradebookEntry[]
}

export interface UserGradeSummary {
  user_id: number
  average_score: number | null
  courses_with_grade: number
  graded_items_count: number
  final_entries_count: number
}

export interface DailyGrade {
  id: number
  user_id: number
  course_id: number
  course_title_ru: string | null
  course_title_tj: string | null
  grade_value: number
  grade_date: string
  note: string | null
  graded_by: number
  graded_by_name: string | null
  created_at: string
  updated_at: string
  history: DailyGradeHistory[]
}

export interface DailyGradeHistory {
  id: number
  daily_grade_entry_id: number
  action: string
  previous_grade_value: number | null
  new_grade_value: number
  previous_note: string | null
  new_note: string | null
  changed_by: number
  changed_by_name: string | null
  changed_at: string
}

export interface DailyActivityEvent {
  event_type: string
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  happened_at: string
  course_id: number
  course_module_id: number | null
}

export interface DailyActiveCourse {
  course_id: number
  course_title_ru: string
  course_title_tj: string
  status: string
  progress_percent: number
  started_at: string | null
  completed_at: string | null
  last_accessed_at: string | null
  activity_count: number
  events: DailyActivityEvent[]
}

export interface DailyReportDateOption {
  date: string
  has_course_activity: boolean
  has_daily_grades: boolean
  activity_count: number
  grade_count: number
}

export interface UserDailyGradesResponse {
  user_id: number
  date: string
  had_course_activity: boolean
  daily_grades: DailyGrade[]
  active_courses: DailyActiveCourse[]
  available_dates: DailyReportDateOption[]
}

export interface ManualGradeCreate {
  user_id: number
  course_id?: number | null
  course_module_id?: number | null
  score_percent: number
  passed?: boolean | null
  weight?: number
  source_id?: number | null
  metadata?: Record<string, unknown> | null
}

export interface ManualGradeUpdate {
  course_id?: number | null
  course_module_id?: number | null
  score_percent: number
  passed?: boolean | null
  weight?: number
  source_id?: number | null
  metadata?: Record<string, unknown> | null
}

export interface DailyGradeCreate {
  user_id: number
  course_id: number
  grade_value: number
  grade_date: string
  note?: string | null
}

export interface UserCourseGrade {
  course_id: number
  course_title_ru: string
  course_title_tj: string
  course_cover_url: string | null
  status: string
  progress_percent: number
  completed_modules: number
  total_modules: number
  score: number | null
  passed: boolean | null
  started_at: string | null
  completed_at: string | null
  graded_items_count: number
  last_graded_at: string | null
}

export interface CourseGradeParticipant {
  progress_id: number
  user_id: number
  user_name: string
  avatar_url: string | null
  store_id: number | null
  store_name: string | null
  status: string
  progress_percent: number
  score: number | null
  passed: boolean | null
  graded_items_count: number
  last_graded_at: string | null
  started_at: string | null
  completed_at: string | null
  last_accessed_at: string | null
}

export interface AcademicLeaderboardEntry {
  rank: number
  user_id: number
  user_name: string
  store_id: number | null
  store_name: string | null
  average_score: number
  completed_courses: number
  graded_items_count: number
  last_graded_at: string | null
}

export interface AcademicLeaderboardResponse {
  period: string
  scope: string
  scope_id: number | null
  entries: AcademicLeaderboardEntry[]
  computed_at: string
}
