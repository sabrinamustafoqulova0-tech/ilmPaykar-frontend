import api, { resolveApiUrl } from './client'
import {
  CourseListItem, CourseDetail, CourseModule, Category,
  CourseVersionsResponse, CourseVersion,
  CourseCreateData, CourseUpdateData, ModuleCreateData, ModuleUpdateData,
  LearningPath, CourseProgress,
} from '../types/course'
import { PaginatedResponse } from '../types/user'
import { QuizAttemptRead } from '../types/quiz'

export interface ScormLaunchData {
  contentId: number
  launchUrl: string
  entryPoint: string
  apiEndpoint: string
  sessionId: string
  moduleId: number
  attemptNumber: number
  cmiData: Record<string, unknown>
  timeLimitSeconds?: number | null
  expiresAt: string
}

function withActivityIdentity<T extends { activity_key?: string; module_type?: string }>(data: T): T {
  const activityKey = data.activity_key ?? data.module_type
  const legacyModuleType = data.module_type ?? data.activity_key

  return {
    ...data,
    ...(activityKey ? { activity_key: activityKey } : {}),
    ...(legacyModuleType ? { module_type: legacyModuleType } : {}),
  } as T
}

export const coursesApi = {
  // ── List / Get ────────────────────────────────────────────────────────────
  list: (params?: {
    page?: number
    page_size?: number
    status_filter?: string
    category_id?: number
    search?: string
  }): Promise<PaginatedResponse<CourseListItem>> =>
    api.get('/courses', { params }).then(r => r.data),

  get: (id: number): Promise<CourseDetail> =>
    api.get(`/courses/${id}`).then(r => r.data),

  // ── Create / Update ───────────────────────────────────────────────────────
  create: (data: CourseCreateData): Promise<CourseDetail> =>
    api.post('/courses', data).then(r => r.data),

  update: (id: number, data: CourseUpdateData): Promise<CourseDetail> =>
    api.patch(`/courses/${id}`, data).then(r => r.data),

  // ── Status actions ────────────────────────────────────────────────────────
  publish: (id: number): Promise<{ success: boolean; message: string }> =>
    api.post(`/courses/${id}/publish`).then(r => r.data),

  archive: (id: number): Promise<{ success: boolean; message: string }> =>
    api.post(`/courses/${id}/archive`).then(r => r.data),

  clone: (id: number, data?: { new_title_ru?: string; new_title_tj?: string }) =>
    api.post(`/courses/${id}/clone`, data ?? {}).then(r => r.data),

  deleteCourse: (id: number): Promise<{ success: boolean; message: string }> =>
    api.delete(`/courses/${id}`).then(r => r.data),

  // ── Cover image ─────────────────────────────────────────────────────────
  uploadCover: (courseId: number, file: File): Promise<{ cover_url: string }> => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post(`/courses/${courseId}/cover`, fd).then(r => r.data)
  },

  // ── Modules ───────────────────────────────────────────────────────────────
  addModule: (courseId: number, data: ModuleCreateData): Promise<CourseModule> =>
    api.post(`/courses/${courseId}/modules`, withActivityIdentity(data)).then(r => r.data),

  updateModule: (courseId: number, moduleId: number, data: ModuleUpdateData): Promise<CourseModule> =>
    api.patch(`/courses/${courseId}/modules/${moduleId}`, withActivityIdentity(data)).then(r => r.data),

  deleteModule: (courseId: number, moduleId: number): Promise<{ success: boolean; message: string }> =>
    api.delete(`/courses/${courseId}/modules/${moduleId}`).then(r => r.data),

  reorderModules: (courseId: number, moduleIds: number[]): Promise<{ success: boolean; message: string }> =>
    api.post(`/courses/${courseId}/modules/reorder`, { module_ids: moduleIds }).then(r => r.data),

  // ── Content bank upload (for module files) ──────────────────────────────
  uploadModuleFile: (file: File, titleRu: string, titleTj: string, contentType?: string): Promise<{ id: number }> => {
    const fd = new FormData()
    fd.append('file', file)
    const params: Record<string, string> = { title_ru: titleRu, title_tj: titleTj }
    if (contentType) params.content_type = contentType
    return api.post('/content-bank/upload', fd, { params }).then(r => r.data)
  },

  // ── Categories ────────────────────────────────────────────────────────────
  categories: (): Promise<Category[]> =>
    api.get('/courses/categories/list').then(r => r.data),

  createCategory: (data: { code: string; name_ru: string; name_tj: string; parent_id?: number | null; sort_order?: number }): Promise<Category> =>
    api.post('/courses/categories', data).then(r => r.data),

  // ── Versions ──────────────────────────────────────────────────────────────
  versions: (courseId: number): Promise<CourseVersionsResponse> =>
    api.get(`/courses/${courseId}/versions`).then(r => r.data),

  createVersion: (courseId: number, summary?: string): Promise<CourseVersion> =>
    api.post(`/courses/${courseId}/versions`, null, { params: { change_summary: summary } }).then(r => r.data),

  rollback: (courseId: number, version: number) =>
    api.post(`/courses/${courseId}/rollback/${version}`).then(r => r.data),

  // ── Learner-facing ────────────────────────────────────────────────────────
  /** Get course progress (read-only, does not create) */
  getCourseProgress: (courseId: number): Promise<CourseProgress | null> =>
    api.get(`/progress/courses/${courseId}`).then(r => r.data),

  /** Start a course (creates progress record if not exists) */
  startCourse: (courseId: number): Promise<CourseProgress> =>
    api.post(`/progress/courses/${courseId}/start`).then(r => r.data),

  /** List all course progress records for current user */
  myCourseProgress: (): Promise<CourseProgress[]> =>
    api.get('/progress/courses/my').then(r => r.data),

  myPaths: (): Promise<LearningPath[]> =>
    api.get('/enrollments/my').then(r => r.data),

  // ── Progress ──────────────────────────────────────────────────────────────
  completeModule: (
    moduleId: number,
    params?: {
      score?: number
      passed?: boolean
      completion_source?: string
    },
  ): Promise<unknown> =>
    api.post(`/progress/modules/${moduleId}/complete`, null, { params }).then(r => r.data),

  startModule: (moduleId: number): Promise<unknown> =>
    api.post(`/progress/modules/${moduleId}/start`).then(r => r.data),

  updateModuleProgress: (
    moduleId: number,
    data: {
      progress_percent?: number
      score?: number
      watch_time_seconds?: number
      time_spent_seconds?: number
      runtime_data?: Record<string, unknown>
      completed?: boolean
    },
  ): Promise<unknown> =>
    api.put(`/progress/modules/${moduleId}`, data).then(r => r.data),

  getModulesProgress: (courseId: number): Promise<Array<{ course_module_id: number; status: string; progress_percent: number }>> =>
    api.get(`/progress/courses/${courseId}/modules`).then(r => r.data),

  // ── Learner: Quiz ─────────────────────────────────────────────────────────
  getQuiz: (quizId: number) =>
    api.get(`/quizzes/${quizId}`).then(r => r.data),

  startQuiz: (quizId: number) =>
    api.post(`/quizzes/${quizId}/start`).then(r => r.data),

  submitQuizAnswer: (quizId: number, attemptId: number, data: { question_id: number; answer: string; time_spent_seconds?: number }) =>
    api.post(`/quizzes/${quizId}/attempts/${attemptId}/answer`, data).then(r => r.data),

  finishQuiz: (quizId: number, attemptId: number) =>
    api.post(`/quizzes/${quizId}/attempts/${attemptId}/finish`).then(r => r.data),

  getQuizAttempts: (quizId: number): Promise<QuizAttemptRead[]> =>
    api.get(`/quizzes/${quizId}/attempts`).then(r => r.data),

  // ── Learner: Survey ─────────────────────────────────────────────────────
  getSurvey: (surveyId: number) =>
    api.get(`/surveys/${surveyId}`).then(r => r.data),

  getSurveyQuestions: (surveyId: number) =>
    api.get(`/surveys/${surveyId}/questions`).then(r => r.data),

  submitSurvey: (surveyId: number, data: { answers: Record<string, unknown> }) =>
    api.post(`/surveys/${surveyId}/submit`, data).then(r => r.data),

  // ── Learner: Assignment ─────────────────────────────────────────────────
  getAssignment: (assignmentId: number) =>
    api.get(`/assignments/${assignmentId}`).then(r => r.data),

  submitAssignment: (assignmentId: number, data: Record<string, unknown>) =>
    api.post(`/assignments/${assignmentId}/submit`, data).then(r => r.data),

  getMySubmission: (assignmentId: number) =>
    api.get(`/assignments/${assignmentId}/my-submission`).then(r => r.data).catch(() => null),

  // ── Content URL ─────────────────────────────────────────────────────────
  getContentUrl: (contentId: number): Promise<{ url: string }> =>
    api.get(`/content-bank/${contentId}/url`).then(r => ({ ...r.data, url: resolveApiUrl(r.data.url) })),

  // ── SCORM Runtime ──────────────────────────────────────────────────────
  scormLaunch: (moduleId: number): Promise<ScormLaunchData> =>
    api.post(`/scorm/launch/${moduleId}`).then(r => ({ ...r.data, launchUrl: resolveApiUrl(r.data.launchUrl) })),

  scormCommit: (data: { sessionId: string; moduleId: number; cmiData: Record<string, unknown> }): Promise<{ success: boolean; errorCode: number; errorMessage?: string }> =>
    api.post('/scorm/runtime/commit', { session_id: data.sessionId, module_id: data.moduleId, cmi_data: data.cmiData }).then(r => r.data),

  scormFinish: (data: { sessionId: string; moduleId: number; exitReason?: string }): Promise<{ success: boolean; completed: boolean; passed?: boolean; score?: number; totalTime?: string }> =>
    api.post('/scorm/runtime/finish', { session_id: data.sessionId, module_id: data.moduleId, exit_reason: data.exitReason }).then(r => r.data),

  // ── Quiz / Survey / Assignment (inline creation for modules) ──────────────
  createQuizQuestion: (data: {
    question_ru: string; question_tj: string;
    question_type?: string; points?: number;
    options?: { text_ru: string; text_tj: string; is_correct: boolean }[];
    correct_answer?: string;
  }): Promise<{ id: number }> =>
    api.post('/quizzes/questions', data).then(r => r.data),

  createQuiz: (data: {
    course_module_id?: number;
    title_ru: string; title_tj: string;
    passing_score?: number; max_attempts?: number; time_limit_minutes?: number | null;
    instructions_ru?: string; question_ids?: number[];
  }): Promise<{ id: number }> =>
    api.post('/quizzes', data).then(r => r.data),

  createSurvey: (data: {
    course_id?: number
    title_ru: string; title_tj: string;
    description_ru?: string; description_tj?: string;
    is_anonymous?: boolean; allow_multiple_submissions?: boolean; show_results?: boolean;
    questions?: { question_ru: string; question_tj: string; question_type?: string; is_required?: boolean; options?: Record<string, unknown>[] }[];
  }): Promise<{ id: number }> =>
    api.post('/surveys', data).then(r => r.data),

  createAssignment: (data: {
    course_module_id?: number;
    title_ru: string; title_tj: string;
    assignment_type?: string; max_points?: number; passing_points?: number;
    instructions_ru?: string;
  }): Promise<{ id: number }> =>
    api.post('/assignments', data).then(r => r.data),
}
