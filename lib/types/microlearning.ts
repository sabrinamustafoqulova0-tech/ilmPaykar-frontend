export type MicroLessonStatus = 'draft' | 'published' | 'archived'

export interface FlashcardDeckCreate {
  title_ru: string
  title_tj: string
  description_ru?: string
  category?: string
  tags?: string[]
  estimated_minutes?: number
  difficulty?: number
  is_public?: boolean
}

export interface FlashcardDeckRead {
  id: number
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  cover_image_url: string | null
  category: string | null
  tags: string[] | null
  estimated_minutes: number
  difficulty: number
  cards_count: number
  is_active: boolean
  is_public: boolean
  created_at: string
}

export interface FlashcardDeckDetail extends FlashcardDeckRead {
  cards: FlashcardWithProgress[]
}

export interface FlashcardCreate {
  front_ru: string
  front_tj: string
  back_ru: string
  back_tj: string
  front_image_url?: string
  back_image_url?: string
  hint_ru?: string
  hint_tj?: string
  sort_order?: number
}

export interface FlashcardRead {
  id: number
  deck_id: number
  front_ru: string
  front_tj: string
  back_ru: string
  back_tj: string
  front_image_url: string | null
  back_image_url: string | null
  hint_ru: string | null
  hint_tj: string | null
  sort_order: number
  is_active: boolean
}

export interface FlashcardWithProgress extends FlashcardRead {
  easiness_factor: number
  interval_days: number
  times_seen: number
  times_correct: number
  is_learned: boolean
  next_review_at: string | null
}

export interface FlashcardStats {
  total_decks: number
  total_cards: number
  cards_learned: number
  cards_in_progress: number
  cards_new: number
  current_streak: number
  total_study_sessions: number
}

export interface DailyChallengeCreate {
  challenge_date: string
  title_ru: string
  title_tj: string
  description_ru?: string
  questions: DailyChallengeQuestion[]
  time_limit_seconds?: number
  points_reward?: number
  bonus_points_perfect?: number
}

export interface DailyChallengeQuestion {
  question_ru: string
  question_tj: string
  options_ru: string[]
  options_tj: string[]
  correct_index: number
  explanation_ru?: string
}

export interface DailyChallengeRead {
  id: number
  challenge_date: string
  title_ru: string
  title_tj: string
  description_ru: string | null
  time_limit_seconds: number
  points_reward: number
  questions_count: number
  is_completed: boolean
  user_score: number | null
}

export interface DailyChallengeDetail {
  id: number
  challenge_date: string
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj?: string | null
  time_limit_seconds: number
  points_reward: number
  bonus_points_perfect: number
  questions_count: number
  is_completed: boolean
  user_score: number | null
  questions: Array<Record<string, any>>
}

export interface DailyChallengeResult {
  score: number
  total_questions: number
  score_percent: number
  points_earned: number
  is_perfect: boolean
  correct_answers: number[]
  streak_updated: boolean
  new_streak: number
}

export interface UserStreakRead {
  current_streak: number
  longest_streak: number
  last_activity_date: string | null
  total_challenges_completed: number
  total_points_earned: number
}

export interface LeaderboardEntry {
  rank: number
  user_id: number
  user_name: string
  store_name: string | null
  score: number
  challenges_completed: number
  current_streak: number
}

export interface TipOfTheDayCreate {
  title_ru: string
  title_tj: string
  content_ru: string
  content_tj: string
  icon?: string
  category?: string
  tags?: string[]
  scheduled_date?: string
}

export interface TipOfTheDayRead {
  id: number
  title_ru: string
  title_tj: string
  content_ru: string
  content_tj: string
  icon: string | null
  image_url: string | null
  category: string | null
  tags: string[] | null
  views_count: number
  saves_count: number
  is_saved: boolean
  created_at: string
}

export interface MicroLessonCreate {
  title_ru: string
  title_tj: string
  description_ru?: string
  content_type: string
  content_ru?: string
  video_url?: string
  thumbnail_url?: string
  duration_seconds?: number
  category?: string
  tags?: string[]
  has_quiz?: boolean
  is_public?: boolean
  publish_now?: boolean
}

export interface MicroLessonListItem {
  id: number
  title_ru: string
  title_tj: string
  description_ru: string | null
  thumbnail_url: string | null
  content_type: string
  duration_seconds: number
  has_quiz: boolean
  status: MicroLessonStatus
  views_count: number
  completions_count: number
  is_completed: boolean
  created_at: string
}

export interface MicroLessonDetail {
  id: number
  title_ru: string
  title_tj: string
  description_ru: string | null
  content_type: string
  content_ru: string | null
  video_url: string | null
  image_url: string | null
  thumbnail_url: string | null
  duration_seconds: number
  category: string | null
  tags: string[] | null
  has_quiz: boolean
  quiz_questions: Array<Record<string, any>> | null
  status: MicroLessonStatus
  views_count: number
  completions_count: number
  is_completed: boolean
  watch_percent: number
  quiz_score: number | null
  created_at: string
}

export interface MicroLessonCompleteResult {
  is_completed: boolean
  quiz_score: number | null
  quiz_passed: boolean
  points_earned: number
}
