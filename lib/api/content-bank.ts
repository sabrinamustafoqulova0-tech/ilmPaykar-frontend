import api from './client'
import {
  ContentBankListItem, ContentBankRead, ContentBankDetail,
  ContentBankCreate, ContentBankUpdate, UploadUrlResponse,
} from '../types/content-bank'
import { PaginatedResponse } from '../types/user'

export const contentBankApi = {
  list: (params?: { page?: number; page_size?: number; content_type?: string; status?: string; search?: string }) =>
    api.get<PaginatedResponse<ContentBankListItem>>('/content-bank', { params }).then(r => r.data),

  get: (id: number) =>
    api.get<ContentBankDetail>(`/content-bank/${id}`).then(r => r.data),

  create: (data: ContentBankCreate, filename: string) =>
    api.post<UploadUrlResponse>('/content-bank', data, { params: { filename } }).then(r => r.data),

  upload: (file: File, params: { title_ru: string; title_tj?: string; content_type?: string }) => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post<ContentBankRead>('/content-bank/upload', fd, { params }).then(r => r.data)
  },

  update: (id: number, data: ContentBankUpdate) =>
    api.patch<ContentBankRead>(`/content-bank/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/content-bank/${id}`).then(r => r.data),

  getUrl: (id: number) =>
    api.get<{ url: string }>(`/content-bank/${id}/url`).then(r => r.data),

  process: (id: number) =>
    api.post(`/content-bank/${id}/process`).then(r => r.data),
}
