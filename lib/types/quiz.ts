export type QuestionType = 'single_choice' | 'multiple_choice' | 'true_false' | 'short_answer' | 'essay' | 'matching'
export type QuizType = 'graded' | 'practice' | 'survey'

export interface QuestionCategoryRead {
  id: number
  name_ru: string
  name_tj: string
  parent_id: number | null
  description_ru: string | null
  description_tj: string | null
  created_at: string
}

export interface QuestionCategoryCreate {
  name_ru: string
  name_tj: string
  parent_id?: number | null
  description_ru?: string | null
  description_tj?: string | null
}

export interface QuestionOptionCreate {
  text_ru: string
  text_tj: string
  is_correct: boolean
  image_url?: string | null
}

export interface QuestionCreate {
  category_id?: number | null
  question_ru: string
  question_tj: string
  explanation_ru?: string | null
  explanation_tj?: string | null
  question_type: QuestionType
  points?: number
  difficulty?: number
  time_limit_seconds?: number | null
  image_url?: string | null
  audio_url?: string | null
  video_url?: string | null
  options?: QuestionOptionCreate[] | null
  correct_answer?: string | null
  tags?: string | null
}

export interface QuestionUpdate extends Partial<QuestionCreate> {
  is_active?: boolean | null
}

export interface QuestionRead {
  id: number
  category_id: number | null
  question_ru: string
  question_tj: string
  explanation_ru: string | null
  explanation_tj: string | null
  question_type: QuestionType
  points: number
  difficulty: number
  time_limit_seconds: number | null
  image_url: string | null
  audio_url: string | null
  video_url: string | null
  options: Array<Record<string, any>>
  correct_answer: string | null
  tags: string | null
  is_active: boolean
  usage_count: number
  created_at: string
  updated_at: string
}

export interface QuizCreate {
  course_module_id?: number | null
  title_ru: string
  title_tj: string
  description_ru?: string | null
  description_tj?: string | null
  instructions_ru?: string | null
  instructions_tj?: string | null
  quiz_type: QuizType
  time_limit_minutes?: number | null
  time_per_question?: number | null
  max_attempts?: number
  attempts_delay_hours?: number
  passing_score?: number
  show_score?: boolean
  show_correct_answers?: boolean
  show_explanations?: boolean
  questions_count?: number | null
  randomize_questions?: boolean
  randomize_answers?: boolean
  allow_back_navigation?: boolean
  allow_skip?: boolean
  require_camera?: boolean
  require_fullscreen?: boolean
  block_copy_paste?: boolean
  question_ids?: number[] | null
}

export interface QuizUpdate extends Partial<QuizCreate> {
  is_active?: boolean | null
}

export interface QuizRead {
  id: number
  course_module_id: number | null
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  instructions_ru: string | null
  instructions_tj: string | null
  quiz_type: QuizType
  time_limit_minutes: number | null
  time_per_question: number | null
  max_attempts: number
  attempts_delay_hours: number
  passing_score: number
  show_score: boolean
  show_correct_answers: boolean
  show_explanations: boolean
  questions_count: number | null
  randomize_questions: boolean
  randomize_answers: boolean
  allow_back_navigation: boolean
  allow_skip: boolean
  require_camera: boolean
  require_fullscreen: boolean
  block_copy_paste: boolean
  is_active: boolean
  is_published: boolean
  total_questions: number
  total_points: number
  created_at: string
  updated_at: string
  published_at: string | null
}

export interface QuizQuestionAdd {
  question_id: number
  points_override?: number | null
  is_required?: boolean
}

export interface QuizStartResponse {
  attempt_id: number
  quiz_id: number
  attempt_number: number
  total_questions: number
  total_points: number
  time_limit_minutes: number | null
  started_at: string
  questions: Array<Record<string, any>>
}

export interface AnswerSubmit {
  question_id: number
  answer: string
  time_spent_seconds?: number
}

export interface QuizResult {
  attempt_id: number
  quiz_id: number
  total_questions: number
  answered_questions: number
  correct_answers: number
  total_points: number
  earned_points: number
  score_percent: number
  passed: boolean
  time_spent_seconds: number
  started_at: string
  finished_at: string
  show_correct_answers: boolean
  answers: Array<Record<string, any>> | null
}

export interface QuizAttemptRead {
  id: number
  quiz_id: number
  attempt_number: number
  status: string
  total_questions: number
  answered_questions: number
  correct_answers: number
  total_points: number
  earned_points: number
  score_percent: number
  passed: boolean | null
  time_spent_seconds: number
  started_at: string
  finished_at: string | null
}
