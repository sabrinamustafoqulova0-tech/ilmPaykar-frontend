export type ExportType = 'users' | 'courses' | 'progress' | 'certificates' | 'audit'
export type ExportFormat = 'xlsx' | 'csv' | 'json'
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
export type ScheduleFrequency = 'daily' | 'weekly' | 'monthly'

export interface ExportColumnRead {
  column_key: string
  column_name_ru: string
  column_name_tj: string
  is_default: boolean
  is_required: boolean
  data_type: string
}

export interface ExportTemplateCreate {
  name: string
  description?: string
  export_type: ExportType
  default_format?: ExportFormat
  filters?: Record<string, any>
  columns?: string[]
  sort_by?: string
  sort_desc?: boolean
  is_public?: boolean
}

export interface ExportTemplateUpdate {
  name?: string
  description?: string
  default_format?: ExportFormat
  filters?: Record<string, any>
  columns?: string[]
  sort_by?: string
  sort_desc?: boolean
  is_public?: boolean
  is_active?: boolean
}

export interface ExportTemplateRead {
  id: number
  name: string
  description: string | null
  export_type: ExportType
  default_format: ExportFormat
  filters: Record<string, any> | null
  columns: string[] | null
  sort_by: string | null
  sort_desc: boolean
  is_public: boolean
  is_active: boolean
  created_by: number
  created_at: string
  updated_at: string
}

export interface ExportJobCreate {
  export_type: ExportType
  export_format?: ExportFormat
  template_id?: number
  filters?: Record<string, any>
  columns?: string[]
}

export interface ExportJobRead {
  id: number
  export_type: ExportType
  export_format: ExportFormat
  template_id: number | null
  status: JobStatus
  progress: number
  error_message: string | null
  file_url: string | null
  file_name: string | null
  file_size: number | null
  rows_count: number | null
  started_at: string | null
  completed_at: string | null
  expires_at: string | null
  created_by: number
  created_at: string
}

export interface QuickExportRequest {
  export_type: ExportType
  export_format?: ExportFormat
  filters?: Record<string, any>
  columns?: string[]
  date_from?: string
  date_to?: string
}

export interface ExportRecipientCreate {
  user_id?: number
  email: string
  name?: string
}

export interface ExportRecipientRead {
  id: number
  user_id: number | null
  email: string
  name: string | null
  is_active: boolean
}

export interface ExportScheduleCreate {
  name: string
  template_id: number
  export_format?: ExportFormat
  frequency?: ScheduleFrequency
  day_of_week?: number
  day_of_month?: number
  hour?: number
  minute?: number
  timezone?: string
  send_email?: boolean
  email_subject?: string
  recipients?: ExportRecipientCreate[]
}

export interface ExportScheduleUpdate {
  name?: string
  export_format?: ExportFormat
  frequency?: ScheduleFrequency
  day_of_week?: number
  day_of_month?: number
  hour?: number
  minute?: number
  send_email?: boolean
  email_subject?: string
  is_active?: boolean
}

export interface ExportScheduleRead {
  id: number
  name: string
  template_id: number
  template_name: string | null
  export_type: ExportType | null
  export_format: ExportFormat
  frequency: ScheduleFrequency
  day_of_week: number | null
  day_of_month: number | null
  hour: number
  minute: number
  timezone: string
  send_email: boolean
  email_subject: string | null
  is_active: boolean
  last_run_at: string | null
  next_run_at: string | null
  recipients: ExportRecipientRead[]
  created_by: number
  created_at: string
}

export interface ExportStats {
  total_jobs: number
  completed_jobs: number
  failed_jobs: number
  pending_jobs: number
  active_schedules: number
  total_templates: number
  jobs_today: number
  avg_processing_time_seconds: number | null
}
