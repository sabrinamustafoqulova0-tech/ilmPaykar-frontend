export type ReviewStatus = 'pending' | 'approved' | 'rejected'
export type FeedbackType = 'bug' | 'feature' | 'improvement' | 'complaint' | 'praise' | 'other'
export type FeedbackStatus = 'new' | 'in_progress' | 'resolved' | 'closed'

export interface CourseReviewCreate {
  course_id: number
  overall_rating: number
  content_rating?: number
  difficulty_rating?: number
  usefulness_rating?: number
  title?: string
  review_text?: string
  pros?: string
  cons?: string
  is_anonymous?: boolean
}

export interface CourseReviewRead {
  id: number
  course_id: number
  course_title: string | null
  user_id: number
  user_name: string | null
  overall_rating: number
  content_rating: number | null
  difficulty_rating: number | null
  usefulness_rating: number | null
  title: string | null
  review_text: string | null
  pros: string | null
  cons: string | null
  is_anonymous: boolean
  status: ReviewStatus
  helpful_count: number
  response_text: string | null
  response_at: string | null
  created_at: string
}

export interface CourseReviewSummary {
  course_id: number
  total_reviews: number
  avg_overall: number
  avg_content: number | null
  avg_difficulty: number | null
  avg_usefulness: number | null
  rating_distribution: Record<string, number>
  recent_reviews: CourseReviewRead[]
}

export interface PlatformFeedbackCreate {
  feedback_type?: FeedbackType
  category?: string
  subject: string
  description: string
  screenshot_url?: string
  page_url?: string
}

export interface PlatformFeedbackRead {
  id: number
  user_id: number
  user_name: string | null
  feedback_type: FeedbackType
  category: string | null
  subject: string
  description: string
  screenshot_url: string | null
  status: FeedbackStatus
  priority: number
  assigned_to: number | null
  assignee_name: string | null
  resolution_note: string | null
  resolved_at: string | null
  created_at: string
}

export interface FeedbackStats {
  total_feedback: number
  by_type: Record<string, number>
  by_status: Record<string, number>
  avg_resolution_hours: number | null
  pending_count: number
  resolved_today: number
}

export interface NPSSurveyRead {
  id: number
  name: string
  description: string | null
  question: string
  is_active: boolean
  start_date: string | null
  end_date: string | null
  total_responses: number
  nps_score: number | null
  created_at: string
}

export interface NPSAnalytics {
  survey_id: number
  survey_name: string
  total_responses: number
  nps_score: number
  promoters: number
  passives: number
  detractors: number
  score_distribution: Record<string, number>
}
