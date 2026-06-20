'use client'

import { use, useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useLang } from '@/app/providers'
import { kbApi } from '@/lib/api/knowledge-base'
import { t } from '@/lib/utils/locale'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ArrowLeft, Calendar, ChevronRight, Clock3, Download, Eye,
  FileText, Paperclip, Search, Sparkles, ThumbsDown, ThumbsUp,
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { cn } from '@/lib/utils'

const LABELS = {
  knowledge: { ru: 'Знания', tj: 'Дониш' },
  base: { ru: 'База знаний', tj: 'Пойгоҳи дониш' },
  back: { ru: 'К базе знаний', tj: 'Ба пойгоҳи дониш' },
  article: { ru: 'Статья', tj: 'Мақола' },
  featured: { ru: 'Избранная', tj: 'Интихобшуда' },
  articleDesc: { ru: 'Материал из базы знаний компании', tj: 'Мавод аз пойгоҳи донишҳои ширкат' },
  views: { ru: 'просмотров', tj: 'боздид' },
  readingTime: { ru: 'мин чтения', tj: 'дақ. мутолиа' },
  attachments: { ru: 'Вложения', tj: 'Замимаҳо' },
  helpfulQuestion: { ru: 'Была ли эта статья полезной?', tj: 'Оё ин мақола муфид буд?' },
  yes: { ru: 'Да', tj: 'Ҳа' },
  no: { ru: 'Нет', tj: 'Не' },
  related: { ru: 'Связанные статьи', tj: 'Мақолаҳои вобаста' },
  noArticle: { ru: 'Статья не найдена', tj: 'Мақола ёфт нашуд' },
  noArticleDesc: { ru: 'Возможно, она была удалена или перемещена', tj: 'Эҳтимол он ҳазф ё интиқол дода шудааст' },
}

function looksLikeHtml(content: string) {
  return /<\/?[a-z][\s\S]*>/i.test(content)
}

function stripHtml(content: string) {
  return content
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getReadingMinutes(content: string) {
  const words = stripHtml(content).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 180))
}

