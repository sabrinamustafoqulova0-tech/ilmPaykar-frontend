import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { rolesApi } from '../api/roles'
import { RoleCreate, RoleUpdate } from '../types/role'

const STALE = 2 * 60 * 1000

export function useRoles(
  params?: Parameters<typeof rolesApi.list>[0],
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ['roles', params],
    queryFn: () => rolesApi.list(params),
    staleTime: STALE,
    enabled: options?.enabled ?? true,
  })
}

export function useRole(id: number) {
  return useQuery({ queryKey: ['roles', id], queryFn: () => rolesApi.get(id), staleTime: STALE, enabled: !!id })
}

export function useCreateRole() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: RoleCreate) => rolesApi.create(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }) })
}

export function useUpdateRole() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ id, data }: { id: number; data: RoleUpdate }) => rolesApi.update(id, data), onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }) })
}

export function useDeleteRole() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => rolesApi.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }) })
}
