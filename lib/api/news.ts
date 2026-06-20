import api from './client'
import { NewsPost, NewsComment, ReactionType, NewsCategory } from '../types/news'
import { PaginatedResponse } from '../types/user'

type NewsCommentApi = {
  id: number
  post_id: number
  user_name?: string | null
  content: string
  likes_count: number
  is_liked_by_me?: boolean
  parent_id: number | null
  replies?: NewsCommentApi[]
  created_at: string
}

function mapNewsComment(comment: NewsCommentApi): NewsComment {
  return {
    id: comment.id,
    post_id: comment.post_id,
    author_name: comment.user_name?.trim() || 'Пользователь',
    author_avatar: null,
    content: comment.content,
    likes_count: comment.likes_count,
    is_liked: Boolean(comment.is_liked_by_me),
    parent_id: comment.parent_id,
    replies: (comment.replies ?? []).map(mapNewsComment),
    created_at: comment.created_at,
  }
}

export const newsApi = {
  list: (params?: { page?: number; page_size?: number; category_id?: number; status?: string }): Promise<PaginatedResponse<NewsPost>> =>
    api.get('/news', {
      params: {
        page: params?.page,
        page_size: params?.page_size,
        category_id: params?.category_id,
        status_filter: params?.status,
      },
    }).then(r => r.data),

  get: (id: number): Promise<NewsPost> =>
    api.get(`/news/${id}`).then(r => r.data),

  create: (data: FormData | object) =>
    api.post('/news', data).then(r => r.data),

  update: (id: number, data: FormData | object) =>
    api.patch(`/news/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/news/${id}`).then(r => r.data),

  publish: (id: number) =>
    api.post(`/news/${id}/publish`).then(r => r.data),

  react: (id: number, reaction: ReactionType | null) =>
    api.post(`/news/${id}/react`, { reaction }).then(r => r.data),

  comments: (id: number): Promise<NewsComment[]> =>
    api.get(`/news/${id}/comments`).then(r => (r.data as NewsCommentApi[]).map(mapNewsComment)),

  addComment: (id: number, content: string, parent_id?: number) =>
    api.post(`/news/${id}/comments`, { content, parent_id }).then(r => r.data),

  categories: (): Promise<NewsCategory[]> =>
    api.get('/news/categories').then(r => r.data),
}
