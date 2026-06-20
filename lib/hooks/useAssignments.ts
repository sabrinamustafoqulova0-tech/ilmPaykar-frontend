import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { assignmentsApi } from '../api/assignments'
import { AssignmentCreate, AssignmentUpdate, AssignmentGrade } from '../types/assignment'

const STALE = 2 * 60 * 1000

export function useAssignments(params?: Parameters<typeof assignmentsApi.list>[0]) {
  return useQuery({
    queryKey: ['assignments', params],
    queryFn: () => assignmentsApi.list(params),
    staleTime: STALE,
  })
}

export function useAssignment(id: number) {
  return useQuery({
    queryKey: ['assignments', id],
    queryFn: () => assignmentsApi.get(id),
    staleTime: STALE,
    enabled: !!id,
  })
}

export function useCreateAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: AssignmentCreate) => assignmentsApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments'] }),
  })
}

export function useUpdateAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignmentUpdate }) => assignmentsApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments'] }),
  })
}

export function usePublishAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => assignmentsApi.publish(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments'] }),
  })
}

export function useDeleteAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => assignmentsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments'] }),
  })
}

export function useAssignmentSubmissions(assignmentId: number, params?: { status?: string; skip?: number; limit?: number }) {
  return useQuery({
    queryKey: ['assignments', assignmentId, 'submissions', params],
    queryFn: () => assignmentsApi.getSubmissions(assignmentId, params),
    staleTime: STALE,
    enabled: !!assignmentId,
  })
}

export function useGradeSubmission() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ submissionId, data }: { submissionId: number; data: AssignmentGrade }) =>
      assignmentsApi.grade(submissionId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments'] }),
  })
}
