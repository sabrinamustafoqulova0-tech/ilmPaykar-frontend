'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { newsApi } from '../api/news'
import { ReactionType } from '../types/news'

export function useNews(params?: { page?: number; page_size?: number; category_id?: number; status?: string }) {
  return useQuery({
    queryKey: ['news', params],
    queryFn: () => newsApi.list(params),
    staleTime: 60 * 1000,
  })
}

export function useNewsPost(id: number) {
  return useQuery({
    queryKey: ['news', id],
    queryFn: () => newsApi.get(id),
    enabled: !!id,
  })
}

export function useNewsComments(id: number) {
  return useQuery({
    queryKey: ['news', id, 'comments'],
    queryFn: () => newsApi.comments(id),
    enabled: !!id,
  })
}

export function useNewsCategories() {
  return useQuery({
    queryKey: ['news-categories'],
    queryFn: newsApi.categories,
    staleTime: 10 * 60 * 1000,
  })
}

export function useReact() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reaction }: { id: number; reaction: ReactionType | null }) =>
      newsApi.react(id, reaction),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['news', id] })
      qc.invalidateQueries({ queryKey: ['news'] })
    },
  })
}

export function useAddComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, content, parent_id }: { id: number; content: string; parent_id?: number }) =>
      newsApi.addComment(id, content, parent_id),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['news', id, 'comments'] })
      qc.invalidateQueries({ queryKey: ['news', id] })
      qc.invalidateQueries({ queryKey: ['news'] })
    },
  })
}
