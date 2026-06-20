export type ContentType = 'scorm_12' | 'h5p' | 'video' | 'audio' | 'pdf' | 'image' | 'document' | 'other'
export type ContentStatus = 'processing' | 'ready' | 'error'

export interface ContentBankListItem {
  id: number
  title_ru: string
  title_tj: string
  content_type: ContentType
  original_filename: string
  file_size: number
  status: string
  thumbnail_url: string | null
  duration_seconds: number | null
  created_at: string
}

export interface ContentBankRead {
  id: number
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  content_type: ContentType
  original_filename: string
  file_size: number
  mime_type: string | null
  status: string
  created_by: number
  created_at: string
  duration_seconds: number | null
  thumbnail_url: string | null
  package_version: string | null
}

export interface ContentBankDetail extends ContentBankRead {
  storage_key: string
  entry_point: string | null
  video_qualities: string[] | null
  tags: string[] | null
}

export interface ContentBankCreate {
  title_ru: string
  title_tj: string
  description_ru?: string
  description_tj?: string
  content_type: ContentType
  tags?: string[]
}

export interface ContentBankUpdate {
  title_ru?: string
  title_tj?: string
  description_ru?: string
  description_tj?: string
  tags?: string[]
}

export interface UploadUrlResponse {
  upload_url: string
  content_id: number
  storage_key: string
  expires_in: number
}
