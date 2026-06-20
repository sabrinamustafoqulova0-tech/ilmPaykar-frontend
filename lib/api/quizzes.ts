import api from './client'
import {
  QuestionCategoryRead, QuestionCategoryCreate,
  QuestionRead, QuestionCreate, QuestionUpdate,
  QuizRead, QuizCreate, QuizUpdate, QuizQuestionAdd,
  QuizStartResponse, AnswerSubmit, QuizResult, QuizAttemptRead,
} from '../types/quiz'

// ── Question Categories ──

export const questionCategoriesApi = {
  list: (parent_id?: number) =>
    api.get<QuestionCategoryRead[]>('/quizzes/categories', { params: { parent_id } }).then(r => r.data),

  create: (data: QuestionCategoryCreate) =>
    api.post<QuestionCategoryRead>('/quizzes/categories', data).then(r => r.data),
}

// ── Questions (Bank) ──

export const questionsApi = {
  list: (params?: {
    category_id?: number
    question_type?: string
    difficulty?: number
    tags?: string
    skip?: number
    limit?: number
  }) =>
    api.get<QuestionRead[]>('/quizzes/questions', { params }).then(r => r.data),

  get: (id: number) =>
    api.get<QuestionRead>(`/quizzes/questions/${id}`).then(r => r.data),

  create: (data: QuestionCreate) =>
    api.post<QuestionRead>('/quizzes/questions', data).then(r => r.data),

  update: (id: number, data: QuestionUpdate) =>
    api.put<QuestionRead>(`/quizzes/questions/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/quizzes/questions/${id}`).then(r => r.data),
}

// ── Quizzes ──

export const quizzesApi = {
  list: (params?: {
    course_module_id?: number
    quiz_type?: string
    is_published?: boolean
    skip?: number
    limit?: number
  }) =>
    api.get<QuizRead[]>('/quizzes', { params }).then(r => r.data),

  get: (id: number) =>
    api.get<QuizRead>(`/quizzes/${id}`).then(r => r.data),

  create: (data: QuizCreate) =>
    api.post<QuizRead>('/quizzes', data).then(r => r.data),

  update: (id: number, data: QuizUpdate) =>
    api.put<QuizRead>(`/quizzes/${id}`, data).then(r => r.data),

  publish: (id: number) =>
    api.post<QuizRead>(`/quizzes/${id}/publish`).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/quizzes/${id}`).then(r => r.data),

  // Quiz questions
  getQuestions: (quizId: number) =>
    api.get<QuestionRead[]>(`/quizzes/${quizId}/questions`).then(r => r.data),

  addQuestion: (quizId: number, data: QuizQuestionAdd) =>
    api.post(`/quizzes/${quizId}/questions`, data).then(r => r.data),

  removeQuestion: (quizId: number, questionId: number) =>
    api.delete(`/quizzes/${quizId}/questions/${questionId}`).then(r => r.data),

  reorderQuestions: (quizId: number, questionOrder: number[]) =>
    api.post(`/quizzes/${quizId}/questions/reorder`, { question_order: questionOrder }).then(r => r.data),

  // Quiz taking
  start: (quizId: number) =>
    api.post<QuizStartResponse>(`/quizzes/${quizId}/start`).then(r => r.data),

  submitAnswer: (quizId: number, attemptId: number, data: AnswerSubmit) =>
    api.post(`/quizzes/${quizId}/attempts/${attemptId}/answer`, data).then(r => r.data),

  finish: (quizId: number, attemptId: number) =>
    api.post<QuizResult>(`/quizzes/${quizId}/attempts/${attemptId}/finish`).then(r => r.data),

  getAttempts: (quizId: number) =>
    api.get<QuizAttemptRead[]>(`/quizzes/${quizId}/attempts`).then(r => r.data),
}
