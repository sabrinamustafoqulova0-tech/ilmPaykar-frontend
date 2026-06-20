import api from './client'
import {
  FlashcardDeckCreate, FlashcardDeckRead, FlashcardDeckDetail, FlashcardCreate, FlashcardWithProgress, FlashcardStats,
  DailyChallengeCreate, DailyChallengeRead, DailyChallengeDetail, DailyChallengeResult, UserStreakRead, LeaderboardEntry,
  TipOfTheDayCreate, TipOfTheDayRead,
  MicroLessonCreate, MicroLessonListItem, MicroLessonDetail, MicroLessonCompleteResult,
} from '../types/microlearning'
import { PaginatedResponse } from '../types/user'

export const microApi = {
  // Flashcards
  listDecks: (params?: { page?: number; page_size?: number; category?: string; search?: string }) =>
    api.get<PaginatedResponse<FlashcardDeckRead>>('/micro/flashcards/decks', { params }).then(r => r.data),

  createDeck: (data: FlashcardDeckCreate) =>
    api.post<FlashcardDeckRead>('/micro/flashcards/decks', data).then(r => r.data),

  getDeck: (id: number) =>
    api.get<FlashcardDeckDetail>(`/micro/flashcards/decks/${id}`).then(r => r.data),

  addCard: (deckId: number, data: FlashcardCreate) =>
    api.post(`/micro/flashcards/decks/${deckId}/cards`, data).then(r => r.data),

  studyCards: (deckId: number, params?: { limit?: number }) =>
    api.get<FlashcardWithProgress[]>(`/micro/flashcards/study/${deckId}`, { params }).then(r => r.data),

  answerCard: (data: { card_id: number; quality: number }) =>
    api.post('/micro/flashcards/answer', data).then(r => r.data),

  flashcardStats: () =>
    api.get<FlashcardStats>('/micro/flashcards/stats').then(r => r.data),

  // Daily challenges
  getDaily: () =>
    api.get<DailyChallengeDetail>('/micro/daily').then(r => r.data),

  createDaily: (data: DailyChallengeCreate) =>
    api.post<DailyChallengeRead>('/micro/daily', data).then(r => r.data),

  submitDaily: (data: { answers: number[]; time_spent_seconds: number }) =>
    api.post<DailyChallengeResult>('/micro/daily/submit', data).then(r => r.data),

  getStreak: () =>
    api.get<UserStreakRead>('/micro/daily/streak').then(r => r.data),

  leaderboard: (params?: { period?: string; limit?: number }) =>
    api.get<{ period: string; entries: LeaderboardEntry[]; my_rank: number | null; my_score: number | null }>('/micro/daily/leaderboard', { params }).then(r => r.data),

  // Tips
  todayTip: () =>
    api.get<TipOfTheDayRead>('/micro/tips/today').then(r => r.data),

  createTip: (data: TipOfTheDayCreate) =>
    api.post<TipOfTheDayRead>('/micro/tips', data).then(r => r.data),

  saveTip: (tipId: number) =>
    api.post(`/micro/tips/${tipId}/save`).then(r => r.data),

  unsaveTip: (tipId: number) =>
    api.delete(`/micro/tips/${tipId}/save`).then(r => r.data),

  savedTips: (params?: { limit?: number; offset?: number }) =>
    api.get<TipOfTheDayRead[]>('/micro/tips/saved', { params }).then(r => r.data),

  // Micro lessons
  listLessons: (params?: { page?: number; page_size?: number; category?: string; search?: string; status_filter?: string }) =>
    api.get<PaginatedResponse<MicroLessonListItem>>('/micro/lessons', { params }).then(r => r.data),

  createLesson: (data: MicroLessonCreate) =>
    api.post<MicroLessonDetail>('/micro/lessons', data).then(r => r.data),

  getLesson: (id: number) =>
    api.get<MicroLessonDetail>(`/micro/lessons/${id}`).then(r => r.data),

  updateProgress: (lessonId: number, data: { watch_percent: number }) =>
    api.post(`/micro/lessons/${lessonId}/progress`, data).then(r => r.data),

  completeLesson: (lessonId: number, data?: { answers?: number[] }) =>
    api.post<MicroLessonCompleteResult>(`/micro/lessons/${lessonId}/complete`, data).then(r => r.data),

  publishLesson: (lessonId: number) =>
    api.post(`/micro/lessons/${lessonId}/publish`).then(r => r.data),
}
