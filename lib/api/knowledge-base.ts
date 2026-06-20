import api from './client'
import { CategoryCreate, CategoryRead, CategoryTree, ArticleCreate, ArticleRead, ArticleDetail, BookmarkRead, FAQCreate, FAQRead, SearchResult, KBStats } from '../types/knowledge-base'

export const kbApi = {
  // Categories
  listCategories: (params?: { parent_id?: number; language?: string }) =>
    api.get<CategoryRead[]>('/kb/categories', { params }).then(r => r.data),

  getCategoryTree: (params?: { language?: string }) =>
    api.get<CategoryTree[]>('/kb/categories/tree', { params }).then(r => r.data),

  createCategory: (data: CategoryCreate) =>
    api.post<CategoryRead>('/kb/categories', data).then(r => r.data),

  deleteCategory: (id: number) =>
    api.delete(`/kb/categories/${id}`).then(r => r.data),

  // Articles
  listArticles: (params?: { category_id?: number; article_type?: string; search?: string; featured_only?: boolean; skip?: number; limit?: number; language?: string }) =>
    api.get('/kb/articles', { params }).then(r => {
      const data = r.data
      return Array.isArray(data) ? data as ArticleRead[] : (data as { items?: ArticleRead[] }).items ?? []
    }),

  adminArticles: (params?: { category_id?: number; status?: string; skip?: number; limit?: number }) =>
    api.get<ArticleRead[]>('/kb/articles/admin', { params }).then(r => r.data),

  getArticle: (id: number, params?: { language?: string }) =>
    api.get<ArticleDetail>(`/kb/articles/${id}`, { params }).then(r => r.data),

  getArticleBySlug: (slug: string, params?: { language?: string }) =>
    api.get<ArticleDetail>(`/kb/articles/slug/${slug}`, { params }).then(r => r.data),

  createArticle: (data: ArticleCreate) =>
    api.post<ArticleRead>('/kb/articles', data).then(r => r.data),

  updateArticle: (id: number, data: Partial<ArticleCreate>) =>
    api.patch<ArticleRead>(`/kb/articles/${id}`, data).then(r => r.data),

  publishArticle: (id: number) =>
    api.post(`/kb/articles/${id}/publish`).then(r => r.data),

  archiveArticle: (id: number) =>
    api.post(`/kb/articles/${id}/archive`).then(r => r.data),

  deleteArticle: (id: number) =>
    api.delete(`/kb/articles/${id}`).then(r => r.data),

  // Bookmarks
  listBookmarks: (params?: { skip?: number; limit?: number; language?: string }) =>
    api.get<BookmarkRead[]>('/kb/bookmarks', { params }).then(r => r.data),

  addBookmark: (articleId: number, note?: string) =>
    api.post<BookmarkRead>(`/kb/articles/${articleId}/bookmark`, note ? { note } : undefined).then(r => r.data),

  removeBookmark: (articleId: number) =>
    api.delete(`/kb/articles/${articleId}/bookmark`).then(r => r.data),

  submitFeedback: (articleId: number, isHelpful: boolean, comment?: string) =>
    api.post(`/kb/articles/${articleId}/feedback`, { is_helpful: isHelpful, comment }).then(r => r.data),

  // FAQ
  listFAQ: (params?: { category_id?: number; featured_only?: boolean; search?: string; skip?: number; limit?: number; language?: string }) =>
    api.get<FAQRead[]>('/kb/faq', { params }).then(r => r.data),

  createFAQ: (data: FAQCreate) =>
    api.post<FAQRead>('/kb/faq', data).then(r => r.data),

  deleteFAQ: (id: number) =>
    api.delete(`/kb/faq/${id}`).then(r => r.data),

  // Search
  search: (data: { query: string; category_id?: number }, params?: { language?: string }) =>
    api.post<SearchResult>('/kb/search', data, { params }).then(r => r.data),

  // Stats
  getStats: () =>
    api.get<KBStats>('/kb/stats').then(r => r.data),
}
