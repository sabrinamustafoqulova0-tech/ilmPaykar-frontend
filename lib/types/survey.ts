import { QuestionType } from './quiz'

export interface SurveyQuestionCreate {
  question_ru: string
  question_tj: string
  question_type?: QuestionType
  is_required?: boolean
  options?: Array<Record<string, any>> | null
}

export interface SurveyCreate {
  course_id?: number | null
  title_ru: string
  title_tj: string
  description_ru?: string | null
  description_tj?: string | null
  is_anonymous?: boolean
  allow_multiple_submissions?: boolean
  show_results?: boolean
  target_role_id?: number | null
  target_store_ids?: string | null
  start_date?: string | null
  end_date?: string | null
  questions?: SurveyQuestionCreate[] | null
}

export interface SurveyUpdate {
  title_ru?: string | null
  title_tj?: string | null
  description_ru?: string | null
  description_tj?: string | null
  is_anonymous?: boolean | null
  allow_multiple_submissions?: boolean | null
  show_results?: boolean | null
  target_role_id?: number | null
  target_store_ids?: string | null
  start_date?: string | null
  end_date?: string | null
  is_active?: boolean | null
}

export interface SurveyQuestionRead {
  id: number
  question_ru: string
  question_tj: string
  question_type: QuestionType
  is_required: boolean
  sort_order: number
  options: Array<Record<string, any>>
}

export interface SurveyRead {
  id: number
  course_id: number | null
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  is_anonymous: boolean
  allow_multiple_submissions: boolean
  show_results: boolean
  target_role_id: number | null
  target_store_ids: string | null
  start_date: string | null
  end_date: string | null
  is_active: boolean
  is_published: boolean
  questions_count: number
  responses_count: number
  created_at: string
  published_at: string | null
}

export interface SurveySubmit {
  answers: Record<string, any>
}

export interface SurveyResultSummary {
  survey_id: number
  total_responses: number
  questions: Array<Record<string, any>>
}
