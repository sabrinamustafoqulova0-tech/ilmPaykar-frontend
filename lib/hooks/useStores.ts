import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { storesApi } from '../api/stores'
import { StoreCreate, StoreUpdate } from '../types/store'

const STALE = 2 * 60 * 1000

export function useStores(
  params?: Parameters<typeof storesApi.list>[0],
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ['stores', params],
    queryFn: () => storesApi.list(params),
    staleTime: STALE,
    enabled: options?.enabled ?? true,
  })
}

export function useStore(id: number) {
  return useQuery({ queryKey: ['stores', id], queryFn: () => storesApi.get(id), staleTime: STALE, enabled: !!id })
}

export function useCreateStore() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: StoreCreate) => storesApi.create(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }) })
}

export function useUpdateStore() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ id, data }: { id: number; data: StoreUpdate }) => storesApi.update(id, data), onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }) })
}

export function useDeleteStore() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => storesApi.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }) })
}
