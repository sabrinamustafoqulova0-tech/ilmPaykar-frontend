'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { enrollmentsApi } from '../api/enrollments'
import { EnrollmentCreate, BulkEnrollmentCreate } from '../types/learning-path'

export function useEnrollments(params?: { page?: number; page_size?: number; learning_path_id?: number; user_id?: number; status_filter?: string; overdue_only?: boolean }) {
  return useQuery({
    queryKey: ['enrollments', params],
    queryFn: () => enrollmentsApi.list(params),
    staleTime: 2 * 60 * 1000,
  })
}

export function useMyEnrollments() {
  return useQuery({
    queryKey: ['myEnrollments'],
    queryFn: enrollmentsApi.my,
    staleTime: 2 * 60 * 1000,
  })
}

export function useAssignEnrollment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: EnrollmentCreate) => enrollmentsApi.assign(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['enrollments'] })
      qc.invalidateQueries({ queryKey: ['myEnrollments'] })
    },
  })
}

export function useBulkEnroll() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: BulkEnrollmentCreate) => enrollmentsApi.bulkAssign(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['enrollments'] }),
  })
}

export function useCancelEnrollment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => enrollmentsApi.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['enrollments'] })
      qc.invalidateQueries({ queryKey: ['myEnrollments'] })
    },
  })
}
