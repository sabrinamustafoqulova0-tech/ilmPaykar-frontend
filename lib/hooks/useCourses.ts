'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { coursesApi } from '../api/courses'

export function useCourses(params?: { page?: number; page_size?: number; status_filter?: string; search?: string }) {
  return useQuery({
    queryKey: ['courses', params],
    queryFn: () => coursesApi.list(params),
    staleTime: 2 * 60 * 1000,
  })
}

export function useCourse(id: number) {
  return useQuery({
    queryKey: ['course', id],
    queryFn: () => coursesApi.get(id),
    enabled: !!id,
  })
}

export function useCourseProgress(courseId: number, enabled: boolean = true) {
  return useQuery({
    queryKey: ['courseProgress', courseId],
    queryFn: () => coursesApi.getCourseProgress(courseId),
    enabled: enabled && !!courseId,
  })
}

export function useMyCourseProgress() {
  return useQuery({
    queryKey: ['myCourseProgress'],
    queryFn: coursesApi.myCourseProgress,
  })
}

export function useStartCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (courseId: number) => coursesApi.startCourse(courseId),
    onSuccess: (data) => {
      qc.setQueryData(['courseProgress', data.course_id], data)
    },
  })
}

export function useMyPaths() {
  return useQuery({
    queryKey: ['paths'],
    queryFn: coursesApi.myPaths,
  })
}
