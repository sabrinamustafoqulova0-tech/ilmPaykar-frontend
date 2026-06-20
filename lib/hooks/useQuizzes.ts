import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { quizzesApi, questionsApi, questionCategoriesApi } from '../api/quizzes'
import { QuizCreate, QuizUpdate, QuestionCreate, QuestionUpdate, QuizQuestionAdd, QuestionCategoryCreate } from '../types/quiz'

const STALE = 2 * 60 * 1000

// ── Categories ──

export function useQuestionCategories(parentId?: number) {
  return useQuery({
    queryKey: ['question-categories', parentId],
    queryFn: () => questionCategoriesApi.list(parentId),
    staleTime: STALE,
  })
}

export function useCreateQuestionCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: QuestionCategoryCreate) => questionCategoriesApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['question-categories'] }),
  })
}

// ── Questions ──

export function useQuestions(params?: Parameters<typeof questionsApi.list>[0]) {
  return useQuery({
    queryKey: ['questions', params],
    queryFn: () => questionsApi.list(params),
    staleTime: STALE,
  })
}

export function useQuestion(id: number) {
  return useQuery({
    queryKey: ['questions', id],
    queryFn: () => questionsApi.get(id),
    staleTime: STALE,
    enabled: !!id,
  })
}

export function useCreateQuestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: QuestionCreate) => questionsApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['questions'] }),
  })
}

export function useUpdateQuestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: QuestionUpdate }) => questionsApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['questions'] }),
  })
}

export function useDeleteQuestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => questionsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['questions'] }),
  })
}

// ── Quizzes ──

export function useQuizzes(params?: Parameters<typeof quizzesApi.list>[0]) {
  return useQuery({
    queryKey: ['quizzes', params],
    queryFn: () => quizzesApi.list(params),
    staleTime: STALE,
  })
}

export function useQuiz(id: number) {
  return useQuery({
    queryKey: ['quizzes', id],
    queryFn: () => quizzesApi.get(id),
    staleTime: STALE,
    enabled: !!id,
  })
}

export function useCreateQuiz() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: QuizCreate) => quizzesApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quizzes'] }),
  })
}

export function useUpdateQuiz() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: QuizUpdate }) => quizzesApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quizzes'] }),
  })
}

export function usePublishQuiz() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => quizzesApi.publish(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quizzes'] }),
  })
}

export function useDeleteQuiz() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => quizzesApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quizzes'] }),
  })
}

export function useQuizQuestions(quizId: number) {
  return useQuery({
    queryKey: ['quizzes', quizId, 'questions'],
    queryFn: () => quizzesApi.getQuestions(quizId),
    staleTime: STALE,
    enabled: !!quizId,
  })
}

export function useAddQuizQuestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ quizId, data }: { quizId: number; data: QuizQuestionAdd }) => quizzesApi.addQuestion(quizId, data),
    onSuccess: (_, { quizId }) => qc.invalidateQueries({ queryKey: ['quizzes', quizId, 'questions'] }),
  })
}

export function useRemoveQuizQuestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ quizId, questionId }: { quizId: number; questionId: number }) => quizzesApi.removeQuestion(quizId, questionId),
    onSuccess: (_, { quizId }) => qc.invalidateQueries({ queryKey: ['quizzes', quizId, 'questions'] }),
  })
}
