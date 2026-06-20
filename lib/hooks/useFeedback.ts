import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { feedbackApi } from '../api/feedback'
import { CourseReviewCreate, PlatformFeedbackCreate } from '../types/feedback'

const STALE = 2 * 60 * 1000

export function useCourseReviews(courseId: number, params?: { skip?: number; limit?: number }) {
  return useQuery({ queryKey: ['reviews', courseId, params], queryFn: () => feedbackApi.getCourseReviews(courseId, params), staleTime: STALE, enabled: !!courseId })
}

export function useCourseReviewSummary(courseId: number) {
  return useQuery({ queryKey: ['review-summary', courseId], queryFn: () => feedbackApi.getCourseReviewSummary(courseId), staleTime: STALE, enabled: !!courseId })
}

export function usePendingReviews(params?: { skip?: number; limit?: number }) {
  return useQuery({ queryKey: ['pending-reviews', params], queryFn: () => feedbackApi.getPendingReviews(params), staleTime: STALE })
}

export function usePlatformFeedback(params?: Parameters<typeof feedbackApi.listPlatformFeedback>[0]) {
  return useQuery({ queryKey: ['platform-feedback', params], queryFn: () => feedbackApi.listPlatformFeedback(params), staleTime: STALE })
}

export function useFeedbackStats() {
  return useQuery({ queryKey: ['feedback-stats'], queryFn: () => feedbackApi.getFeedbackStats(), staleTime: STALE })
}

export function useNPSSurveys(params?: { skip?: number; limit?: number }) {
  return useQuery({ queryKey: ['nps-surveys', params], queryFn: () => feedbackApi.listNPSSurveys(params), staleTime: STALE })
}

export function useActiveNPS() {
  return useQuery({ queryKey: ['active-nps'], queryFn: () => feedbackApi.getActiveNPS(), staleTime: 5 * 60 * 1000 })
}

export function useCreateReview() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: CourseReviewCreate) => feedbackApi.createReview(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }) })
}

export function useModerateReview() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ id, data }: { id: number; data: { status: string; rejection_reason?: string } }) => feedbackApi.moderateReview(id, data), onSuccess: () => qc.invalidateQueries({ queryKey: ['pending-reviews'] }) })
}

export function useCreatePlatformFeedback() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: PlatformFeedbackCreate) => feedbackApi.createPlatformFeedback(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-feedback'] }) })
}

export function useRespondNPS() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ surveyId, data }: { surveyId: number; data: { score: number; reason?: string } }) => feedbackApi.respondNPS(surveyId, data), onSuccess: () => qc.invalidateQueries({ queryKey: ['active-nps'] }) })
}
