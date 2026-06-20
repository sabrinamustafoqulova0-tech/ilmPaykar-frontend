'use client'

import { useState, useEffect } from 'react'
import { useNews, useNewsCategories } from '@/lib/hooks/useNews'
import { NewsCard } from '@/components/news/NewsCard'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Newspaper, Sparkles, Search, ChevronLeft,
  ChevronRight, Megaphone,
} from 'lucide-react'

export default function NewsPage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const [categoryId, setCategoryId] = useState<number | undefined>()
  const [page, setPage] = useState(1)
  const { data, isLoading } = useNews({ category_id: categoryId, page, page_size: 12, status: 'published' })
  const { data: categories } = useNewsCategories()

  const totalPages = data ? Math.ceil(data.total / 12) : 1

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Hero Banner */}
      <div className={`transition-all duration-600 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-500 to-purple-500 p-6 md:p-8 text-white shadow-xl shadow-indigo-500/20">
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />
          <div className="absolute top-8 right-32 w-12 h-12 rounded-full bg-white/5" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <Megaphone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-indigo-100/90 text-xs font-medium flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> Информация
                </p>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Новости</h1>
              </div>
            </div>
            <p className="text-indigo-100/80 text-sm max-w-md ml-[52px]">
              Корпоративные новости и объявления
            </p>
            {data && (
              <div className="ml-[52px] mt-3">
                <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20 text-sm">
                  <Newspaper className="h-3.5 w-3.5" /> {data.total} публикаций
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category filter */}
      {categories && categories.length > 0 && (
        <div className={`flex flex-wrap gap-2 transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <button
            onClick={() => { setCategoryId(undefined); setPage(1) }}
            className={`text-sm px-3.5 py-1.5 rounded-xl border-2 font-medium transition-all duration-300 ${
              !categoryId
                ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                : 'border-white dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 shadow-sm hover:border-indigo-200 dark:hover:border-indigo-800 hover:shadow-md hover:text-indigo-600 dark:hover:text-indigo-400'
            }`}
          >
            Все
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => { setCategoryId(cat.id); setPage(1) }}
              className={`text-sm px-3.5 py-1.5 rounded-xl border-2 font-medium transition-all duration-300 ${
                categoryId === cat.id
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                  : 'border-white dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 shadow-sm hover:border-indigo-200 dark:hover:border-indigo-800 hover:shadow-md hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              {cat.name_ru}
            </button>
          ))}
        </div>
      )}

      {/* News grid */}
      <div className={`transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
          </div>
        ) : data?.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 animate-in fade-in duration-500">
            <div className="w-20 h-20 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mb-4">
              <Search className="h-10 w-10 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="font-semibold text-gray-500 dark:text-gray-400">Новостей пока нет</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Попробуйте выбрать другую категорию</p>
            {categoryId && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setCategoryId(undefined); setPage(1) }}
                className="mt-4 rounded-xl border-white dark:border-gray-700 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition-all duration-300"
              >
                Показать все новости
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data?.items.map((post, i) => (
                <div
                  key={post.id}
                  className="animate-in fade-in slide-in-from-bottom-2"
                  style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
                >
                  <NewsCard post={post} />
                </div>
              ))}
            </div>

            {/* Pagination */}
            {data && totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                  className="rounded-xl border-white dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition-all duration-300 gap-1"
                >
                  <ChevronLeft className="h-4 w-4" /> Назад
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let p: number
                    if (totalPages <= 5) {
                      p = i + 1
                    } else if (page <= 3) {
                      p = i + 1
                    } else if (page >= totalPages - 2) {
                      p = totalPages - 4 + i
                    } else {
                      p = page - 2 + i
                    }
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-9 h-9 rounded-xl text-sm font-medium transition-all duration-300 ${
                          page === p
                            ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md scale-105'
                            : 'bg-white dark:bg-gray-900 border border-white dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-indigo-200 dark:hover:border-indigo-800 hover:shadow-sm'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="rounded-xl border-white dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition-all duration-300 gap-1"
                >
                  Вперёд <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
