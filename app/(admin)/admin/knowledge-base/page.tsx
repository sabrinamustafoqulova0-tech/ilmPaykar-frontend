'use client'

import { useState, useEffect, useDeferredValue, useRef } from 'react'
import { useKBAdminArticles, useKBFAQ, useCreateArticle, useCreateFAQ, usePublishArticle, useUpdateArticle, useDeleteArticle, useDeleteFAQ } from '@/lib/hooks/useKnowledgeBase'
import { useContentBank, useUploadContent } from '@/lib/hooks/useContentBank'
import { ArticleCreate, ArticleRead, FAQCreate } from '@/lib/types/knowledge-base'
import { ContentBankListItem } from '@/lib/types/content-bank'
import { contentBankApi } from '@/lib/api/content-bank'
import { resolveApiUrl } from '@/lib/api/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { BookOpen, Plus, FileText, HelpCircle, Eye, Trash2, Send, Pencil, Search, Image as ImageIcon, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

/* ───── animated counter ───── */
function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!target) { setV(0); return }
    let start = 0
    const step = Math.ceil(target / (ms / 16))
    const id = setInterval(() => { start += step; if (start >= target) { setV(target); clearInterval(id) } else setV(start) }, 16)
    return () => clearInterval(id)
  }, [target, ms])
  return v
}

/* ───── stagger wrapper ───── */
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t) }, [delay])
  return <div className={cn('transition-all duration-500', show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4', className)}>{children}</div>
}

/* ───── filter pill ───── */
function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn(
      'px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-300',
      active ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 scale-105' : 'bg-white text-gray-500 hover:bg-blue-50 border border-gray-200'
    )}>{children}</button>
  )
}

