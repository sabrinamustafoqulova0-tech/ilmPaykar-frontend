export type WizardStep = 'basic_info' | 'structure' | 'content' | 'completion' | 'targeting' | 'assignment' | 'preview'

export interface DraftCreateResponse {
  draft_id: number
  course_id: number | null
  current_step: WizardStep
}

export interface WizardState {
  draft_id: number
  course_id: number | null
  current_step: WizardStep
  completed_steps: WizardStep[]
  can_publish: boolean
  validation_errors: Record<string, string[]>
}

export interface DraftSaveResponse {
  success: boolean
  draft_id: number
  step: WizardStep
  validation_errors: string[]
  next_step: WizardStep | null
}

export interface BasicInfoData {
  title_ru: string
  title_tj: string
  description_ru?: string
  description_tj?: string
  short_description_ru?: string
  short_description_tj?: string
  cover_url?: string
  category_id?: number
  estimated_minutes?: number
  tags?: string[]
}

export interface ModuleStructureItem {
  id?: number
  temp_id?: string
  title_ru: string
  title_tj: string
  activity_key?: string
  module_type: string
  sort_order: number
  estimated_minutes: number
}

export interface ActivityTypeRead {
  key: string
  label_ru: string
  label_tj: string
  kind: 'resource' | 'activity'
  icon_key: string
  legacy_module_type: string | null
  supports_content_bank: boolean
  supports_inline_content: boolean
  completion_modes: string[]
  builder_content_mode: 'none' | 'text' | 'video_or_content_bank' | 'inline_quiz_or_content_bank' | 'inline_survey' | 'content_bank'
  builder_missing_content_level: 'none' | 'warning' | 'error'
  builder_completion_fields: Array<'pass_score' | 'min_watch_percent'>
}

export interface CoursePreview {
  title_ru: string
  title_tj: string
  description_ru: string | null
  cover_url: string | null
  estimated_minutes: number
  modules_count: number
  modules: ModuleStructureItem[]
  target_audience: string
  completion_threshold: number
  certificate_enabled: boolean
  auto_assign: boolean
  validation_warnings: string[]
}

export interface ValidationResult {
  is_valid: boolean
  can_publish: boolean
  errors: Record<string, string[]>
  warnings: string[]
}

export interface DraftStatistics {
  draft_id: number
  title: string
  current_step: string
  completed_steps_count: number
  total_steps: number
  progress_percent: number
  modules: Record<string, any>
  estimated_duration: Record<string, any>
  has_certificate: boolean
  completion_threshold: number
  last_updated: string | null
  created_at: string | null
}
