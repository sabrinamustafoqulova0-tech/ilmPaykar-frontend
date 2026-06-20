import api from './client'
import {
  LearningPathListItem,
  LearningPathDetail,
  LearningPathCreate,
  LearningPathUpdate,
  LearningPathItemCreate,
  EnrollmentRead,
} from '../types/learning-path'
import { PaginatedResponse } from '../types/user'

export const learningPathsApi = {
  list: (params?: { page?: number; page_size?: number; status_filter?: string; search?: string }): Promise<PaginatedResponse<LearningPathListItem>> =>
    api.get('/paths', { params }).then(r => r.data),

  get: (id: number): Promise<LearningPathDetail> =>
    api.get(`/paths/${id}`).then(r => r.data),

  create: (data: LearningPathCreate): Promise<LearningPathDetail> =>
    api.post('/paths', data).then(r => r.data),

  update: (id: number, data: LearningPathUpdate): Promise<LearningPathDetail> =>
    api.patch(`/paths/${id}`, data).then(r => r.data),

  publish: (id: number): Promise<{ success: boolean; message: string }> =>
    api.post(`/paths/${id}/publish`).then(r => r.data),

  updateItems: (id: number, items: LearningPathItemCreate[]): Promise<{ success: boolean; message: string }> =>
    api.put(`/paths/${id}/items`, items).then(r => r.data),

  selfEnroll: (id: number): Promise<EnrollmentRead> =>
    api.post(`/paths/${id}/enroll`).then(r => r.data),

  completeCourse: (pathId: number, courseId: number): Promise<{ success: boolean; message: string }> =>
    api.post(`/paths/${pathId}/courses/${courseId}/complete`).then(r => r.data),
}
