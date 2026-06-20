import api from './client'
import { CourseReviewCreate, CourseReviewRead, CourseReviewSummary, PlatformFeedbackCreate, PlatformFeedbackRead, FeedbackStats, NPSSurveyRead, NPSAnalytics } from '../types/feedback'

export const feedbackApi = {
  // Course reviews
  createReview: (data: CourseReviewCreate) =>
    api.post<CourseReviewRead>('/feedback/reviews', data).then(r => r.data),

  getCourseReviews: (courseId: number, params?: { skip?: number; limit?: number }) =>
    api.get<CourseReviewRead[]>(`/feedback/reviews/course/${courseId}`, { params }).then(r => r.data),

  getCourseReviewSummary: (courseId: number) =>
    api.get<CourseReviewSummary>(`/feedback/reviews/course/${courseId}/summary`).then(r => r.data),

  getPendingReviews: (params?: { skip?: number; limit?: number }) =>
    api.get<CourseReviewRead[]>('/feedback/reviews/pending', { params }).then(r => r.data),

  moderateReview: (reviewId: number, data: { status: string; rejection_reason?: string }) =>
    api.post(`/feedback/reviews/${reviewId}/moderate`, data).then(r => r.data),

  respondReview: (reviewId: number, data: { response_text: string }) =>
    api.post(`/feedback/reviews/${reviewId}/respond`, data).then(r => r.data),

  // Platform feedback
  createPlatformFeedback: (data: PlatformFeedbackCreate) =>
    api.post<PlatformFeedbackRead>('/feedback/platform', data).then(r => r.data),

  listPlatformFeedback: (params?: { status?: string; feedback_type?: string; skip?: number; limit?: number }) =>
    api.get<PlatformFeedbackRead[]>('/feedback/platform', { params }).then(r => r.data),

  updatePlatformFeedback: (id: number, data: { status?: string; priority?: number; resolution_note?: string }) =>
    api.patch<PlatformFeedbackRead>(`/feedback/platform/${id}`, data).then(r => r.data),

  getFeedbackStats: () =>
    api.get<FeedbackStats>('/feedback/platform/stats').then(r => r.data),

  // NPS
  listNPSSurveys: (params?: { skip?: number; limit?: number }) =>
    api.get<NPSSurveyRead[]>('/feedback/nps/surveys', { params }).then(r => r.data),

  getNPSAnalytics: (surveyId: number) =>
    api.get<NPSAnalytics>(`/feedback/nps/surveys/${surveyId}/analytics`).then(r => r.data),

  getActiveNPS: (params?: { language?: string }) =>
    api.get<{ survey: NPSSurveyRead | null }>('/feedback/nps/active', { params }).then(r => r.data).catch(() => ({ survey: null })),

  respondNPS: (surveyId: number, data: { score: number; reason?: string; suggestions?: string }) =>
    api.post(`/feedback/nps/surveys/${surveyId}/respond`, data).then(r => r.data),
}
