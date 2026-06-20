import api from './client'
import {
  SCORMPackageRead, SCORMPackageDetail, SCORMPackageUpdate,
  SCORMValidationResult, SCORMManifestParsed, SCORMExportResponse,
} from '../types/scorm'
import { PaginatedResponse } from '../types/user'

export const scormApi = {
  list: (params?: { page?: number; page_size?: number; search?: string; status?: string }) =>
    api.get<PaginatedResponse<SCORMPackageRead>>('/scorm/packages', { params }).then(r => r.data),

  get: (id: number) =>
    api.get<SCORMPackageDetail>(`/scorm/packages/${id}`).then(r => r.data),

  validate: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post<SCORMValidationResult>('/scorm/packages/validate', fd).then(r => r.data)
  },

  upload: (file: File, params: { title_ru: string; title_tj: string; description_ru?: string; description_tj?: string }) => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post<SCORMPackageDetail>('/scorm/packages/upload', fd, {
      params,
    }).then(r => r.data)
  },

  update: (id: number, data: SCORMPackageUpdate) =>
    api.patch<SCORMPackageRead>(`/scorm/packages/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/scorm/packages/${id}`).then(r => r.data),

  manifest: (id: number) =>
    api.get<SCORMManifestParsed>(`/scorm/packages/${id}/manifest`).then(r => r.data),

  reparse: (id: number) =>
    api.post<SCORMPackageRead>(`/scorm/packages/${id}/reparse`).then(r => r.data),

  export: (id: number) =>
    api.get<SCORMExportResponse>(`/scorm/packages/${id}/export`).then(r => r.data),
}
