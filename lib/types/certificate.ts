export interface CertificateRead {
  id: number
  user_id: number
  certificate_number: string
  certificate_type: string
  title_ru: string
  title_tj: string
  issued_at: string
  valid_until: string | null
  is_valid: boolean
  pdf_url: string | null
  verification_code: string | null
}

export interface CertificateResponse {
  id: number
  certificate_number: string
  certificate_type: string
  title_ru: string
  title_tj: string
  issued_at: string
  valid_until: string | null
  is_valid: boolean
  pdf_url: string | null
  verification_code: string | null
  template_id: number | null
}

export interface CertificateDetailResponse extends CertificateResponse {
  user_id: number
  user_name: string | null
  reference_type: string
  reference_id: number
  created_at: string
}

export interface CertificateListResponse {
  items: CertificateResponse[]
  total: number
}

export interface CertificateIssueRequest {
  user_id: number
  certificate_type: string
  reference_type: string
  reference_id: number
  title_ru: string
  title_tj: string
  valid_until?: string | null
  template_id?: number | null
  generate_pdf?: boolean
}

export interface CertificateTemplateResponse {
  id: number
  name_ru: string
  name_tj: string
  description_ru: string | null
  description_tj: string | null
  template_type: string
  background_url: string | null
  orientation: string
  width_mm: number
  height_mm: number
  settings: Record<string, any> | null
  is_active: boolean
  is_default: boolean
  created_by: number
  created_at: string
  updated_at: string
}

export interface CertificateTemplateListResponse {
  items: CertificateTemplateResponse[]
  total: number
}

export interface BadgeResponse {
  id: number
  name_ru: string
  name_tj: string
  description_ru: string | null
  description_tj: string | null
  category: string
  level: string
  icon_url: string | null
  color: string
  points_value: number
  max_recipients: number | null
  current_recipients: number
  is_active: boolean
  is_auto_award: boolean
  created_at: string
}

export interface UserBadgeResponse {
  user_badge_id: number
  badge_id: number
  name_ru: string
  name_tj: string
  description_ru: string | null
  category: string
  level: string
  icon_url: string | null
  color: string
  points_value: number
  awarded_at: string
  is_featured: boolean
  is_revoked: boolean
}

export interface ExtendedCertificateStats {
  badges: { total_badges: number; total_awarded: number; by_category: Record<string, number>; by_level: Record<string, number> }
  sharing: { total_shares: number; total_views: number; by_platform: Record<string, number> }
  expiring_soon: number
  pending_renewals: number
  public_showcases: number
}
