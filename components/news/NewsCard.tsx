'use client'

import { NewsPost } from '@/lib/types/news'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { formatRelative } from '@/lib/utils/format'
import { MessageCircle, Eye, Heart, Pin, Newspaper } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

const PINNED_LABEL = { ru: 'Закреплено', tj: 'Мустаҳкамшуда' }

interface NewsCardProps {
  post: NewsPost
  linkPrefix?: string
}

export function NewsCard({ post, linkPrefix = '/news' }: NewsCardProps) {
  const { lang } = useLang()
  const title = t({ ru: post.title_ru, tj: post.title_tj }, lang)
  const categoryName = post.category
    ? t({ ru: post.category.name_ru, tj: post.category.name_tj ?? post.category.name_ru }, lang)
    : null

  return (
    <Link href={`${linkPrefix}/${post.id}`}>
      <div className="group h-full rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-xl hover:border-indigo-200 dark:hover:border-indigo-800 hover:-translate-y-1 transition-all duration-400 cursor-pointer">
        {/* Cover */}
        <div className="relative aspect-video bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/30 dark:to-violet-950/30 overflow-hidden">
          {post.cover_image_url ? (
            <>
              <Image
                src={post.cover_image_url}
                alt={title}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {post.is_pinned && (
                <span className="absolute top-2.5 left-2.5 flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-amber-400/90 text-amber-900 backdrop-blur-sm">
                  <Pin className="h-3 w-3" /> {t(PINNED_LABEL, lang)}
                </span>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="w-16 h-16 rounded-2xl bg-indigo-100/80 dark:bg-indigo-900/40 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <Newspaper className="h-8 w-8 text-indigo-400 dark:text-indigo-600" />
              </div>
              {post.is_pinned && (
                <span className="absolute top-2.5 left-2.5 flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-amber-400/90 text-amber-900 backdrop-blur-sm">
                  <Pin className="h-3 w-3" /> {t(PINNED_LABEL, lang)}
                </span>
              )}
            </div>
          )}

          {/* Category badge on cover */}
          {categoryName && (
            <span className="absolute bottom-2.5 left-2.5 text-[10px] font-medium px-2 py-0.5 rounded-lg bg-black/40 text-white backdrop-blur-sm">
              {categoryName}
            </span>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors duration-300 min-h-[2.5rem]">
            {title}
          </h3>

          <div className="flex items-center gap-2 mt-3">
            <Avatar className="h-6 w-6">
              <AvatarImage src={post.author_avatar ?? undefined} />
              <AvatarFallback className="text-xs bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                {post.author_name?.[0]}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{post.author_name}</span>
            <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto flex-shrink-0">{formatRelative(post.published_at)}</span>
          </div>

          <div className="flex items-center gap-3 mt-2.5 text-xs text-gray-400 dark:text-gray-500">
            <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{post.views_count}</span>
            <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{post.reactions_count}</span>
            <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" />{post.comments_count}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
