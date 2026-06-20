'use client'

import { useState, useEffect } from 'react'
import { useCourses } from '@/lib/hooks/useCourses'
import { CourseCard } from '@/components/courses/CourseCard'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Search, BookOpen, Sparkles, ChevronLeft, ChevronRight, GraduationCap, X } from 'lucide-react'

export default function CoursesPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const { data, isLoading } = useCourses({
    search: search || undefined,
    status_filter: 'published',
    page,
    page_size: 12,
  })

  const totalPages = data ? Math.ceil(data.total / 12) : 1

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Hero Banner */}
      <div className={`transition-all duration-600 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-green-500 to-teal-500 p-6 md:p-8 text-white shadow-xl shadow-emerald-500/20">
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />
          <div className="absolute top-8 right-32 w-12 h-12 rounded-full bg-white/5" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-green-100/90 text-xs font-medium flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> Обучение
                </p>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Каталог курсов</h1>
              </div>
            </div>
            <p className="text-green-100/80 text-sm max-w-md ml-[52px]">
              Выбирайте курсы и развивайте навыки для карьерного роста
            </p>
            {data && (
              <div className="ml-[52px] mt-3">
                <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20 text-sm">
                  <BookOpen className="h-3.5 w-3.5" /> {data.total} курсов
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Search */}
      <div className={`transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Поиск курсов..."
            className="pl-10 pr-10 h-11 rounded-xl border-white dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 focus:border-emerald-400 focus:ring-emerald-400/20 focus:ring-2 transition-all duration-300"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
          {search && (
            <button
              onClick={() => { setSearch(''); setPage(1) }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className={`transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-2xl" />
            ))}
          </div>
        ) : data?.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 animate-in fade-in duration-500">
            <div className="w-20 h-20 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mb-4">
              <Search className="h-10 w-10 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="font-semibold text-gray-500 dark:text-gray-400">Курсы не найдены</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Попробуйте изменить запрос</p>
            {search && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setSearch(''); setPage(1) }}
                className="mt-4 rounded-xl"
              >
                Сбросить поиск
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data?.items.map((course, i) => (
                <div
                  key={course.id}
                  className="animate-in fade-in slide-in-from-bottom-2"
                  style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
                >
                  <CourseCard course={course} />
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
                  className="rounded-xl border-white dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all duration-300 gap-1"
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
                            ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md scale-105'
                            : 'bg-white dark:bg-gray-900 border border-white dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-emerald-200 dark:hover:border-emerald-800 hover:shadow-sm'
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
                  className="rounded-xl border-white dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all duration-300 gap-1"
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
