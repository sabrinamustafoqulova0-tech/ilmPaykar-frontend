'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { gamificationApi } from '../api/gamification'

export function useMyGamification() {
  return useQuery({
    queryKey: ['gamification', 'me'],
    queryFn: gamificationApi.myProfile,
    staleTime: 2 * 60 * 1000,
  })
}

export function useLeaderboard(params?: { scope?: 'global' | 'store'; period?: 'daily' | 'weekly' | 'monthly' | 'all_time' }) {
  return useQuery({
    queryKey: ['leaderboard', params],
    queryFn: async () => {
      const response = await gamificationApi.leaderboard(params)
      return response
    },
    staleTime: 60 * 1000,
  })
}

export function useMyAchievements() {
  return useQuery({
    queryKey: ['achievements', 'me'],
    queryFn: gamificationApi.myAchievements,
  })
}

export function useRewards() {
  return useQuery({
    queryKey: ['rewards'],
    queryFn: gamificationApi.rewards,
  })
}

export function useCreateReward() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: gamificationApi.createReward,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rewards'] })
    },
  })
}

export function useUpdateReward() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Parameters<typeof gamificationApi.updateReward>[1] }) =>
      gamificationApi.updateReward(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rewards'] })
    },
  })
}

export function useDeleteReward() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => gamificationApi.deleteReward(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rewards'] })
    },
  })
}

export function useTransactions(params?: { limit?: number; offset?: number; type?: string }) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: () => gamificationApi.transactions(params),
  })
}

export function useRedeemReward() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => gamificationApi.redeemReward(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gamification', 'me'] })
      qc.invalidateQueries({ queryKey: ['rewards'] })
    },
  })
}
