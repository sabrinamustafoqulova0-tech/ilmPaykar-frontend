import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { scormApi } from '../api/scorm'
import { SCORMPackageUpdate } from '../types/scorm'

const STALE = 2 * 60 * 1000

export function useScormPackages(params?: Parameters<typeof scormApi.list>[0]) {
  return useQuery({
    queryKey: ['scorm-packages', params],
    queryFn: () => scormApi.list(params),
    staleTime: STALE,
  })
}

export function useScormPackage(id: number) {
  return useQuery({
    queryKey: ['scorm-packages', id],
    queryFn: () => scormApi.get(id),
    staleTime: STALE,
    enabled: !!id,
  })
}

export function useScormManifest(id: number) {
  return useQuery({
    queryKey: ['scorm-packages', id, 'manifest'],
    queryFn: () => scormApi.manifest(id),
    staleTime: STALE,
    enabled: !!id,
  })
}

export function useUploadScorm() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ file, params }: { file: File; params: { title_ru: string; title_tj: string; description_ru?: string } }) =>
      scormApi.upload(file, params),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scorm-packages'] }),
  })
}

export function useValidateScorm() {
  return useMutation({
    mutationFn: (file: File) => scormApi.validate(file),
  })
}

export function useUpdateScorm() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: SCORMPackageUpdate }) => scormApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scorm-packages'] }),
  })
}

export function useDeleteScorm() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => scormApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scorm-packages'] }),
  })
}

export function useReparseScorm() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => scormApi.reparse(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scorm-packages'] }),
  })
}

export function useExportScorm() {
  return useMutation({
    mutationFn: (id: number) => scormApi.export(id),
  })
}
