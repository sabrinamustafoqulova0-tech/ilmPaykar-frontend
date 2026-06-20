import api from './client'

export interface CourseAnalyticsDetail {
  course_id: number
  course_title: string
  total_enrollments: number
  started_count: number
  completed_count: number
  completion_rate: number
  avg_score: number
  avg_time_hours: number
  drop_off_module: string | null
}

export interface CourseFunnelDetail {
  course_id: number
  funnel_stages: Array<{
    stage: string
    count: number
    percent: number
  }>
  module_funnel: Array<{
    module_id: number
    module_title: string
    sort_order: number
    started_count: number
    completed_count: number
    completion_rate: number
  }>
  drop_off_point: {
    module_id: number
    module_title: string
    drop_rate: number
  } | null
  overall_completion_rate: number
}

export interface CourseDropOffAnalysis {
  course_id: number
  modules: Array<{
    module_id: number
    module_title: string
    module_type: string
    sort_order: number
    reached_count: number
    completed_count: number
    drop_off_rate: number
    internal_completion_rate: number
    avg_time_minutes: number
    avg_attempts: number
    is_problem_area: boolean
  }>
  problem_modules: Array<{
    module_id: number
    module_title: string
    module_type: string
    sort_order: number
    reached_count: number
    completed_count: number
    drop_off_rate: number
    internal_completion_rate: number
    avg_time_minutes: number
    avg_attempts: number
    is_problem_area: boolean
  }>
  summary: {
    total_modules: number
    problem_modules_count: number
    highest_drop_off: {
      module_id: number
      module_title: string
      module_type: string
      sort_order: number
      reached_count: number
      completed_count: number
      drop_off_rate: number
      internal_completion_rate: number
      avg_time_minutes: number
      avg_attempts: number
      is_problem_area: boolean
    } | null
  }
}

export interface CohortAnalysis {
  cohort_type: string
  course_id: number | null
  store_id: number | null
  cohorts: Array<{
    cohort: string
    cohort_start: string
    enrolled_count: number
    completed_count: number
    completion_rate: number
    retention: Record<string, number>
  }>
  summary: {
    total_cohorts: number
    avg_completion_rate: number
  }
}

export const analyticsApi = {
  courseAnalytics: (courseId: number, params?: { store_id?: number }): Promise<CourseAnalyticsDetail> =>
    api.get(`/analytics/courses/${courseId}`, { params }).then(r => r.data),

  courseFunnel: (courseId: number, params?: { store_id?: number }): Promise<CourseFunnelDetail> =>
    api.get(`/analytics/funnel/course/${courseId}`, { params }).then(r => r.data),

  courseDropOff: (courseId: number, params?: { store_id?: number }): Promise<CourseDropOffAnalysis> =>
    api.get(`/analytics/funnel/course/${courseId}/drop-off`, { params }).then(r => r.data),

  cohort: (params?: { cohort_type?: string; course_id?: number; store_id?: number; months_back?: number }): Promise<CohortAnalysis> =>
    api.get('/analytics/cohort', { params }).then(r => r.data),
}
