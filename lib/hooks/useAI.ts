import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { aiApi } from '../api/ai'
import { ChatRequest } from '../types/ai'

const STALE = 2 * 60 * 1000

export function useAIQuota() {
  return useQuery({ queryKey: ['ai-quota'], queryFn: () => aiApi.quota(), staleTime: 30 * 1000 })
}

export function useChatHistory(params?: Parameters<typeof aiApi.history>[0]) {
  return useQuery({ queryKey: ['ai-history', params], queryFn: () => aiApi.history(params), staleTime: STALE })
}

export function useConversation(id: number) {
  return useQuery({ queryKey: ['ai-conversation', id], queryFn: () => aiApi.getConversation(id), staleTime: STALE, enabled: !!id })
}

export function useRecommendations(params?: Parameters<typeof aiApi.recommendations>[0]) {
  return useQuery({ queryKey: ['ai-recommendations', params], queryFn: () => aiApi.recommendations(params), staleTime: 5 * 60 * 1000 })
}

export function useAIAnalytics(params?: Parameters<typeof aiApi.analyticsSummary>[0]) {
  return useQuery({ queryKey: ['ai-analytics', params], queryFn: () => aiApi.analyticsSummary(params), staleTime: STALE })
}

export function useSendMessage() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: ChatRequest) => aiApi.chat(data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['ai-history'] }); qc.invalidateQueries({ queryKey: ['ai-quota'] }) } })
}

export function useDeleteConversation() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => aiApi.deleteConversation(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['ai-history'] }) })
}
