import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { courseBuilderApi } from '../api/course-builder'
import { BasicInfoData, WizardStep } from '../types/course-builder'

const STALE = 2 * 60 * 1000

export function useDrafts() {
  return useQuery({
    queryKey: ['course-builder-drafts'],
    queryFn: () => courseBuilderApi.listDrafts(),
    staleTime: STALE,
  })
}

export function useWizardState(draftId: number) {
  return useQuery({
    queryKey: ['course-builder-drafts', draftId, 'state'],
    queryFn: () => courseBuilderApi.getState(draftId),
    staleTime: STALE,
    enabled: !!draftId,
  })
}

export function useStepData(draftId: number, step: WizardStep) {
  return useQuery({
    queryKey: ['course-builder-drafts', draftId, 'steps', step],
    queryFn: () => courseBuilderApi.getStep(draftId, step),
    staleTime: STALE,
    enabled: !!draftId,
  })
}

export function useCoursePreview(draftId: number) {
  return useQuery({
    queryKey: ['course-builder-drafts', draftId, 'preview'],
    queryFn: () => courseBuilderApi.getPreview(draftId),
    staleTime: STALE,
    enabled: !!draftId,
  })
}

export function useCreateDraft() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (courseId?: number) => courseBuilderApi.createDraft(courseId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['course-builder-drafts'] }),
  })
}

export function useDeleteDraft() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draftId: number) => courseBuilderApi.deleteDraft(draftId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['course-builder-drafts'] }),
  })
}

export function useSaveStep() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ draftId, step, data, autoSave }: { draftId: number; step: WizardStep; data: Record<string, any>; autoSave?: boolean }) =>
      courseBuilderApi.saveStep(draftId, step, data, autoSave),
    onSuccess: (_, { draftId }) => qc.invalidateQueries({ queryKey: ['course-builder-drafts', draftId] }),
  })
}

export function usePublishDraft() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ draftId, sendNotifications }: { draftId: number; sendNotifications?: boolean }) =>
      courseBuilderApi.publish(draftId, sendNotifications),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['course-builder-drafts'] })
      qc.invalidateQueries({ queryKey: ['courses'] })
    },
  })
}
