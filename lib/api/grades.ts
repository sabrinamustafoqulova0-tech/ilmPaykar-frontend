import api from './client'
import {
  AcademicLeaderboardResponse,
  CourseGradeParticipant,
  DailyGradeCreate,
  DailyGrade,
  ManualGradeCreate,
  ManualGradeUpdate,
  UserCourseGrade,
  UserDailyGradesResponse,
  UserGradebookResponse,
  UserGradeSummary,
} from '../types/grades'

export const gradesApi = {
  myGrades: (params?: { course_id?: number; final_only?: boolean; limit?: number; offset?: number }): Promise<UserGradebookResponse> =>
    api.get('/grades/me', { params }).then(r => r.data),

  myDailyGrades: (
    date: string,
    params?: {
      course_id?: number
      only_days_with_activity?: boolean
      only_days_with_grades?: boolean
      available_dates_limit?: number
    },
  ): Promise<UserDailyGradesResponse> =>
    api.get('/grades/me/daily', { params: { date, ...params } }).then(r => r.data),

  myCourses: (params?: { limit?: number; offset?: number }): Promise<UserCourseGrade[]> =>
    api.get('/grades/me/courses', { params }).then(r => r.data),

  userGrades: (userId: number, params?: { course_id?: number; final_only?: boolean; limit?: number; offset?: number }): Promise<UserGradebookResponse> =>
    api.get(`/grades/users/${userId}`, { params }).then(r => r.data),

  userDailyGrades: (
    userId: number,
    date: string,
    params?: {
      course_id?: number
      only_days_with_activity?: boolean
      only_days_with_grades?: boolean
      available_dates_limit?: number
    },
  ): Promise<UserDailyGradesResponse> =>
    api.get(`/grades/users/${userId}/daily`, { params: { date, ...params } }).then(r => r.data),

  userSummaries: (userIds: number[], params?: { course_id?: number }): Promise<UserGradeSummary[]> =>
    api.get('/grades/summaries', {
      params: {
        user_ids: userIds.join(','),
        ...params,
      },
    }).then(r => r.data),

  courseUserGrades: (courseId: number, userId: number, params?: { final_only?: boolean; limit?: number; offset?: number }): Promise<UserGradebookResponse> =>
    api.get(`/grades/courses/${courseId}/users/${userId}`, { params }).then(r => r.data),

  courseGradebook: (courseId: number, params?: { limit?: number; offset?: number }): Promise<CourseGradeParticipant[]> =>
    api.get(`/grades/courses/${courseId}`, { params }).then(r => r.data),

  createManualGrade: (data: ManualGradeCreate) =>
    api.post('/grades/manual', data).then(r => r.data),

  updateManualGrade: (entryId: number, data: ManualGradeUpdate) =>
    api.patch(`/grades/manual/${entryId}`, data).then(r => r.data),

  createDailyGrade: (data: DailyGradeCreate): Promise<DailyGrade> =>
    api.post('/grades/daily', data).then(r => r.data),

  leaderboard: (params?: { scope?: 'global' | 'store'; period?: 'daily' | 'weekly' | 'monthly' | 'all_time'; limit?: number }): Promise<AcademicLeaderboardResponse> =>
    api.get('/grades/leaderboard', { params }).then(r => r.data),

  courseLeaderboard: (courseId: number, params?: { scope?: 'global' | 'store'; period?: 'daily' | 'weekly' | 'monthly' | 'all_time'; limit?: number }): Promise<AcademicLeaderboardResponse> =>
    api.get(`/grades/courses/${courseId}/leaderboard`, { params }).then(r => r.data),
}
