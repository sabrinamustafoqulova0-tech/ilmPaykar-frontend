export type ArticleType = 'article' | 'guide' | 'tutorial' | 'policy' | 'procedure'
export type ArticleStatus = 'draft' | 'published' | 'archived'

export interface CategoryCreate {
  parent_id?: number
  name_ru: string
  name_tj?: string
  slug: string
  description_ru?: string
  icon?: string
  color?: string
  sort_order?: number
}

export interface CategoryRead {
  id: number
  parent_id: number | null
  name: string
  slug: string
  description: string | null
  icon: string | null
  color: string | null
  sort_order: number
  is_active: boolean
  article_count: number
  created_at: string
}

export interface CategoryTree extends CategoryRead {
  children: CategoryTree[]
}

export interface ArticleCreate {
  category_id?: number | null
  title_ru: string
  title_tj?: string
  slug?: string
  content_ru: string
  content_tj?: string
  excerpt_ru?: string
  article_type?: ArticleType
  tags?: string[]
  cover_image_url?: string
  is_public?: boolean
}

export interface ArticleRead {
  id: number
  category_id: number | null
  category_name: string | null
  title: string
  slug: string
  excerpt: string | null
  article_type: ArticleType
  status: ArticleStatus
  cover_image_url: string | null
  tags: string[] | null
  is_featured: boolean
  is_pinned: boolean
  view_count: number
  helpful_count: number
  not_helpful_count: number
  version: number
  author_name: string | null
  created_at: string
  published_at: string | null
}

export interface ArticleDetail extends ArticleRead {
  content: string
  related_articles: ArticleRead[] | null
  attachments: AttachmentRead[] | null
  user_feedback: boolean | null
  is_bookmarked: boolean
}

export interface AttachmentRead {
  id: number
  file_name: string
  file_url: string
  file_type: string
  file_size: number
  title: string | null
  created_at: string
}

export interface BookmarkRead {
  id: number
  article_id: number
  article_title: string | null
  article_slug: string | null
  note: string | null
  created_at: string
}

export interface FAQCreate {
  category_id?: number
  question_ru: string
  question_tj?: string
  answer_ru: string
  answer_tj?: string
  sort_order?: number
  is_featured?: boolean
}

export interface FAQRead {
  id: number
  category_id: number | null
  category_name: string | null
  question: string
  answer: string
  sort_order: number
  is_featured: boolean
  view_count: number
  helpful_count: number
  created_at: string
}

export interface SearchResult {
  articles: ArticleRead[]
  faqs: FAQRead[]
  total_count: number
  query: string
}

export interface KBStats {
  total_categories: number
  total_articles: number
  published_articles: number
  total_faqs: number
  total_views: number
  total_searches: number
  top_articles: ArticleRead[]
  recent_searches: string[]
  feedback_summary: Record<string, number>
}
