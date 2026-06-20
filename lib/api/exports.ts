import api from './client'
import {
  ExportColumnRead, ExportTemplateCreate, ExportTemplateUpdate, ExportTemplateRead,
  ExportJobCreate, ExportJobRead, QuickExportRequest,
  ExportScheduleCreate, ExportScheduleUpdate, ExportScheduleRead, ExportRecipientCreate, ExportRecipientRead,
  ExportStats, ExportType, ExportFormat, JobStatus, ScheduleFrequency,
} from '../types/export'

export const exportsApi = {
  // Types & columns
  listTypes: () =>
    api.get<Array<{ type: string; name_ru: string }>>('/exports/types').then(r => r.data),

  getColumns: (exportType: ExportType) =>
    api.get<ExportColumnRead[]>(`/exports/types/${exportType}/columns`).then(r => r.data),

  // Templates
  listTemplates: (params?: { export_type?: ExportType; include_public?: boolean }) =>
    api.get<ExportTemplateRead[]>('/exports/templates', { params }).then(r => r.data),

  getTemplate: (id: number) =>
    api.get<ExportTemplateRead>(`/exports/templates/${id}`).then(r => r.data),

  createTemplate: (data: ExportTemplateCreate) =>
    api.post<ExportTemplateRead>('/exports/templates', data).then(r => r.data),

  updateTemplate: (id: number, data: ExportTemplateUpdate) =>
    api.patch<ExportTemplateRead>(`/exports/templates/${id}`, data).then(r => r.data),

  deleteTemplate: (id: number) =>
    api.delete(`/exports/templates/${id}`).then(r => r.data),

  // Jobs
  listJobs: (params?: { status_filter?: JobStatus; limit?: number; offset?: number }) =>
    api.get<ExportJobRead[]>('/exports/jobs', { params }).then(r => r.data),

  createJob: (data: ExportJobCreate) =>
    api.post<ExportJobRead>('/exports/jobs', data).then(r => r.data),

  quickExport: (data: QuickExportRequest) =>
    api.post<ExportJobRead>('/exports/quick', data).then(r => r.data),

  getJob: (id: number) =>
    api.get<ExportJobRead>(`/exports/jobs/${id}`).then(r => r.data),

  cancelJob: (id: number) =>
    api.post(`/exports/jobs/${id}/cancel`).then(r => r.data),

  downloadJob: (id: number) =>
    api.get<{ file_url: string; file_name: string; file_size: number; expires_at: string | null }>(`/exports/jobs/${id}/download`).then(r => r.data),

  // Schedules
  listSchedules: (params?: { active_only?: boolean }) =>
    api.get<ExportScheduleRead[]>('/exports/schedules', { params }).then(r => r.data),

  createSchedule: (data: ExportScheduleCreate) =>
    api.post<ExportScheduleRead>('/exports/schedules', data).then(r => r.data),

  getSchedule: (id: number) =>
    api.get<ExportScheduleRead>(`/exports/schedules/${id}`).then(r => r.data),

  updateSchedule: (id: number, data: ExportScheduleUpdate) =>
    api.patch<ExportScheduleRead>(`/exports/schedules/${id}`, data).then(r => r.data),

  deleteSchedule: (id: number) =>
    api.delete(`/exports/schedules/${id}`).then(r => r.data),

  addRecipient: (scheduleId: number, data: ExportRecipientCreate) =>
    api.post<ExportRecipientRead>(`/exports/schedules/${scheduleId}/recipients`, data).then(r => r.data),

  removeRecipient: (scheduleId: number, recipientId: number) =>
    api.delete(`/exports/schedules/${scheduleId}/recipients/${recipientId}`).then(r => r.data),

  // Stats
  getStats: () =>
    api.get<ExportStats>('/exports/stats').then(r => r.data),
}
