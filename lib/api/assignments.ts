import api from './client'
import {
  AssignmentRead, AssignmentCreate, AssignmentUpdate,
  AssignmentSubmitCreate, AssignmentGrade, AssignmentSubmissionRead,
} from '../types/assignment'

export const assignmentsApi = {
  list: (params?: {
    course_module_id?: number
    is_published?: boolean
    skip?: number
    limit?: number
  }) =>
    api.get<AssignmentRead[]>('/assignments', { params }).then(r => r.data),

  get: (id: number) =>
    api.get<AssignmentRead>(`/assignments/${id}`).then(r => r.data),

  create: (data: AssignmentCreate) =>
    api.post<AssignmentRead>('/assignments', data).then(r => r.data),

  update: (id: number, data: AssignmentUpdate) =>
    api.put<AssignmentRead>(`/assignments/${id}`, data).then(r => r.data),

  publish: (id: number) =>
    api.post<AssignmentRead>(`/assignments/${id}/publish`).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/assignments/${id}`).then(r => r.data),

  // Learner submissions
  getMySubmission: (assignmentId: number) =>
    api.get<AssignmentSubmissionRead>(`/assignments/${assignmentId}/my-submission`).then(r => r.data),

  submit: (assignmentId: number, data: AssignmentSubmitCreate) =>
    api.post<AssignmentSubmissionRead>(`/assignments/${assignmentId}/submit`, data).then(r => r.data),

  getMySubmissions: (assignmentId: number) =>
    api.get<AssignmentSubmissionRead[]>(`/assignments/${assignmentId}/my-submissions`).then(r => r.data),

  // Admin grading
  getSubmissions: (assignmentId: number, params?: { status?: string; skip?: number; limit?: number }) =>
    api.get<AssignmentSubmissionRead[]>(`/assignments/${assignmentId}/submissions`, { params }).then(r => r.data),

  grade: (submissionId: number, data: AssignmentGrade) =>
    api.post<AssignmentSubmissionRead>(`/assignments/submissions/${submissionId}/grade`, data).then(r => r.data),
}
