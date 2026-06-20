export type ReactionType = 'like' | 'love' | 'celebrate' | 'insightful' | 'curious'

export interface NewsCategory {
  id: number
  name_ru: string
  name_tj: string | null
  slug: string
}

export interface NewsPost {
  id: number
  title_ru: string
  title_tj: string | null
  content_ru: string
  content_tj: string | null
  cover_image_url: string | null
  status: 'draft' | 'published' | 'archived'
  is_pinned: boolean
  category: NewsCategory | null
  category_id?: number | null
  category_name?: string | null
  author_name: string
  author_avatar: string | null
  views_count: number
  comments_count: number
  reactions_count: number
  my_reaction: ReactionType | null
  reactions?: Record<ReactionType, number>
  reactions_summary?: { reaction_type: ReactionType; count: number }[]
  published_at: string | null
  created_at: string
}

export interface NewsComment {
  id: number
  post_id: number
  author_name: string
  author_avatar: string | null
  content: string
  likes_count: number
  is_liked: boolean
  parent_id: number | null
  replies: NewsComment[]
  created_at: string
}
