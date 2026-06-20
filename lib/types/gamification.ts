export interface GamificationLevel {
  id: number
  level_number: number
  name_ru: string
  name_tj: string | null
  min_points: number
  max_points: number
  icon: string | null
  color: string | null
  badge_image_url: string | null
}

export interface PointTransaction {
  id: number
  transaction_type: string
  points: number
  balance_after: number
  reference_type: string | null
  reference_id: number | null
  description_ru: string
  description_tj: string | null
  created_at: string
}

export interface Achievement {
  id: number
  name_ru: string
  name_tj: string | null
  description_ru: string
  description_tj: string | null
  icon_url: string | null
  badge_url: string | null
  points_reward: number
  earned_at: string | null
  is_earned: boolean
}

export interface GamificationProfile {
  user_id: number
  user_name: string
  // Points
  current_balance: number
  total_earned: number
  total_spent: number
  // Level
  current_level: number
  level_name: string
  level_icon: string | null
  level_color: string | null
  level_progress: number
  points_to_next_level: number
  next_level_min_points: number | null
  next_level_name: string | null
  // Achievements
  achievements_unlocked: number
  achievements_total: number
  // Stats
  courses_completed: number
  quizzes_passed: number
  current_streak: number
  // Rank
  global_rank: number | null
  store_rank: number | null
  // Convenience aliases used by components
  total_points: number
  available_points: number
  level: number
  level_name_ru: string | null
  level_name_tj: string | null
  next_level_points: number | null
  progress_to_next: number
  achievements_count: number
  streak_days: number
  rank: number | null
}

export interface LeaderboardEntry {
  rank: number
  user_id: number
  user_name: string
  avatar_url: string | null
  store_id: number | null
  store_name: string | null
  points: number
  level: number
  achievements_count: number
}

export interface LeaderboardResponse {
  period: string
  scope: string
  scope_id: number | null
  entries: LeaderboardEntry[]
  my_rank: number | null
  my_entry: LeaderboardEntry | null
  total_participants: number
  computed_at: string
}

export interface Reward {
  id: number
  name_ru: string
  name_tj: string | null
  description_ru: string | null
  description_tj: string | null
  cost_points: number
  image_url: string | null
  category?: string | null
  min_level: number
  max_per_user?: number | null
  quantity_available?: number | null
  is_active: boolean
  stock: number | null
  created_at?: string | null
}

export interface RewardCreatePayload {
  name_ru: string
  name_tj: string
  description_ru?: string | null
  description_tj?: string | null
  image_url?: string | null
  points_cost: number
  category?: string | null
  min_level?: number
  max_per_user?: number | null
  quantity_available?: number | null
  available_from?: string | null
  available_until?: string | null
}

export interface RewardUpdatePayload {
  name_ru?: string
  name_tj?: string
  description_ru?: string | null
  description_tj?: string | null
  image_url?: string | null
  points_cost?: number
  category?: string | null
  min_level?: number
  quantity_available?: number | null
  is_active?: boolean
}