function formatPublishDate(date: string | null) {
  if (!date) return ''
  return new Date(date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default function KBArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { lang } = useLang()
  const queryClient = useQueryClient()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const { data: article, isLoading } = useQuery({
    queryKey: ['kb-articles', 'detail', slug, lang],
    queryFn: async () => {
      try {
        return await kbApi.getArticleBySlug(slug, { language: lang })
      } catch (error: any) {
        if (/^\d+$/.test(slug) && [404, 422].includes(error?.response?.status)) {
          return kbApi.getArticle(Number(slug), { language: lang })
        }
        throw error
      }
    },
    staleTime: 60_000,
  })

  const feedbackMut = useMutation({
    mutationFn: (isHelpful: boolean) => kbApi.submitFeedback(article!.id, isHelpful),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kb-articles', 'detail', slug, lang] })
    },
  })

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 pb-10">
        <Skeleton className="h-10 w-44 rounded-xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-[420px] w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    )
  }

  if (!article) {
    return (
      <div className="max-w-4xl mx-auto py-20">
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center mb-4">
            <FileText className="h-8 w-8 text-blue-300" />
          </div>
          <p className="font-semibold text-gray-700 dark:text-gray-200">{t(LABELS.noArticle, lang)}</p>
          <p className="text-gray-400 text-sm mt-1">{t(LABELS.noArticleDesc, lang)}</p>
          <Link href="/knowledge-base" className="mt-5 inline-flex">
            <Button variant="outline" size="sm" className="rounded-xl">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              {t(LABELS.back, lang)}
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const readingMinutes = getReadingMinutes(article.content)
  const plainExcerpt = article.excerpt ?? stripHtml(article.content).slice(0, 180)

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className={cn(
        'transition-all duration-700',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        <Link
          href="/knowledge-base"
          className="group inline-flex items-center gap-2 text-sm text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-300"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform duration-300" />
          {t(LABELS.back, lang)}
        </Link>
      </div>

      <div className={cn(
        'transition-all duration-700 delay-75',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-500 to-violet-500 p-6 md:p-8 text-white shadow-xl shadow-blue-500/20">
          <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute top-6 right-24 w-14 h-14 rounded-full bg-white/5" />

          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-end">
            <div>
              <p className="text-blue-100/90 text-sm font-medium mb-1 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                {t(LABELS.knowledge, lang)}
              </p>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                {article.title}
              </h1>
              <p className="text-blue-100/80 mt-2 text-sm md:text-base max-w-2xl leading-relaxed">
                {plainExcerpt || t(LABELS.articleDesc, lang)}
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20 text-sm">
                  <FileText className="h-3.5 w-3.5" />
                  {t(LABELS.article, lang)}
                </span>
                {article.is_featured && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium bg-amber-400/90 text-amber-900">
                    {t(LABELS.featured, lang)}
                  </span>
                )}
                {article.tags?.map(tag => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white/90 backdrop-blur-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <Calendar className="h-4 w-4 text-white/70 mb-2" />
                <p className="text-sm font-semibold leading-tight">
                  {formatPublishDate(article.published_at)}
                </p>
                <p className="text-xs text-white/65 mt-1">{t(LABELS.base, lang)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <Eye className="h-4 w-4 text-white/70 mb-2" />
                <p className="text-xl font-bold leading-none">{article.view_count}</p>
                <p className="text-xs text-white/65 mt-1">{t(LABELS.views, lang)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm col-span-2">
                <Clock3 className="h-4 w-4 text-white/70 mb-2" />
                <p className="text-xl font-bold leading-none">{readingMinutes}</p>
                <p className="text-xs text-white/65 mt-1">{t(LABELS.readingTime, lang)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {article.cover_image_url && (
        <div className={cn(
          'transition-all duration-700 delay-150',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}>
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <Image
              src={article.cover_image_url}
              alt={article.title}
              fill
              className="object-cover"
            />
          </div>
        </div>
      )}

      <div className={cn(
        'transition-all duration-700 delay-200',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
          <div className="p-6 md:p-8">
            {looksLikeHtml(article.content) ? (
              <div
                className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-semibold prose-headings:tracking-tight prose-a:text-blue-600 dark:prose-a:text-blue-400 prose-img:rounded-xl prose-img:border prose-img:border-gray-100 dark:prose-img:border-gray-800 prose-blockquote:border-l-4 prose-blockquote:border-blue-300 prose-blockquote:bg-blue-50 dark:prose-blockquote:bg-blue-900/20 prose-blockquote:px-5 prose-blockquote:py-3 prose-p:text-gray-700 dark:prose-p:text-gray-300 prose-p:leading-7"
                dangerouslySetInnerHTML={{ __html: article.content }}
              />
            ) : (
              <div className="text-sm leading-7 whitespace-pre-wrap break-words text-gray-700 dark:text-gray-300">
                {article.content}
              </div>
            )}
          </div>
        </div>
      </div>

      {article.attachments && article.attachments.length > 0 && (
        <div className={cn(
          'transition-all duration-700 delay-300',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}>
          <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm p-5">
            <p className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Paperclip className="h-4 w-4 text-blue-500" />
              {t(LABELS.attachments, lang)}
            </p>
            <div className="space-y-2">
              {article.attachments.map((attachment, index) => (
                <a
                  key={attachment.id}
                  href={attachment.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                    'border border-gray-100 dark:border-gray-700',
                    'border-t-[3px] border-t-transparent',
                    'p-4 flex items-center gap-3',
                    'hover:shadow-lg hover:-translate-y-0.5',
                    'hover:border-t-blue-400 dark:hover:border-t-blue-500',
                    'hover:shadow-blue-100/60 dark:hover:shadow-blue-900/30',
                    'transition-all duration-300',
                    'animate-in fade-in slide-in-from-bottom-2',
                  )}
                  style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-50/40 to-transparent dark:from-blue-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />
                  <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-110 transition-transform duration-300">
                    <Download className="h-5 w-5 text-white" />
                  </div>
                  <div className="relative flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {attachment.title || attachment.file_name}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {attachment.file_type} · {(attachment.file_size / 1024).toFixed(0)} KB
                    </p>
                  </div>
                  <ChevronRight className="relative h-4 w-4 text-gray-300 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className={cn(
        'transition-all duration-700 delay-400',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm p-5">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-4">
            {t(LABELS.helpfulQuestion, lang)}
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => feedbackMut.mutate(true)}
              disabled={feedbackMut.isPending}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all',
                article.user_feedback === true
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-green-50 hover:text-green-600 dark:hover:bg-green-900/20'
              )}
            >
              <ThumbsUp className="h-4 w-4" />
              {t(LABELS.yes, lang)} ({article.helpful_count})
            </button>
            <button
              onClick={() => feedbackMut.mutate(false)}
              disabled={feedbackMut.isPending}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all',
                article.user_feedback === false
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  : 'bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20'
              )}
            >
              <ThumbsDown className="h-4 w-4" />
              {t(LABELS.no, lang)} ({article.not_helpful_count})
            </button>
          </div>
        </div>
      </div>

      {article.related_articles && article.related_articles.length > 0 && (
        <div className={cn(
          'transition-all duration-700 delay-500',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full" />
            <h2 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-indigo-500 dark:from-blue-400 dark:to-indigo-300 bg-clip-text text-transparent">
              {t(LABELS.related, lang)}
            </h2>
          </div>

          <div className="space-y-3">
            {article.related_articles.map((related, index) => (
              <Link
                key={related.id}
                href={`/knowledge-base/${related.slug || related.id}`}
                className={cn(
                  'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                  'border border-gray-100 dark:border-gray-700',
                  'border-t-[3px] border-t-transparent',
                  'p-4 block',
                  'hover:shadow-lg hover:-translate-y-0.5',
                  'hover:border-t-blue-400 dark:hover:border-t-blue-500',
                  'hover:shadow-blue-100/60 dark:hover:shadow-blue-900/30',
                  'transition-all duration-300',
                  'animate-in fade-in slide-in-from-bottom-2',
                )}
                style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50/40 to-transparent dark:from-blue-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />
                <div className="relative flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-110 transition-transform duration-300">
                    <Search className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {related.title}
                    </p>
                    {related.excerpt && (
                      <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{related.excerpt}</p>
                    )}
                    <div className="flex gap-2 mt-1.5 flex-wrap">
                      {related.is_featured && (
                        <Badge className="text-[10px] bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-700 dark:from-amber-900/30 dark:to-yellow-900/30 dark:text-amber-300">
                          {t(LABELS.featured, lang)}
                        </Badge>
                      )}
                      <span className="text-[10px] text-gray-400">{related.view_count} {t(LABELS.views, lang)}</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
