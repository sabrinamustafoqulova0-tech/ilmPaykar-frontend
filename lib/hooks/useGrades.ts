'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { gradesApi } from '../api/grades'
import { DailyGradeCreate, ManualGradeCreate, ManualGradeUpdate } from '../types/grades'

export function useMyGrades(params?: { course_id?: number; final_only?: boolean; limit?: number; offset?: number }) {
  return useQuery({
    queryKey: ['grades', 'me', params],
    queryFn: () => gradesApi.myGrades(params),
    staleTime: 60 * 1000,
  })
}

export function useMyDailyGrades(
  date: string,
  params?: {
    course_id?: number
    only_days_with_activity?: boolean
    only_days_with_grades?: boolean
    available_dates_limit?: number
  },
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ['grades', 'me', 'daily', date, params],
    queryFn: () => gradesApi.myDailyGrades(date, params),
    enabled: enabled && !!date,
    staleTime: 60 * 1000,
  })
}

export function useMyCourseGrades(params?: { limit?: number; offset?: number }) {
  return useQuery({
    queryKey: ['grades', 'me', 'courses', params],
    queryFn: () => gradesApi.myCourses(params),
    staleTime: 60 * 1000,
  })
}

export function useUserGrades(userId: number, params?: { course_id?: number; final_only?: boolean; limit?: number; offset?: number }, enabled: boolean = true) {
  return useQuery({
    queryKey: ['grades', 'user', userId, params],
    queryFn: () => gradesApi.userGrades(userId, params),
    enabled: enabled && !!userId,
    staleTime: 60 * 1000,
  })
}

export function useUserDailyGrades(
  userId: number,
  date: string,
  params?: {
    course_id?: number
    only_days_with_activity?: boolean
    only_days_with_grades?: boolean
    available_dates_limit?: number
  },
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ['grades', 'user', userId, 'daily', date, params],
    queryFn: () => gradesApi.userDailyGrades(userId, date, params),
    enabled: enabled && !!userId && !!date,
    staleTime: 60 * 1000,
  })
}

export function useUserGradeSummaries(userIds: number[], params?: { course_id?: number }, enabled: boolean = true) {
  const normalizedUserIds = Array.from(new Set(userIds.filter(Boolean)))

  return useQuery({
    queryKey: ['grades', 'summaries', normalizedUserIds, params],
    queryFn: () => gradesApi.userSummaries(normalizedUserIds, params),
    enabled: enabled && normalizedUserIds.length > 0,
    staleTime: 60 * 1000,
  })
}

export function useCourseUserGrades(courseId: number, userId: number, params?: { final_only?: boolean; limit?: number; offset?: number }, enabled: boolean = true) {
  return useQuery({
    queryKey: ['grades', 'course-user', courseId, userId, params],
    queryFn: () => gradesApi.courseUserGrades(courseId, userId, params),
    enabled: enabled && !!courseId && !!userId,
    staleTime: 60 * 1000,
  })
}

export function useCourseGradebook(courseId: number | null, params?: { limit?: number; offset?: number }) {
  return useQuery({
    queryKey: ['grades', 'course', courseId, params],
    queryFn: () => gradesApi.courseGradebook(courseId!, params),
    enabled: !!courseId,
    staleTime: 60 * 1000,
  })
}

export function useAcademicLeaderboard(params?: { scope?: 'global' | 'store'; period?: 'daily' | 'weekly' | 'monthly' | 'all_time'; limit?: number }) {
  return useQuery({
    queryKey: ['grades', 'leaderboard', params],
    queryFn: () => gradesApi.leaderboard(params),
    staleTime: 60 * 1000,
  })
}

export function useCourseLeaderboard(courseId: number | null, params?: { scope?: 'global' | 'store'; period?: 'daily' | 'weekly' | 'monthly' | 'all_time'; limit?: number }) {
  return useQuery({
    queryKey: ['grades', 'course-leaderboard', courseId, params],
    queryFn: () => gradesApi.courseLeaderboard(courseId!, params),
    enabled: !!courseId,
    staleTime: 60 * 1000,
  })
}

export function useCreateManualGrade() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: (data: ManualGradeCreate) => gradesApi.createManualGrade(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['grades'] })
      if (variables.course_id) {
        qc.invalidateQueries({ queryKey: ['courseProgress', variables.course_id] })
      }
    },
  })
}

export function useUpdateManualGrade() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: ({ entryId, data }: { entryId: number; data: ManualGradeUpdate }) =>
      gradesApi.updateManualGrade(entryId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['grades'] })
      qc.invalidateQueries({ queryKey: ['courseProgress'] })
    },
  })
}

export function useCreateDailyGrade() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: (data: DailyGradeCreate) => gradesApi.createDailyGrade(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['grades'] })
    },
  })
}
