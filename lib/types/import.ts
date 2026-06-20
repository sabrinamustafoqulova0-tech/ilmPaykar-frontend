export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'partial'
export type ImportType   = 'employees' | 'stores' | 'courses'

export interface ImportErrorDetail {
  row:      number
  column?:  string | null
  value?:   string | null
  message:  string
  severity: 'error' | 'warning'
}

export interface ValidationResult {
  is_valid:          boolean
  total_rows:        number
  valid_rows:        number
  duplicate_phones:  number
  duplicate_codes:   number
  missing_required:  number
  errors:            ImportErrorDetail[]
  warnings:          ImportErrorDetail[]
}

export interface ImportHistoryItem {
  id:             number
  import_type:    ImportType
  file_name:      string
  file_size:      number
  status:         ImportStatus
  total_rows:     number
  processed_rows: number
  success_count:  number
  error_count:    number
  skip_count:     number
  imported_by:    number
  created_at:     string
  started_at?:    string | null
  completed_at?:  string | null
}

export interface ImportHistoryDetail extends ImportHistoryItem {
  errors:   ImportErrorDetail[]
  warnings: ImportErrorDetail[]
}

export interface ImportResponse {
  success:       boolean
  message:       string
  import_id:     number
  total_rows:    number
  success_count: number
  error_count:   number
  skip_count:    number
  errors:        ImportErrorDetail[]
}
