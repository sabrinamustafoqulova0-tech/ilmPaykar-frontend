import api from './client'
import type {
  ValidationResult,
  ImportHistoryItem,
  ImportHistoryDetail,
  ImportResponse,
  ImportStatus,
} from '@/lib/types/import'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const importsApi = {
  /** Validate an Excel file before importing */
  validate: (file: File): Promise<ValidationResult> => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/import/employees/validate', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data)
  },

  /** Execute the import */
  importEmployees: (file: File, skipDuplicates = true): Promise<ImportResponse> => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/import/employees?skip_duplicates=${skipDuplicates}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data)
  },

  /** Download the template as a Blob */
  downloadTemplate: async (): Promise<void> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
    const res = await fetch(`${BASE_URL}/api/v1/import/template`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) throw new Error('Ошибка загрузки шаблона')
    const blob = await res.blob()
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = 'employee_import_template.xlsx'
    a.click()
    URL.revokeObjectURL(url)
  },

  /** List import history */
  history: (params?: {
    page?: number
    page_size?: number
    status_filter?: ImportStatus
  }): Promise<{ items: ImportHistoryItem[]; total: number; page: number; pages: number }> =>
    api.get('/import/history', { params }).then(r => r.data),

  /** Get import detail with errors */
  detail: (id: number): Promise<ImportHistoryDetail> =>
    api.get(`/import/history/${id}`).then(r => r.data),
}
