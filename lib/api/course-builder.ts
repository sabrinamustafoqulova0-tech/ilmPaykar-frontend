import api from './client'
import {
  DraftCreateResponse, WizardState, DraftSaveResponse,
  BasicInfoData, CoursePreview, ValidationResult, WizardStep,
} from '../types/course-builder'

function normalizeDraftsResponse(data: unknown): DraftCreateResponse[] {
  if (Array.isArray(data)) {
    return data as DraftCreateResponse[]
  }

  if (data && typeof data === 'object') {
    const candidate = data as { items?: unknown; drafts?: unknown }
    if (Array.isArray(candidate.items)) {
      return candidate.items as DraftCreateResponse[]
    }
    if (Array.isArray(candidate.drafts)) {
      return candidate.drafts as DraftCreateResponse[]
    }
  }

  return []
}

export const courseBuilderApi = {
  // Drafts
  listDrafts: () =>
    api.get('/course-builder/drafts').then(r => normalizeDraftsResponse(r.data)),

  createDraft: (courseId?: number) =>
    api.post<DraftCreateResponse>('/course-builder/drafts', null, { params: { course_id: courseId } }).then(r => r.data),

  deleteDraft: (draftId: number) =>
    api.delete(`/course-builder/drafts/${draftId}`).then(r => r.data),

  // Wizard state
  getState: (draftId: number) =>
    api.get<WizardState>(`/course-builder/drafts/${draftId}/state`).then(r => r.data),

  // Steps
  getStep: (draftId: number, step: WizardStep) =>
    api.get<{ step: WizardStep; data: Record<string, any> }>(`/course-builder/drafts/${draftId}/steps/${step}`).then(r => r.data),

  saveStep: (draftId: number, step: WizardStep, data: Record<string, any>, autoSave = false) =>
    api.put<DraftSaveResponse>(`/course-builder/drafts/${draftId}/steps/${step}`, data, { params: { auto_save: autoSave } }).then(r => r.data),

  saveBasicInfo: (draftId: number, data: BasicInfoData, autoSave = false) =>
    api.put<DraftSaveResponse>(`/course-builder/drafts/${draftId}/basic-info`, data, { params: { auto_save: autoSave } }).then(r => r.data),

  // Preview & Publish
  getPreview: (draftId: number) =>
    api.get<CoursePreview>(`/course-builder/drafts/${draftId}/preview`).then(r => r.data),

  validate: (draftId: number) =>
    api.get<ValidationResult>(`/course-builder/drafts/${draftId}/validate`).then(r => r.data),

  publish: (draftId: number, sendNotifications = true) =>
    api.post(`/course-builder/drafts/${draftId}/publish`, { send_notifications: sendNotifications }).then(r => r.data),

  // Module operations
  addModule: (draftId: number, data: { title_ru: string; title_tj: string; activity_key?: string; module_type?: string; estimated_minutes?: number; position?: number }) =>
    api.post(`/course-builder/drafts/${draftId}/modules/add`, data).then(r => r.data),

  duplicateModule: (draftId: number, moduleIndex: number) =>
    api.post(`/course-builder/drafts/${draftId}/modules/${moduleIndex}/duplicate`).then(r => r.data),

  moveModule: (draftId: number, moduleIndex: number, direction: 'up' | 'down') =>
    api.post(`/course-builder/drafts/${draftId}/modules/${moduleIndex}/move`, { direction }).then(r => r.data),

  // Statistics
  getStatistics: (draftId: number) =>
    api.get(`/course-builder/drafts/${draftId}/statistics`).then(r => r.data),
}
