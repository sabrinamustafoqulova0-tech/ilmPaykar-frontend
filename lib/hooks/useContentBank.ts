import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { contentBankApi } from '../api/content-bank'
import { ContentBankUpdate } from '../types/content-bank'

const STALE = 2 * 60 * 1000

export function useContentBank(
  params?: Parameters<typeof contentBankApi.list>[0],
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ['content-bank', params],
    queryFn: () => contentBankApi.list(params),
    staleTime: STALE,
    enabled: options?.enabled ?? true,
  })
}

export function useContentItem(id: number) {
  return useQuery({
    queryKey: ['content-bank', id],
    queryFn: () => contentBankApi.get(id),
    staleTime: STALE,
    enabled: !!id,
  })
}

export function useUploadContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ file, params }: { file: File; params: { title_ru: string; title_tj?: string; content_type?: string } }) =>
      contentBankApi.upload(file, params),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['content-bank'] }),
  })
}

export function useUpdateContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ContentBankUpdate }) => contentBankApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['content-bank'] }),
  })
}

export function useDeleteContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => contentBankApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['content-bank'] }),
  })
}
