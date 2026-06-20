'use client'

import { use, useEffect, useState } from 'react'
import { useNews, useNewsPost } from '@/lib/hooks/useNews'
import { NewsCard } from '@/components/news/NewsCard'
import { ReactionBar } from '@/components/news/ReactionBar'
import { CommentSection } from '@/components/news/CommentSection'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { formatDate } from '@/lib/utils/format'
import {
  ArrowLeft, Calendar, Clock3, Eye, Heart, Megaphone,
  MessageCircle, Newspaper, Pin, Sparkles,
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { cn } from '@/lib/utils'

const LABELS = {
  info: { ru: 'Информация', tj: 'Иттилоот' },
  news: { ru: 'Новости', tj: 'Хабарҳо' },
  back: { ru: 'К новостям', tj: 'Ба хабарҳо' },
  article: { ru: 'Статья', tj: 'Мақола' },
  articleDesc: { ru: 'Публикация из корпоративной ленты', tj: 'Нашрия аз лентаи корпоративӣ' },
  pinned: { ru: 'Закреплено', tj: 'Мустаҳкамшуда' },
  readingTime: { ru: 'мин чтения', tj: 'дақ. мутолиа' },
  views: { ru: 'Просмотров', tj: 'Боздидҳо' },
  reactions: { ru: 'Реакций', tj: 'Реаксияҳо' },
  comments: { ru: 'Комментариев', tj: 'Шарҳҳо' },
  yourReaction: { ru: 'Ваша реакция', tj: 'Реаксияи шумо' },
  moreNews: { ru: 'Ещё новости', tj: 'Хабарҳои дигар' },
  moreNewsDesc: { ru: 'Другие публикации из ленты', tj: 'Нашрияҳои дигари лента' },
  postNotFound: { ru: 'Пост не найден', tj: 'Пост ёфт нашуд' },
  postNotFoundDesc: { ru: 'Возможно, он был удалён или перемещён', tj: 'Эҳтимол он ҳазф ё интиқол дода шудааст' },
}

function stripHtml(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getReadingMinutes(html: string) {
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 180))
}

function getPreviewText(html: string, maxLength = 180) {
  const plain = stripHtml(html)
  if (plain.length <= maxLength) return plain
  return `${plain.slice(0, maxLength).trimEnd()}...`
}

