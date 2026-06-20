import api from './client'
import { EnrollmentDetail, EnrollmentCreate, BulkEnrollmentCreate, MyEnrollmentRead } from '../types/learning-path'
import { PaginatedResponse } from '../types/user'

export const enrollmentsApi = {
  list: (params?: { page?: number; page_size?: number; learning_path_id?: number; user_id?: number; status_filter?: string; overdue_only?: boolean }): Promise<PaginatedResponse<EnrollmentDetail>> =>
    api.get('/enrollments', { params }).then(r => r.data),

  get: (id: number): Promise<EnrollmentDetail> =>
    api.get(`/enrollments/${id}`).then(r => r.data),

  my: (): Promise<MyEnrollmentRead[]> =>
    api.get('/enrollments/my').then(r => r.data),

  assign: (data: EnrollmentCreate): Promise<EnrollmentDetail> =>
    api.post('/enrollments/assign', data).then(r => r.data),

  bulkAssign: (data: BulkEnrollmentCreate): Promise<{ success: boolean; enrolled_count: number; message: string }> =>
    api.post('/enrollments/bulk-assign', data).then(r => r.data),

  cancel: (id: number): Promise<{ success: boolean; message: string }> =>
    api.post(`/enrollments/${id}/cancel`).then(r => r.data),

  bulkCancel: (enrollmentIds: number[]): Promise<{ success: boolean; cancelled_count: number; message: string }> =>
    api.post('/enrollments/bulk-cancel', { enrollment_ids: enrollmentIds }).then(r => r.data),

  bulkExtend: (enrollmentIds: number[], extendDays: number): Promise<{ success: boolean; extended_count: number; message: string }> =>
    api.post('/enrollments/bulk-extend', { enrollment_ids: enrollmentIds, extend_days: extendDays }).then(r => r.data),
}
