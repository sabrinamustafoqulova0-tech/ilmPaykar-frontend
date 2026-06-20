import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { exportsApi } from '../api/exports'
import { ExportTemplateCreate, ExportJobCreate, QuickExportRequest, ExportScheduleCreate, ExportScheduleUpdate } from '../types/export'

const STALE = 2 * 60 * 1000

export function useExportTypes() {
  return useQuery({ queryKey: ['export-types'], queryFn: () => exportsApi.listTypes(), staleTime: 10 * 60 * 1000 })
}

export function useExportTemplates(params?: Parameters<typeof exportsApi.listTemplates>[0]) {
  return useQuery({ queryKey: ['export-templates', params], queryFn: () => exportsApi.listTemplates(params), staleTime: STALE })
}

export function useExportJobs(params?: Parameters<typeof exportsApi.listJobs>[0]) {
  return useQuery({ queryKey: ['export-jobs', params], queryFn: () => exportsApi.listJobs(params), staleTime: 30 * 1000 })
}

export function useExportSchedules(params?: Parameters<typeof exportsApi.listSchedules>[0]) {
  return useQuery({ queryKey: ['export-schedules', params], queryFn: () => exportsApi.listSchedules(params), staleTime: STALE })
}

export function useExportStats() {
  return useQuery({ queryKey: ['export-stats'], queryFn: () => exportsApi.getStats(), staleTime: STALE })
}

export function useCreateExportTemplate() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: ExportTemplateCreate) => exportsApi.createTemplate(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['export-templates'] }) })
}

export function useCreateExportJob() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: ExportJobCreate) => exportsApi.createJob(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['export-jobs'] }) })
}

export function useQuickExport() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: QuickExportRequest) => exportsApi.quickExport(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['export-jobs'] }) })
}

export function useCancelExportJob() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => exportsApi.cancelJob(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['export-jobs'] }) })
}

export function useCreateExportSchedule() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: ExportScheduleCreate) => exportsApi.createSchedule(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['export-schedules'] }) })
}

export function useUpdateExportSchedule() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ id, data }: { id: number; data: ExportScheduleUpdate }) => exportsApi.updateSchedule(id, data), onSuccess: () => qc.invalidateQueries({ queryKey: ['export-schedules'] }) })
}

export function useDeleteExportSchedule() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => exportsApi.deleteSchedule(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['export-schedules'] }) })
}
