import api from './client'

export interface LearnerDashboard {
  total_points: number
  level: number
  level_name_ru: string | null
  active_courses: number
  completed_courses: number
  streak_days: number
  upcoming_deadlines: Array<{
    course_title: string
    deadline: string
    progress: number
  }>
}

export interface ExecutiveOverview {
  total_users: number
  active_users: number
  total_courses: number
  published_courses: number
  avg_completion_rate: number
  total_points_issued: number
  store_stats: Array<{
    store_id: number
    store_name: string
    users_count: number
    avg_completion: number
    total_points: number
  }>
}

export interface LearningStats {
  funnel: {
    total_users: number
    enrolled: number
    started: number
    completed: number
  }
  course_stats: {
    total_progress_records: number
    completed: number
    in_progress: number
    total_learning_hours: number
    period_learning_hours: number
  }
  scorm_stats: {
    total_modules: number
    total_launches: number
    total_completions: number
    total_passed: number
    total_attempts: number
    completion_rate: number
    pass_rate: number
    avg_score: number
    avg_time_minutes: number
    unique_learners: number
  } | null
  module_types: Array<{
    type: string
    label: string
    total_modules: number
    completions: number
    unique_learners: number
    avg_time_minutes: number
    avg_score: number
  }>
  top_courses: Array<{
    course_id: number
    title: string
    course_type: string
    learners: number
    completed: number
    completion_rate: number
    avg_progress: number
    avg_score: number
    total_hours: number
  }>
  daily_activity: Array<{
    date: string
    module_completions: number
    active_learners: number
    learning_minutes: number
  }>
  quiz_stats: {
    total_attempts: number
    passed: number
    pass_rate: number
    avg_score: number
  }
  comparison: {
    active_learners: {
      current: number
      previous: number
      delta: number
      delta_percent: number
    }
    module_completions: {
      current: number
      previous: number
      delta: number
      delta_percent: number
    }
    learning_hours: {
      current: number
      previous: number
      delta: number
      delta_percent: number
    }
    quiz_pass_rate: {
      current: number
      previous: number
      delta: number
      delta_percent: number
    }
    scorm_pass_rate: {
      current: number
      previous: number
      delta: number
      delta_percent: number
    }
  }
}

export interface ExecutiveTrendPoint {
  date: string
  value: number
}

export interface ExecutiveTrends {
  metric: 'completions' | 'enrollments' | 'users' | 'points'
  period: 'daily' | 'weekly' | 'monthly'
  data: ExecutiveTrendPoint[]
}

export interface ActionableAnalytics {
  overdue_enrollments: {
    count: number
    items: Array<{
      user_id: number
      full_name: string
      store_name: string | null
      course_title: string
      progress_percent: number
      deadline_at: string | null
      days_overdue: number
    }>
  }
  not_started_courses: {
    count: number
    items: Array<{
      user_id: number
      full_name: string
      store_name: string | null
      course_title: string
      assigned_at: string | null
      deadline_at: string | null
      days_since_assignment: number
    }>
  }
  stalled_courses: {
    count: number
    items: Array<{
      user_id: number
      full_name: string
      store_name: string | null
      course_title: string
      progress_percent: number
      last_accessed_at: string | null
      days_inactive: number | null
    }>
  }
  failed_quizzes: {
    count: number
    items: Array<{
      user_id: number
      full_name: string
      store_name: string | null
      course_title: string
      failed_attempts: number
      avg_score: number
      last_attempt_at: string | null
    }>
  }
}

export const dashboardApi = {
  learner: (): Promise<LearnerDashboard> =>
    api.get('/dashboard/learner').then(r => r.data).catch(() => ({
      total_points: 0,
      level: 1,
      level_name_ru: 'Новичок',
      active_courses: 0,
      completed_courses: 0,
      streak_days: 0,
      upcoming_deadlines: [],
    })),

  executive: (params?: { store_id?: number }): Promise<ExecutiveOverview> =>
    api.get('/dashboard/executive/overview', { params }).then(r => r.data),

  storeOverview: () =>
    api.get('/dashboard/store/overview').then(r => r.data),

  trends: (params?: {
    metric?: 'completions' | 'enrollments' | 'users' | 'points'
    period?: 'daily' | 'weekly' | 'monthly'
    days?: number
    store_id?: number
  }): Promise<ExecutiveTrends> =>
    api.get('/dashboard/executive/trends', { params }).then(r => r.data),

  actionItems: (params?: { days?: number; store_id?: number; course_id?: number; item_limit?: number }): Promise<ActionableAnalytics> =>
    api.get('/dashboard/executive/action-items', { params }).then(r => r.data),

  learningStats: (params?: { days?: number; store_id?: number; course_id?: number; module_type?: string; top_courses_limit?: number }): Promise<LearningStats> =>
    api.get('/dashboard/executive/learning-stats', { params }).then(r => r.data),
}