export default function NewsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const postId = Number(id)
  const { lang } = useLang()
  const [mounted, setMounted] = useState(false)

  const { data: post, isLoading } = useNewsPost(postId)
  const { data: feed, isLoading: isFeedLoading } = useNews({
    page: 1,
    page_size: 3,
    status: 'published',
  })

  useEffect(() => {
    setMounted(true)
  }, [])

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-16">
        <Skeleton className="h-10 w-36 rounded-xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-[420px] w-full rounded-2xl" />
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto py-20">
        <div className="rounded-2xl border-2 border-white bg-white p-10 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800/50">
            <Newspaper className="h-10 w-10 text-gray-300 dark:text-gray-600" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            {t(LABELS.postNotFound, lang)}
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {t(LABELS.postNotFoundDesc, lang)}
          </p>
          <Link href="/news" className="mt-6 inline-flex">
            <Button
              variant="outline"
              className="rounded-xl border-white bg-white shadow-sm transition-all duration-300 hover:border-indigo-200 hover:shadow-md dark:border-gray-700 dark:bg-gray-900 dark:hover:border-indigo-800"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t(LABELS.back, lang)}
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const title = t({ ru: post.title_ru, tj: post.title_tj }, lang)
  const content = lang === 'tj' && post.content_tj ? post.content_tj : post.content_ru
  const categoryName = post.category
    ? t({ ru: post.category.name_ru, tj: post.category.name_tj ?? post.category.name_ru }, lang)
    : post.category_name
  const preview = getPreviewText(content)
  const readingMinutes = getReadingMinutes(content)
  const relatedPosts = (feed?.items ?? []).filter(item => item.id !== post.id).slice(0, 3)

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      <div className={cn(
        'transition-all duration-600',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
      )}>
        <Link href="/news" className="inline-flex">
          <Button
            variant="outline"
            className="rounded-xl border-white bg-white shadow-sm transition-all duration-300 hover:border-indigo-200 hover:shadow-md dark:border-gray-700 dark:bg-gray-900 dark:hover:border-indigo-800"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t(LABELS.back, lang)}
          </Button>
        </Link>
      </div>

      <div className={cn(
        'transition-all duration-600 delay-75',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-500 to-purple-500 p-6 md:p-8 text-white shadow-xl shadow-indigo-500/20">
          <div className="absolute top-0 right-0 h-72 w-72 rounded-full bg-white/5 blur-2xl -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 h-48 w-48 rounded-full bg-white/5 blur-xl translate-y-1/2 -translate-x-1/4" />
          <div className="absolute top-8 right-32 h-12 w-12 rounded-full bg-white/5" />

          <div className="relative z-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-end">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                  <Megaphone className="h-5 w-5" />
                </div>
                <div>
                  <p className="flex items-center gap-1 text-xs font-medium text-indigo-100/90">
                    <Sparkles className="h-3 w-3" />
                    {t(LABELS.info, lang)}
                  </p>
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                    {title}
                  </h1>
                </div>
              </div>

              <p className="ml-[52px] max-w-2xl text-sm text-indigo-100/80 md:text-base">
                {preview || t(LABELS.articleDesc, lang)}
              </p>

              <div className="ml-[52px] mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur-sm">
                  <Newspaper className="h-3.5 w-3.5" />
                  {t(LABELS.article, lang)}
                </span>
                {categoryName && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur-sm">
                    {categoryName}
                  </span>
                )}
                {post.is_pinned && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-950">
                    <Pin className="h-3.5 w-3.5" />
                    {t(LABELS.pinned, lang)}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Eye, value: post.views_count, label: t(LABELS.views, lang) },
                { icon: Heart, value: post.reactions_count, label: t(LABELS.reactions, lang) },
                { icon: MessageCircle, value: post.comments_count, label: t(LABELS.comments, lang) },
                { icon: Clock3, value: readingMinutes, label: t(LABELS.readingTime, lang) },
              ].map(stat => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm"
                >
                  <stat.icon className="mb-2 h-4 w-4 text-white/70" />
                  <p className="text-xl font-bold leading-none">{stat.value}</p>
                  <p className="mt-1 text-xs text-white/65">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {post.cover_image_url && (
        <div className={cn(
          'transition-all duration-600 delay-150',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}>
          <div className="overflow-hidden rounded-2xl border-2 border-white bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="relative aspect-video md:aspect-[21/9] bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/20 dark:to-violet-950/20">
              <Image
                src={post.cover_image_url}
                alt={title}
                fill
                priority
                className="object-cover"
              />
            </div>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-6">
        <div className={cn(
          'transition-all duration-600 delay-200',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}>
          <div className="rounded-2xl border-2 border-white bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 md:p-8">
            <div className="flex flex-col gap-4 border-b border-gray-100 pb-5 dark:border-gray-800 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="h-11 w-11">
                  <AvatarImage src={post.author_avatar ?? undefined} />
                  <AvatarFallback className="bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300">
                    {post.author_name?.[0] ?? 'N'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {post.author_name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(post.published_at)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" />
                      {readingMinutes} {t(LABELS.readingTime, lang)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              className="prose prose-gray mt-6 max-w-none dark:prose-invert
                prose-headings:font-semibold prose-headings:tracking-tight
                prose-p:text-gray-600 prose-p:leading-7 dark:prose-p:text-gray-300
                prose-a:text-indigo-600 prose-a:no-underline hover:prose-a:underline
                prose-strong:text-gray-900 dark:prose-strong:text-white
                prose-img:rounded-2xl prose-img:border prose-img:border-white prose-img:shadow-sm dark:prose-img:border-gray-800
                prose-blockquote:rounded-r-2xl prose-blockquote:border-l-4 prose-blockquote:border-indigo-300 prose-blockquote:bg-indigo-50 prose-blockquote:px-5 prose-blockquote:py-3 dark:prose-blockquote:bg-indigo-950/20"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          </div>
        </div>

        <div className={cn(
          'transition-all duration-600 delay-300',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}>
          <div className="rounded-2xl border-2 border-white bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              {t(LABELS.yourReaction, lang)}
            </h2>
            <ReactionBar post={post} />
          </div>
        </div>

        <div className={cn(
          'transition-all duration-600 delay-500',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}>
          <div className="rounded-2xl border-2 border-white bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 md:p-8">
            <CommentSection postId={post.id} />
          </div>
        </div>
      </div>

      <div className={cn(
        'transition-all duration-600 delay-700',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="h-6 w-1 rounded-full bg-gradient-to-b from-indigo-500 to-violet-600" />
          <div>
            <h2 className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-lg font-bold text-transparent dark:from-indigo-400 dark:to-violet-300">
              {t(LABELS.moreNews, lang)}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {t(LABELS.moreNewsDesc, lang)}
            </p>
          </div>
        </div>

        {isFeedLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-72 rounded-2xl" />
            ))}
          </div>
        ) : relatedPosts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((item, index) => (
              <div
                key={item.id}
                className="animate-in fade-in slide-in-from-bottom-2"
                style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
              >
                <NewsCard post={item} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white py-12 text-center dark:border-gray-800 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {t(LABELS.moreNewsDesc, lang)}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
