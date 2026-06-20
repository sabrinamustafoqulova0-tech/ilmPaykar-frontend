import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { kbApi } from '../api/knowledge-base'
import { CategoryCreate, ArticleCreate, FAQCreate } from '../types/knowledge-base'

const STALE = 2 * 60 * 1000

export function useKBCategories(params?: Parameters<typeof kbApi.listCategories>[0]) {
  return useQuery({ queryKey: ['kb-categories', params], queryFn: () => kbApi.listCategories(params), staleTime: STALE })
}

export function useKBCategoryTree(params?: Parameters<typeof kbApi.getCategoryTree>[0]) {
  return useQuery({ queryKey: ['kb-category-tree', params], queryFn: () => kbApi.getCategoryTree(params), staleTime: STALE })
}

export function useKBArticles(params?: Parameters<typeof kbApi.listArticles>[0]) {
  return useQuery({ queryKey: ['kb-articles', params], queryFn: () => kbApi.listArticles(params), staleTime: STALE })
}

export function useKBAdminArticles(params?: Parameters<typeof kbApi.adminArticles>[0]) {
  return useQuery({ queryKey: ['kb-admin-articles', params], queryFn: () => kbApi.adminArticles(params), staleTime: STALE })
}

export function useKBArticle(id: number, params?: Parameters<typeof kbApi.getArticle>[1]) {
  return useQuery({ queryKey: ['kb-articles', id, params], queryFn: () => kbApi.getArticle(id, params), staleTime: STALE, enabled: !!id })
}

export function useKBArticleBySlug(slug: string, params?: Parameters<typeof kbApi.getArticleBySlug>[1]) {
  return useQuery({ queryKey: ['kb-articles', 'slug', slug, params], queryFn: () => kbApi.getArticleBySlug(slug, params), staleTime: STALE, enabled: !!slug })
}

export function useKBBookmarks(params?: Parameters<typeof kbApi.listBookmarks>[0]) {
  return useQuery({ queryKey: ['kb-bookmarks', params], queryFn: () => kbApi.listBookmarks(params), staleTime: STALE })
}

export function useKBFAQ(params?: Parameters<typeof kbApi.listFAQ>[0]) {
  return useQuery({ queryKey: ['kb-faq', params], queryFn: () => kbApi.listFAQ(params), staleTime: STALE })
}

export function useKBStats() {
  return useQuery({ queryKey: ['kb-stats'], queryFn: () => kbApi.getStats(), staleTime: STALE })
}

export function useCreateCategory() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: CategoryCreate) => kbApi.createCategory(data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb-categories'] }); qc.invalidateQueries({ queryKey: ['kb-category-tree'] }) } })
}

export function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => kbApi.deleteCategory(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb-categories'] }); qc.invalidateQueries({ queryKey: ['kb-category-tree'] }); qc.invalidateQueries({ queryKey: ['kb-stats'] }) } })
}

export function useCreateArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ArticleCreate) => kbApi.createArticle(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['kb-articles'] })
      qc.invalidateQueries({ queryKey: ['kb-admin-articles'] })
      qc.invalidateQueries({ queryKey: ['kb-stats'] })
    },
  })
}

export function usePublishArticle() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => kbApi.publishArticle(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb-articles'] }); qc.invalidateQueries({ queryKey: ['kb-admin-articles'] }); qc.invalidateQueries({ queryKey: ['kb-category-tree'] }); qc.invalidateQueries({ queryKey: ['kb-stats'] }) } })
}

export function useUpdateArticle() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<ArticleCreate> }) => kbApi.updateArticle(id, data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb-articles'] }); qc.invalidateQueries({ queryKey: ['kb-admin-articles'] }) } })
}

export function useArchiveArticle() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => kbApi.archiveArticle(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb-articles'] }); qc.invalidateQueries({ queryKey: ['kb-admin-articles'] }); qc.invalidateQueries({ queryKey: ['kb-category-tree'] }); qc.invalidateQueries({ queryKey: ['kb-stats'] }) } })
}

export function useDeleteArticle() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => kbApi.deleteArticle(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb-articles'] }); qc.invalidateQueries({ queryKey: ['kb-admin-articles'] }); qc.invalidateQueries({ queryKey: ['kb-category-tree'] }); qc.invalidateQueries({ queryKey: ['kb-stats'] }) } })
}

export function useCreateFAQ() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: FAQCreate) => kbApi.createFAQ(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-faq'] }) })
}

export function useDeleteFAQ() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: number) => kbApi.deleteFAQ(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb-faq'] }); qc.invalidateQueries({ queryKey: ['kb-stats'] }) } })
}

export function useKBSearch() {
  return useMutation({
    mutationFn: (data: { query: string; category_id?: number; language?: string }) =>
      kbApi.search(
        { query: data.query, category_id: data.category_id },
        { language: data.language },
      ),
  })
}

export function useToggleBookmark() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ articleId, action }: { articleId: number; action: 'add' | 'remove' }) => action === 'add' ? kbApi.addBookmark(articleId) : kbApi.removeBookmark(articleId), onSuccess: () => qc.invalidateQueries({ queryKey: ['kb-bookmarks'] }) })
}
