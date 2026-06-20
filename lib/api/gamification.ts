import api from './client'
import { GamificationLevel, GamificationProfile, PointTransaction, Achievement, LeaderboardResponse, Reward, RewardCreatePayload, RewardUpdatePayload } from '../types/gamification'

function normalizeReward(item: Record<string, unknown>): Reward {
  return {
    id: item.id as number,
    name_ru: (item.name_ru ?? '') as string,
    name_tj: (item.name_tj ?? null) as string | null,
    description_ru: (item.description_ru ?? null) as string | null,
    description_tj: (item.description_tj ?? null) as string | null,
    cost_points: (item.points_cost ?? item.cost_points ?? 0) as number,
    image_url: (item.image_url ?? null) as string | null,
    category: (item.category ?? null) as string | null,
    min_level: (item.min_level ?? 1) as number,
    max_per_user: (item.max_per_user ?? null) as number | null,
    quantity_available: (item.quantity_available ?? null) as number | null,
    is_active: (item.is_active ?? true) as boolean,
    stock: (item.quantity_remaining ?? item.quantity_available ?? item.stock ?? null) as number | null,
    created_at: (item.created_at ?? null) as string | null,
  }
}

export const gamificationApi = {
  levels: (): Promise<GamificationLevel[]> =>
    api.get('/gamification/levels').then(r => r.data),

  myPoints: (): Promise<GamificationProfile> =>
    api.get('/gamification/points/me').then(r => r.data),

  transactions: (params?: { limit?: number; offset?: number; type?: string }): Promise<PointTransaction[]> =>
    api.get('/gamification/points/transactions', { params }).then(r => r.data),

  achievements: (): Promise<Achievement[]> =>
    api.get('/gamification/achievements').then(r => r.data),

  myAchievements: (): Promise<Achievement[]> =>
    api.get('/gamification/achievements/me').then(r => {
      const data = r.data as Array<Record<string, unknown>>
      return data.map((item: Record<string, unknown>) => {
        const ach = (item.achievement ?? item) as Record<string, unknown>
        return {
          id: (item.achievement_id ?? item.id ?? ach.id) as number,
          name_ru: (ach.name_ru ?? '') as string,
          name_tj: (ach.name_tj ?? null) as string | null,
          description_ru: (ach.description_ru ?? '') as string,
          description_tj: (ach.description_tj ?? null) as string | null,
          icon_url: (ach.icon ?? null) as string | null,
          badge_url: (ach.badge_image_url ?? null) as string | null,
          points_reward: (ach.points_reward ?? 0) as number,
          earned_at: (item.completed_at ?? null) as string | null,
          is_earned: (item.is_completed ?? false) as boolean,
        }
      })
    }),

  rewards: (): Promise<Reward[]> =>
    api.get('/gamification/rewards').then(r => {
      const data = r.data as Array<Record<string, unknown>>
      return data.map(normalizeReward)
    }),

  createReward: (data: RewardCreatePayload): Promise<Reward> =>
    api.post('/gamification/rewards', data).then(r => normalizeReward(r.data as Record<string, unknown>)),

  updateReward: (id: number, data: RewardUpdatePayload): Promise<Reward> =>
    api.patch(`/gamification/rewards/${id}`, data).then(r => normalizeReward(r.data as Record<string, unknown>)),

  deleteReward: (id: number) =>
    api.delete(`/gamification/rewards/${id}`).then(r => r.data),

  redeemReward: (id: number) =>
    api.post(`/gamification/rewards/${id}/redeem`).then(r => r.data),

  leaderboard: (params?: { scope?: 'global' | 'store'; period?: 'daily' | 'weekly' | 'monthly' | 'all_time'; limit?: number }): Promise<LeaderboardResponse> =>
    api.get('/gamification/leaderboard', { params }).then(r => r.data),

  myProfile: (): Promise<GamificationProfile> =>
    api.get('/gamification/profile/me').then(r => {
      const d = r.data
      return {
        ...d,
        // Map backend fields to frontend aliases
        total_points: d.total_earned ?? d.total_points ?? 0,
        available_points: d.current_balance ?? d.available_points ?? 0,
        level: d.current_level ?? d.level ?? 1,
        level_name_ru: d.level_name ?? d.level_name_ru ?? null,
        level_name_tj: d.level_name_tj ?? null,
        next_level_points: d.next_level_min_points ?? d.next_level_points ?? null,
        progress_to_next: d.level_progress ?? d.progress_to_next ?? 0,
        achievements_count: d.achievements_unlocked ?? d.achievements_count ?? 0,
        streak_days: d.current_streak ?? d.streak_days ?? 0,
        rank: d.global_rank ?? d.rank ?? null,
      }
    }),

  getUserPointsAdmin: (userId: number) =>
    api.get(`/gamification/admin/points/${userId}`).then(r => r.data),

  awardPoints: (userId: number, points: number, descriptionRu: string, descriptionTj?: string) =>
    api.post('/gamification/points/award', {
      user_id: userId,
      points,
      description_ru: descriptionRu,
      description_tj: descriptionTj ?? null,
    }).then(r => r.data),

  adjustPoints: (userId: number, points: number, reason: string) =>
    api.post('/gamification/points/adjust', {
      user_id: userId,
      points,
      reason,
    }).then(r => r.data),
}