function CoverPickerDialog({ open, onClose, onSelect }: {
  open: boolean
  onClose: () => void
  onSelect: (item: ContentBankListItem) => Promise<void> | void
}) {
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)

  const { data, isLoading } = useContentBank(
    {
      page: 1,
      page_size: 24,
      search: deferredSearch || undefined,
      content_type: 'image',
      status: 'ready',
    },
    { enabled: open }
  )

  return (
    <Dialog open={open} onOpenChange={value => !value && onClose()}>
      <DialogContent className="max-w-3xl rounded-2xl p-0 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 p-6 text-white">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2 text-lg">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                <ImageIcon className="h-5 w-5" />
              </div>
              Контент-банк
            </DialogTitle>
          </DialogHeader>
          <p className="mt-2 text-sm text-white/75">Выберите изображение для обложки статьи.</p>
        </div>

        <div className="p-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Поиск по контент-банку"
              className="pl-10 rounded-xl"
            />
          </div>

          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-40 rounded-2xl" />
              ))}
            </div>
          ) : data?.items?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 max-h-[420px] overflow-y-auto pr-1">
              {data.items.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void onSelect(item)}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white text-left transition-all hover:border-emerald-300 hover:shadow-md dark:border-gray-700 dark:bg-gray-900"
                >
                  <div className="h-32 bg-gray-100 dark:bg-gray-800">
                    {item.thumbnail_url ? (
                      <img src={resolveApiUrl(item.thumbnail_url)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-300 dark:text-gray-600">
                        <ImageIcon className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{item.title_ru}</p>
                    <p className="mt-1 text-xs text-gray-400">ID {item.id}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-5 py-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900/50">
              В контент-банке пока нет готовых изображений.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; borderColor: string; label: string }> = {
  draft: { color: 'text-gray-600', bg: 'bg-gray-50', borderColor: 'border-l-gray-300', label: 'Черновик' },
  published: { color: 'text-emerald-600', bg: 'bg-emerald-50', borderColor: 'border-l-emerald-400', label: 'Опубликовано' },
  archived: { color: 'text-amber-600', bg: 'bg-amber-50', borderColor: 'border-l-amber-400', label: 'В архиве' }
}

type ArticleFilterType = 'all' | 'published' | 'draft' | 'archived'

export default function AdminKnowledgeBasePage() {
  const [search, setSearch] = useState('')
  const [articleFilter, setArticleFilter] = useState<ArticleFilterType>('all')
  const [showArticle, setShowArticle] = useState(false)
  const [showCoverPicker, setShowCoverPicker] = useState(false)
  const [showFAQDialog, setShowFAQDialog] = useState(false)
  const [showFAQ, setShowFAQ] = useState(false)
  const [editArticle, setEditArticle] = useState<ArticleRead | null>(null)
  const [articleForm, setArticleForm] = useState<Partial<ArticleCreate>>({ article_type: 'article' })
  const [faqForm, setFaqForm] = useState<Partial<FAQCreate>>({})
  const coverInputRef = useRef<HTMLInputElement>(null)

  const { data: articles, isLoading } = useKBAdminArticles({ limit: 100 })
  const { data: faqs } = useKBFAQ({ limit: 100 })
  const createArticleMut = useCreateArticle()
  const uploadCoverMut = useUploadContent()
  const createFAQMut = useCreateFAQ()
  const publishMut = usePublishArticle()
  const updateArticleMut = useUpdateArticle()
  const deleteArticleMut = useDeleteArticle()
  const deleteFAQMut = useDeleteFAQ()

  // Animated counters
  const cTotal = useCountUp(articles?.length ?? 0)
  const cPublished = useCountUp(articles?.filter(a => a.status === 'published').length ?? 0)
  const cDraft = useCountUp(articles?.filter(a => a.status === 'draft').length ?? 0)

  // Filter articles
  const filteredArticles = articles?.filter(a => {
    if (articleFilter === 'all') return true
    return a.status === articleFilter
  }).filter(a => {
    if (!search) return true
    const searchLower = search.toLowerCase()
    return a.title.toLowerCase().includes(searchLower)
  })

  const publishedCount = articles?.filter(a => a.status === 'published').length ?? 0
  const draftCount = articles?.filter(a => a.status === 'draft').length ?? 0
  const archivedCount = articles?.filter(a => a.status === 'archived').length ?? 0

  const openEditArticle = (a: ArticleRead) => {
    setEditArticle(a)
    setArticleForm({
      title_ru: a.title,
      title_tj: '',
      content_ru: '',
      content_tj: '',
      cover_image_url: a.cover_image_url ?? '',
      article_type: a.article_type,
    })
    setShowArticle(true)
  }

  const handleDeleteArticle = async (id: number) => {
    try { await deleteArticleMut.mutateAsync(id); toast.success('Статья удалена') } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleDeleteFAQ = async (id: number) => {
    try { await deleteFAQMut.mutateAsync(id); toast.success('FAQ удалён') } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleCoverSelect = async (item: ContentBankListItem) => {
    try {
      const { url } = await contentBankApi.getUrl(item.id)
      setArticleForm(form => ({ ...form, cover_image_url: resolveApiUrl(url) }))
      setShowCoverPicker(false)
      toast.success('Обложка выбрана')
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Не удалось выбрать изображение')
    }
  }

  const handleCoverUpload = async (file: File | null) => {
    if (!file) return

    try {
      const uploaded = await uploadCoverMut.mutateAsync({
        file,
        params: {
          title_ru: articleForm.title_ru?.trim() || file.name.replace(/\.[^.]+$/, ''),
          title_tj: articleForm.title_tj?.trim() || undefined,
          content_type: 'image',
        },
      })
      const { url } = await contentBankApi.getUrl(uploaded.id)
      setArticleForm(form => ({ ...form, cover_image_url: resolveApiUrl(url) }))
      toast.success('Обложка загружена')
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Не удалось загрузить изображение')
    } finally {
      if (coverInputRef.current) coverInputRef.current.value = ''
    }
  }

  const handleCreateArticle = async () => {
    if (editArticle) {
      const data: Record<string, any> = {}
      if (articleForm.title_ru && articleForm.title_ru !== editArticle.title) data.title_ru = articleForm.title_ru
      if (articleForm.title_tj?.trim()) data.title_tj = articleForm.title_tj.trim()
      if (articleForm.content_ru?.trim()) data.content_ru = articleForm.content_ru.trim()
      if (articleForm.content_tj?.trim()) data.content_tj = articleForm.content_tj.trim()
      if (typeof articleForm.cover_image_url === 'string') data.cover_image_url = articleForm.cover_image_url.trim() || null
      try { await updateArticleMut.mutateAsync({ id: editArticle.id, data }); toast.success('Статья обновлена'); setShowArticle(false); setEditArticle(null); setArticleForm({ article_type: 'article' }) } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
      return
    }
    if (!articleForm.title_ru || !articleForm.content_ru) return toast.error('Заполните обязательные поля')
    try {
      await createArticleMut.mutateAsync({
        ...articleForm,
        title_ru: articleForm.title_ru.trim(),
        title_tj: articleForm.title_tj?.trim() || undefined,
        content_ru: articleForm.content_ru.trim(),
        content_tj: articleForm.content_tj?.trim() || undefined,
        cover_image_url: articleForm.cover_image_url?.trim() || undefined,
      } as ArticleCreate)
      toast.success('Статья создана')
      setShowArticle(false)
      setArticleForm({ article_type: 'article' })
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка')
    }
  }

  const handleCreateFAQ = async () => {
    if (!faqForm.question_ru || !faqForm.answer_ru) return toast.error('Заполните обязательные поля')
    try { await createFAQMut.mutateAsync(faqForm as FAQCreate); toast.success('FAQ создан'); setShowFAQ(false); setFaqForm({}) } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  return (
    <div className="space-y-6">
      {/* ═══ Hero Banner ═══ */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 p-8 text-white">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-blue-400/15 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-indigo-400/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <BookOpen className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">База знаний</h1>
                <p className="text-white/70 text-sm">Управление статьями и FAQ</p>
              </div>
            </div>
          </div>
          <Button
            onClick={() => setShowArticle(true)}
            className="bg-white/20 backdrop-blur-sm hover:bg-white/30 border border-white/20 text-white shadow-lg"
          >
            <Plus className="h-4 w-4 mr-2" /> Новая статья
          </Button>
        </div>

        {/* KPI row */}
        <div className="relative grid grid-cols-3 gap-4 mt-6">
          {[
            { label: 'Всего статей', value: cTotal, icon: FileText },
            { label: 'Опубликовано', value: cPublished, icon: Eye },
            { label: 'Черновики', value: cDraft, icon: Pencil },
          ].map((s, i) => (
            <FadeIn key={s.label} delay={i * 100}>
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
                <s.icon className="h-5 w-5 text-white/60 mb-1" />
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-white/60">{s.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>

      {/* ═══ Search & Filters ═══ */}
      <FadeIn delay={200}>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Поиск по названию статьи..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 rounded-xl border-gray-200"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <FilterPill active={articleFilter === 'all'} onClick={() => setArticleFilter('all')}>Все ({articles?.length ?? 0})</FilterPill>
            <FilterPill active={articleFilter === 'published'} onClick={() => setArticleFilter('published')}>Опубликовано ({publishedCount})</FilterPill>
            <FilterPill active={articleFilter === 'draft'} onClick={() => setArticleFilter('draft')}>Черновики ({draftCount})</FilterPill>
            <FilterPill active={articleFilter === 'archived'} onClick={() => setArticleFilter('archived')}>Архив ({archivedCount})</FilterPill>
          </div>
        </div>
      </FadeIn>

      {/* ═══ Quick Actions Row ═══ */}
      <FadeIn delay={250}>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setShowFAQDialog(true)}
            className="rounded-xl border-gray-200 hover:bg-violet-50 hover:text-violet-700 hover:border-violet-200"
          >
            <HelpCircle className="h-4 w-4 mr-2" /> FAQ ({faqs?.length ?? 0})
          </Button>
        </div>
      </FadeIn>

      {/* ═══ Articles List ═══ */}
      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : !filteredArticles || filteredArticles.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                <FileText className="h-8 w-8 text-blue-300" />
              </div>
              <p className="text-gray-400 font-medium">
                {search || articleFilter !== 'all' ? 'Статьи не найдены' : 'Нет статей'}
              </p>
              <p className="text-xs text-gray-300 mt-1">
                {search || articleFilter !== 'all' ? 'Попробуйте изменить фильтры' : 'Создайте первую статью'}
              </p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {filteredArticles.map((a, idx) => {
            const cfg = STATUS_CONFIG[a.status] ?? STATUS_CONFIG.draft
            return (
              <FadeIn key={a.id} delay={150 + idx * 60}>
                <Card className={cn(
                  'group rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5',
                  'border-l-4',
                  cfg.borderColor,
                  'hover:shadow-blue-100'
                )}>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className={cn(
                      'w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110',
                      cfg.bg
                    )}>
                      <FileText className={cn('h-6 w-6', cfg.color)} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm truncate">{a.title}</p>
                        <Badge className={cn('text-[10px] font-medium', cfg.bg, cfg.color, 'border-0')}>
                          {cfg.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {a.view_count} просмотров
                        </span>
                        <span>v{a.version}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-9 w-9 p-0 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl"
                        onClick={() => openEditArticle(a)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {a.status === 'draft' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-9 w-9 p-0 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl"
                          onClick={() => publishMut.mutate(a.id, { onSuccess: () => toast.success('Статья опубликована') })}
                          disabled={publishMut.isPending}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-9 w-9 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl"
                        onClick={() => handleDeleteArticle(a.id)}
                        disabled={deleteArticleMut.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </FadeIn>
            )
          })}
        </div>
      )}

      {/* ═══ FAQ Dialog ═══ */}
      <Dialog open={showFAQDialog} onOpenChange={setShowFAQDialog}>
        <DialogContent className="max-w-2xl rounded-2xl p-0 overflow-hidden max-h-[80vh] overflow-y-auto">
          <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 text-white sticky top-0 z-10">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center justify-between text-lg">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  Часто задаваемые вопросы
                </div>
                <Button
                  size="sm"
                  onClick={() => { setShowFAQDialog(false); setShowFAQ(true) }}
                  className="bg-white/20 hover:bg-white/30 border border-white/20 text-white"
                >
                  <Plus className="h-4 w-4 mr-1" /> Добавить
                </Button>
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6">
            {!faqs || faqs.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-violet-50 flex items-center justify-center mx-auto mb-4">
                  <HelpCircle className="h-8 w-8 text-violet-300" />
                </div>
                <p className="text-gray-400 font-medium">Нет FAQ</p>
                <p className="text-xs text-gray-300 mt-1">Добавьте первый вопрос</p>
              </div>
            ) : (
              <div className="space-y-3">
                {faqs.map((f) => (
                  <Card key={f.id} className="rounded-2xl border-l-4 border-l-violet-400 hover:shadow-md transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm">{f.question}</p>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{f.answer}</p>
                          <div className="flex gap-2 mt-2">
                            {f.is_featured && (
                              <Badge className="text-[10px] bg-violet-50 text-violet-700 border-violet-200">
                                Избранный
                              </Badge>
                            )}
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {f.view_count} просмотров
                            </span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0"
                          onClick={() => handleDeleteFAQ(f.id)}
                          disabled={deleteFAQMut.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══ Article Dialog ═══ */}
      <Dialog open={showArticle} onOpenChange={v => { if (!v) { setEditArticle(null); setArticleForm({ article_type: 'article' }) } setShowArticle(v) }}>
        <DialogContent className="max-w-lg max-h-[90vh] rounded-2xl p-0 overflow-y-auto">
          <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Pencil className="h-5 w-5" />
                </div>
                {editArticle ? 'Редактировать статью' : 'Новая статья'}
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Заголовок (рус.) *</label>
              <Input 
                value={articleForm.title_ru ?? ''} 
                onChange={e => setArticleForm(f => ({ ...f, title_ru: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Заголовок (тадж.)</label>
              <Input 
                value={articleForm.title_tj ?? ''} 
                onChange={e => setArticleForm(f => ({ ...f, title_tj: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">
                Контент (рус.) {editArticle && <span className="text-gray-400 font-normal">(оставьте пустым чтобы не менять)</span>}
              </label>
              <Textarea 
                value={articleForm.content_ru ?? ''} 
                onChange={e => setArticleForm(f => ({ ...f, content_ru: e.target.value }))} 
                rows={4}
                className="mt-1 rounded-xl resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">
                Контент (тадж.) {editArticle && <span className="text-gray-400 font-normal">(оставьте пустым чтобы не менять)</span>}
              </label>
              <Textarea 
                value={articleForm.content_tj ?? ''} 
                onChange={e => setArticleForm(f => ({ ...f, content_tj: e.target.value }))} 
                rows={4}
                className="mt-1 rounded-xl resize-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm font-medium text-gray-700">Обложка</label>
                {articleForm.cover_image_url && (
                  <button
                    type="button"
                    onClick={() => setArticleForm(f => ({ ...f, cover_image_url: '' }))}
                    className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                    Убрать
                  </button>
                )}
              </div>

              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => void handleCoverUpload(e.target.files?.[0] ?? null)}
              />

              <div className="mt-2 space-y-3 rounded-2xl border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-gray-900/60">
                {articleForm.cover_image_url ? (
                  <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700">
                    <img
                      src={articleForm.cover_image_url}
                      alt="Обложка статьи"
                      className="h-44 w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white text-gray-400 dark:border-gray-700 dark:bg-gray-950/40">
                    <div className="text-center">
                      <ImageIcon className="mx-auto h-8 w-8" />
                      <p className="mt-2 text-sm">Обложка пока не выбрана</p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={uploadCoverMut.isPending}
                    className="rounded-xl"
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    {uploadCoverMut.isPending ? 'Загрузка...' : 'Загрузить фото'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCoverPicker(true)}
                    className="rounded-xl"
                  >
                    <ImageIcon className="mr-2 h-4 w-4" />
                    Выбрать из контент-банка
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button 
              variant="outline" 
              onClick={() => { setShowArticle(false); setEditArticle(null); setArticleForm({ article_type: 'article' }) }}
              className="rounded-xl"
            >
              Отмена
            </Button>
            <Button 
              onClick={handleCreateArticle} 
              disabled={createArticleMut.isPending || updateArticleMut.isPending}
              className="rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700"
            >
              {editArticle ? (updateArticleMut.isPending ? 'Сохранение...' : 'Сохранить') : (createArticleMut.isPending ? 'Создание...' : 'Создать')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CoverPickerDialog
        open={showCoverPicker}
        onClose={() => setShowCoverPicker(false)}
        onSelect={handleCoverSelect}
      />

      {/* ═══ FAQ Dialog ═══ */}
      <Dialog open={showFAQ} onOpenChange={setShowFAQ}>
        <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Plus className="h-5 w-5" />
                </div>
                Новый FAQ
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Вопрос (RU) *</label>
              <Input 
                value={faqForm.question_ru ?? ''} 
                onChange={e => setFaqForm(f => ({ ...f, question_ru: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Ответ (RU) *</label>
              <Textarea 
                value={faqForm.answer_ru ?? ''} 
                onChange={e => setFaqForm(f => ({ ...f, answer_ru: e.target.value }))} 
                rows={3}
                className="mt-1 rounded-xl resize-none"
              />
            </div>
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button variant="outline" onClick={() => setShowFAQ(false)} className="rounded-xl">Отмена</Button>
            <Button 
              onClick={handleCreateFAQ} 
              disabled={createFAQMut.isPending}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700"
            >
              {createFAQMut.isPending ? 'Создание...' : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
