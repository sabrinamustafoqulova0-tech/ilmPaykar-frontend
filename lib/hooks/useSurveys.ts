import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { surveysApi } from '../api/surveys'
import { SurveyCreate, SurveyUpdate } from '../types/survey'

const STALE = 2 * 60 * 1000

export function useSurveys(params?: Parameters<typeof surveysApi.list>[0]) {
  return useQuery({
    queryKey: ['surveys', params],
    queryFn: () => surveysApi.list(params),
    staleTime: STALE,
  })
}

export function useSurvey(id: number) {
  return useQuery({
    queryKey: ['surveys', id],
    queryFn: () => surveysApi.get(id),
    staleTime: STALE,
    enabled: !!id,
  })
}

export function useSurveyQuestions(surveyId: number) {
  return useQuery({
    queryKey: ['surveys', surveyId, 'questions'],
    queryFn: () => surveysApi.getQuestions(surveyId),
    staleTime: STALE,
    enabled: !!surveyId,
  })
}

export function useSurveyResults(surveyId: number) {
  return useQuery({
    queryKey: ['surveys', surveyId, 'results'],
    queryFn: () => surveysApi.getResults(surveyId),
    staleTime: STALE,
    enabled: !!surveyId,
  })
}

export function useCreateSurvey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: SurveyCreate) => surveysApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveys'] }),
  })
}

export function useUpdateSurvey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: SurveyUpdate }) => surveysApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveys'] }),
  })
}

export function usePublishSurvey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => surveysApi.publish(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveys'] }),
  })
}

export function useDeleteSurvey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => surveysApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveys'] }),
  })
}
