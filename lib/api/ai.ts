import api from './client'
import { ChatRequest, ChatResponse, ConversationRead, ConversationDetail, AIQuotaStatus, PersonalizedRecommendations, AIAnalyticsSummary } from '../types/ai'

export const aiApi = {
  chat: (data: ChatRequest) =>
    api.post<ChatResponse>('/ai/chat', data).then(r => r.data),

  history: (params?: { skip?: number; limit?: number }) =>
    api.get<ConversationRead[]>('/ai/chat/history', { params }).then(r => r.data).catch(() => []),

  getConversation: (id: number) =>
    api.get<ConversationDetail>(`/ai/chat/${id}`).then(r => r.data),

  deleteConversation: (id: number) =>
    api.delete(`/ai/chat/${id}`).then(r => r.data),

  messageFeedback: (messageId: number, data: { rating?: number; helpful?: boolean }) =>
    api.post(`/ai/chat/messages/${messageId}/feedback`, data).then(r => r.data),

  quota: () =>
    api.get<AIQuotaStatus>('/ai/quota').then(r => r.data).catch(() => ({ daily_messages_used: 0, daily_messages_limit: 50, daily_tokens_used: 0, daily_tokens_limit: 100000, can_use: true, resets_at: '' } as AIQuotaStatus)),

  recommendations: (params?: { language?: string }) =>
    api.get<PersonalizedRecommendations>('/ai/recommendations', { params }).then(r => r.data),

  analyticsSummary: (params?: { days?: number }) =>
    api.get<AIAnalyticsSummary>('/ai/analytics/summary', { params }).then(r => r.data),
}
