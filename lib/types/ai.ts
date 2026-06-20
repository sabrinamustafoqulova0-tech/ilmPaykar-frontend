export interface ChatRequest {
  message: string
  conversation_id?: number
  context_type?: string
  context_id?: number
  language?: string
}

export interface ChatResponse {
  conversation_id: number
  message: string
  tokens_used: number
  suggested_actions: string[] | null
}

export interface ConversationRead {
  id: number
  title: string | null
  context_type: string | null
  context_id: number | null
  language: string
  message_count: number
  created_at: string
  last_message_at: string | null
}

export interface MessageRead {
  id: number
  role: string
  content: string
  rating: number | null
  helpful: boolean | null
  created_at: string
}

export interface ConversationDetail extends ConversationRead {
  messages: MessageRead[]
}

export interface AIQuotaStatus {
  daily_messages_used: number
  daily_messages_limit: number
  daily_tokens_used: number
  daily_tokens_limit: number
  can_use: boolean
  resets_at: string
}

export interface PersonalizedRecommendations {
  courses: RecommendationRead[]
  learning_paths: RecommendationRead[]
  topics_to_review: RecommendationRead[]
  generated_at: string
}

export interface RecommendationRead {
  id: number
  recommendation_type: string
  target_id: number | null
  title: string
  reason: string
  score: number
  priority: number
  created_at: string
}

export interface AIAnalyticsSummary {
  total_conversations: number
  total_messages: number
  total_content_generated: number
  total_tokens_used: number
  avg_satisfaction: number | null
  popular_topics: Array<{ topic: string; question_count: number; unique_users: number }>
  usage_by_day: Array<{ date: string; conversations_started: number; messages_sent: number; total_tokens: number }>
}
