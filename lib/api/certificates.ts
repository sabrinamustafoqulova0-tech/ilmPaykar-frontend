import api from './client'
import {
  BadgeResponse,
  UserBadgeResponse,
  ExtendedCertificateStats,
  CertificateResponse,
  CertificateDetailResponse,
  CertificateListResponse,
  CertificateIssueRequest,
  CertificateTemplateResponse,
  CertificateTemplateListResponse,
} from '../types/certificate'

export const certificatesApi = {
  // ============ Certificates (Admin) ============

  my: (params?: {
    certificate_type?: string
    is_valid?: boolean
    limit?: number
    offset?: number
  }): Promise<CertificateListResponse> =>
    api.get('/certificates/me', { params }).then(r => r.data),

  listAll: (params?: {
    certificate_type?: string
    is_valid?: boolean
    user_id?: number
    search?: string
    limit?: number
    offset?: number
  }): Promise<CertificateListResponse> =>
    api.get('/certificates', { params }).then(r => r.data),

  getDetail: (id: number): Promise<CertificateDetailResponse> =>
    api.get(`/certificates/${id}`).then(r => r.data),

  issue: (data: CertificateIssueRequest): Promise<CertificateResponse> =>
    api.post('/certificates/issue', data).then(r => r.data),

  revoke: (id: number, reason?: string): Promise<CertificateResponse> =>
    api.post(`/certificates/${id}/revoke`, { reason }).then(r => r.data),

  deleteCertificate: (id: number): Promise<{ success: boolean; message: string }> =>
    api.delete(`/certificates/${id}`).then(r => r.data),

  downloadUrl: (id: number) => `/api/v1/certificates/${id}/download`,

  regeneratePdf: (id: number): Promise<{ success: boolean; message: string }> =>
    api.post(`/certificates/${id}/regenerate-pdf`).then(r => r.data),

  // ============ Templates ============

  listTemplates: (params?: {
    template_type?: string
    is_active?: boolean
    limit?: number
    offset?: number
  }): Promise<CertificateTemplateListResponse> =>
    api.get('/certificates/templates', { params }).then(r => r.data),

  getTemplate: (id: number): Promise<CertificateTemplateResponse> =>
    api.get(`/certificates/templates/${id}`).then(r => r.data),

  createTemplate: (data: {
    name_ru: string
    name_tj: string
    description_ru?: string
    description_tj?: string
    template_type?: string
    orientation?: string
    width_mm?: number
    height_mm?: number
    settings?: Record<string, any>
    is_default?: boolean
  }): Promise<CertificateTemplateResponse> =>
    api.post('/certificates/templates', data).then(r => r.data),

  updateTemplate: (id: number, data: {
    name_ru?: string
    name_tj?: string
    description_ru?: string
    description_tj?: string
    template_type?: string
    orientation?: string
    width_mm?: number
    height_mm?: number
    settings?: Record<string, any>
    is_active?: boolean
    is_default?: boolean
  }): Promise<CertificateTemplateResponse> =>
    api.patch(`/certificates/templates/${id}`, data).then(r => r.data),

  deleteTemplate: (id: number): Promise<{ success: boolean; message: string }> =>
    api.delete(`/certificates/templates/${id}`).then(r => r.data),

  // ============ Badges ============

  listBadges: (params?: { category?: string; level?: string; is_active?: boolean; limit?: number; offset?: number }) =>
    api.get<{ items: BadgeResponse[]; total: number }>('/certificates/extended/badges', { params }).then(r => r.data),

  getBadge: (id: number) =>
    api.get<BadgeResponse>(`/certificates/extended/badges/${id}`).then(r => r.data),

  createBadge: (data: {
    name_ru: string
    name_tj: string
    description_ru?: string
    description_tj?: string
    category?: string
    level?: string
    color?: string
    points_value?: number
    max_recipients?: number | null
    is_auto_award?: boolean
  }) =>
    api.post<BadgeResponse>('/certificates/extended/badges', data).then(r => r.data),

  awardBadge: (userId: number, badgeId: number, reason?: string) =>
    api.post('/certificates/extended/badges/award', { user_id: userId, badge_id: badgeId, reason }).then(r => r.data),

  revokeBadge: (userBadgeId: number, reason?: string) =>
    api.post(`/certificates/extended/badges/user/${userBadgeId}/revoke`, { reason }).then(r => r.data),

  getUserBadges: (userId: number, includeRevoked?: boolean): Promise<UserBadgeResponse[]> =>
    api.get(`/certificates/extended/badges/users/${userId}`, { params: { include_revoked: includeRevoked } }).then(r => r.data),

  myBadges: () =>
    api.get<UserBadgeResponse[]>('/certificates/extended/badges/me').then(r => r.data),

  // ============ Stats ============

  getStats: () =>
    api.get<ExtendedCertificateStats>('/certificates/extended/stats/extended').then(r => r.data),

  // ============ Sharing ============

  myShares: () =>
    api.get('/certificates/extended/share/me').then(r => r.data),

  createShare: (data: { certificate_id: number; platform?: string; expires_days?: number }) =>
    api.post('/certificates/extended/share', data).then(r => r.data),

  deleteShare: (shareId: number) =>
    api.delete(`/certificates/extended/share/${shareId}`).then(r => r.data),

  // ============ Expiring ============

  getExpiring: (days?: number) =>
    api.get('/certificates/extended/expiring', { params: { days: days ?? 30 } }).then(r => r.data),
}
