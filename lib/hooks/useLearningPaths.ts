'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { learningPathsApi } from '../api/learning-paths'
import { LearningPathCreate, LearningPathUpdate, LearningPathItemCreate } from '../types/learning-path'

export function useLearningPaths(params?: { page?: number; page_size?: number; status_filter?: string; search?: string }) {
  return useQuery({
    queryKey: ['learningPaths', params],
    queryFn: () => learningPathsApi.list(params),
    staleTime: 2 * 60 * 1000,
  })
}

export function useLearningPath(id: number) {
  return useQuery({
    queryKey: ['learningPath', id],
    queryFn: () => learningPathsApi.get(id),
    enabled: !!id,
  })
}

export function useCreateLearningPath() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: LearningPathCreate) => learningPathsApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['learningPaths'] }),
  })
}

export function useUpdateLearningPath() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: LearningPathUpdate }) => learningPathsApi.update(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['learningPaths'] })
      qc.invalidateQueries({ queryKey: ['learningPath', id] })
    },
  })
}

export function usePublishLearningPath() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => learningPathsApi.publish(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['learningPaths'] }),
  })
}

export function useUpdatePathItems() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, items }: { id: number; items: LearningPathItemCreate[] }) => learningPathsApi.updateItems(id, items),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['learningPath', id] })
    },
  })
}

export function useSelfEnrollLearningPath() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => learningPathsApi.selfEnroll(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['learningPath', id] })
      qc.invalidateQueries({ queryKey: ['myEnrollments'] })
      qc.invalidateQueries({ queryKey: ['paths'] })
    },
  })
}

export function useCompleteLearningPathCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ pathId, courseId }: { pathId: number; courseId: number }) =>
      learningPathsApi.completeCourse(pathId, courseId),
    onSuccess: (_, { pathId, courseId }) => {
      qc.invalidateQueries({ queryKey: ['learningPath', pathId] })
      qc.invalidateQueries({ queryKey: ['myEnrollments'] })
      qc.invalidateQueries({ queryKey: ['courseProgress', courseId] })
      qc.invalidateQueries({ queryKey: ['myCourseProgress'] })
      qc.invalidateQueries({ queryKey: ['paths'] })
    },
  })
}
