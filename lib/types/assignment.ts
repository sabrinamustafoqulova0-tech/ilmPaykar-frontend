export type AssignmentType = 'file_upload' | 'text_submission' | 'link_submission'
export type AssignmentStatus = 'draft' | 'submitted' | 'graded' | 'returned'

export interface FileInfo {
  name: string
  url: string
  size: number
  uploaded_at: string
}

export interface AssignmentCreate {
  course_module_id?: number | null
  title_ru: string
  title_tj: string
  description_ru?: string | null
  description_tj?: string | null
  instructions_ru?: string | null
  instructions_tj?: string | null
  assignment_type: AssignmentType
  max_points?: number
  passing_points?: number
  max_file_size_mb?: number
  allowed_extensions?: string | null
  max_files?: number
  allow_late_submission?: boolean
  late_penalty_percent?: number
  max_late_days?: number
  allow_resubmission?: boolean
  max_submissions?: number
  require_grading?: boolean
  rubric_json?: string | null
  default_deadline_days?: number | null
}

export interface AssignmentUpdate extends Partial<AssignmentCreate> {
  is_active?: boolean | null
}

export interface AssignmentRead {
  id: number
  course_module_id: number | null
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  instructions_ru: string | null
  instructions_tj: string | null
  assignment_type: AssignmentType
  max_points: number
  passing_points: number
  max_file_size_mb: number
  allowed_extensions: string | null
  max_files: number
  allow_late_submission: boolean
  late_penalty_percent: number
  max_late_days: number
  allow_resubmission: boolean
  max_submissions: number
  require_grading: boolean
  rubric: Record<string, any> | null
  default_deadline_days: number | null
  is_active: boolean
  is_published: boolean
  submissions_count: number
  pending_grading_count: number
  created_at: string
  published_at: string | null
}

export interface AssignmentSubmitCreate {
  text_response?: string | null
  link_url?: string | null
  files?: FileInfo[] | null
  submit?: boolean
}

export interface AssignmentGrade {
  points_earned: number
  feedback?: string | null
  rubric_scores?: Record<string, number> | null
  return_for_revision?: boolean
}

export interface AssignmentSubmissionRead {
  id: number
  assignment_id: number
  user_id: number
  submission_number: number
  status: AssignmentStatus
  text_response: string | null
  link_url: string | null
  files: FileInfo[]
  submitted_at: string | null
  is_late: boolean
  days_late: number
  points_earned: number | null
  passed: boolean | null
  grader_feedback: string | null
  graded_at: string | null
  created_at: string
  updated_at: string
}
