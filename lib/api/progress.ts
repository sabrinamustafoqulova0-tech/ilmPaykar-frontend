import api from './client'
import { CourseProgressRead } from '../types/learning-path'
import { PaginatedResponse } from '../types/user'

export interface CourseParticipant {
  progress_id: number
  user_id: number
  user_name: string
  avatar_url: string | null
  store_name: string | null
  status: string
  progress_percent: number
  score: number | null
  started_at: string | null
  completed_at: string | null
  last_accessed_at: string | null
}

export interface ProgressActionResponse {
  success: boolean
  message?: string
  points_awarded?: number
  points_deducted?: number
}

export const progressApi = {
  myCourses: (): Promise<CourseProgressRead[]> =>
    api.get('/progress/courses/my').then(r => r.data),

  course: (courseId: number): Promise<CourseProgressRead> =>
    api.get(`/progress/courses/${courseId}`).then(r => r.data),

  courseModules: (courseId: number): Promise<Array<{ course_module_id: number; status: string; progress_percent: number }>> =>
    api.get(`/progress/courses/${courseId}/modules`).then(r => r.data),

  startModule: (moduleId: number): Promise<unknown> =>
    api.post(`/progress/modules/${moduleId}/start`).then(r => r.data),

  completeModule: (moduleId: number): Promise<unknown> =>
    api.post(`/progress/modules/${moduleId}/complete`).then(r => r.data),

  getCourseParticipants: (courseId: number): Promise<CourseParticipant[]> =>
    api.get(`/courses/${courseId}/participants`).then(r => r.data),

  resetUserProgress: (courseId: number, userId: number): Promise<ProgressActionResponse> =>
    api.post(`/courses/${courseId}/participants/${userId}/reset`).then(r => r.data),

  forceCompleteCourse: (courseId: number, userId: number): Promise<ProgressActionResponse> =>
    api.post(`/courses/${courseId}/participants/${userId}/complete`).then(r => r.data),

  forceCompleteModule: (courseId: number, moduleId: number, userId: number): Promise<ProgressActionResponse> =>
    api.post(`/courses/${courseId}/modules/${moduleId}/participants/${userId}/complete`).then(r => r.data),
}
