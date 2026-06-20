import api from './client'
import {
  SurveyRead, SurveyCreate, SurveyUpdate,
  SurveyQuestionRead, SurveySubmit, SurveyResultSummary,
} from '../types/survey'

export const surveysApi = {
  list: (params?: {
    course_id?: number
    is_published?: boolean
    skip?: number
    limit?: number
  }) =>
    api.get<SurveyRead[]>('/surveys', { params }).then(r => r.data),

  get: (id: number) =>
    api.get<SurveyRead>(`/surveys/${id}`).then(r => r.data),

  create: (data: SurveyCreate) =>
    api.post<SurveyRead>('/surveys', data).then(r => r.data),

  update: (id: number, data: SurveyUpdate) =>
    api.put<SurveyRead>(`/surveys/${id}`, data).then(r => r.data),

  publish: (id: number) =>
    api.post<SurveyRead>(`/surveys/${id}/publish`).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/surveys/${id}`).then(r => r.data),

  getQuestions: (surveyId: number) =>
    api.get<SurveyQuestionRead[]>(`/surveys/${surveyId}/questions`).then(r => r.data),

  submit: (surveyId: number, data: SurveySubmit) =>
    api.post(`/surveys/${surveyId}/submit`, data).then(r => r.data),

  getResults: (surveyId: number) =>
    api.get<SurveyResultSummary>(`/surveys/${surveyId}/results`).then(r => r.data),
}
