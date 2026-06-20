import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { microApi } from '../api/microlearning'
import { FlashcardDeckCreate, FlashcardCreate, DailyChallengeCreate, TipOfTheDayCreate, MicroLessonCreate } from '../types/microlearning'

const STALE = 2 * 60 * 1000

// Flashcards
export function useFlashcardDecks(params?: Parameters<typeof microApi.listDecks>[0]) {
  return useQuery({ queryKey: ['flashcard-decks', params], queryFn: () => microApi.listDecks(params), staleTime: STALE })
}

export function useFlashcardDeck(id: number) {
  return useQuery({ queryKey: ['flashcard-decks', id], queryFn: () => microApi.getDeck(id), staleTime: STALE, enabled: !!id })
}

export function useStudyCards(deckId: number) {
  return useQuery({ queryKey: ['study-cards', deckId], queryFn: () => microApi.studyCards(deckId), staleTime: 30 * 1000, enabled: !!deckId })
}

export function useFlashcardStats() {
  return useQuery({ queryKey: ['flashcard-stats'], queryFn: () => microApi.flashcardStats(), staleTime: STALE })
}

export function useCreateFlashcardDeck() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: FlashcardDeckCreate) => microApi.createDeck(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['flashcard-decks'] }) })
}

export function useAddFlashcard() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ deckId, data }: { deckId: number; data: FlashcardCreate }) => microApi.addCard(deckId, data), onSuccess: () => qc.invalidateQueries({ queryKey: ['flashcard-decks'] }) })
}

export function useAnswerFlashcard() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: { card_id: number; quality: number }) => microApi.answerCard(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['study-cards'] }) })
}

// Daily challenges
export function useDailyChallenge() {
  return useQuery({ queryKey: ['daily-challenge'], queryFn: () => microApi.getDaily(), staleTime: 5 * 60 * 1000 })
}

export function useStreak() {
  return useQuery({ queryKey: ['daily-streak'], queryFn: () => microApi.getStreak(), staleTime: STALE })
}

export function useLeaderboard(params?: Parameters<typeof microApi.leaderboard>[0]) {
  return useQuery({ queryKey: ['leaderboard', params], queryFn: () => microApi.leaderboard(params), staleTime: STALE })
}

export function useCreateDailyChallenge() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: DailyChallengeCreate) => microApi.createDaily(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['daily-challenge'] }) })
}

export function useSubmitDailyChallenge() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: { answers: number[]; time_spent_seconds: number }) => microApi.submitDaily(data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['daily-challenge'] }); qc.invalidateQueries({ queryKey: ['daily-streak'] }) } })
}

// Tips
export function useTodayTip() {
  return useQuery({ queryKey: ['today-tip'], queryFn: () => microApi.todayTip(), staleTime: 10 * 60 * 1000 })
}

export function useCreateTip() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: TipOfTheDayCreate) => microApi.createTip(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['today-tip'] }) })
}

// Micro lessons
export function useMicroLessons(params?: Parameters<typeof microApi.listLessons>[0]) {
  return useQuery({ queryKey: ['micro-lessons', params], queryFn: () => microApi.listLessons(params), staleTime: STALE })
}

export function useMicroLesson(id: number) {
  return useQuery({ queryKey: ['micro-lessons', id], queryFn: () => microApi.getLesson(id), staleTime: STALE, enabled: !!id })
}

export function useUpdateMicroLessonProgress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ lessonId, data }: { lessonId: number; data: { watch_percent: number } }) => microApi.updateProgress(lessonId, data),
    onSuccess: (_, { lessonId }) => {
      qc.invalidateQueries({ queryKey: ['micro-lessons', lessonId] })
      qc.invalidateQueries({ queryKey: ['micro-lessons'] })
    },
  })
}

export function useCompleteMicroLesson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ lessonId, data }: { lessonId: number; data?: { answers?: number[] } }) => microApi.completeLesson(lessonId, data),
    onSuccess: (_, { lessonId }) => {
      qc.invalidateQueries({ queryKey: ['micro-lessons', lessonId] })
      qc.invalidateQueries({ queryKey: ['micro-lessons'] })
    },
  })
}

export function useCreateMicroLesson() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: MicroLessonCreate) => microApi.createLesson(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['micro-lessons'] }) })
}

export function usePublishMicroLesson() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => microApi.publishLesson(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['micro-lessons'] }) })
}
