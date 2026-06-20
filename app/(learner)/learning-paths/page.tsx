'use client'

import { useState, useEffect } from 'react'
import { useMyEnrollments } from '@/lib/hooks/useEnrollments'
import { useLearningPaths } from '@/lib/hooks/useLearningPaths'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { formatDate } from '@/lib/utils/format'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  GraduationCap, BookOpen, Clock, ArrowRight,
  AlertTriangle, CheckCircle, Compass, Calendar,
  Sparkles, Route, Trophy, Play,
} from 'lucide-react'
import Link from 'next/link'

export default function LearningPathsPage() {
  const { lang } = useLang()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const { data: enrollments, isLoading: enrollmentsLoading } = useMyEnrollments()
  const { data: pathsData, isLoading: pathsLoading } = useLearningPaths({
    status_filter: 'published',
    page_size: 50,
  })

  const enrolledPathIds = new Set(enrollments?.map(e => e.learning_path_id) ?? [])
  const availablePaths = pathsData?.items?.filter(p => !enrolledPathIds.has(p.id)) ?? []

  const completedCount = enrollments?.filter(e => e.status === 'completed').length ?? 0
  const overdueCount = enrollments?.filter(e => e.is_overdue).length ?? 0
  const inProgressCount = (enrollments?.length ?? 0) - completedCount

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
                <Route className="h-5 w-5" />
              </div>
              <div>
                <p className="text-green-100/90 text-xs font-medium flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> {t({ ru: 'Обучение', tj: 'Таълим' }, lang)}
                </p>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                  {t({ ru: 'Траектории обучения', tj: 'Таълимотҳои таълимӣ' }, lang)}
                </h1>
              </div>
            </div>
            <p className="text-green-100/80 text-sm max-w-md ml-[52px]">
              {t({
                ru: 'Назначенные и доступные программы обучения',
                tj: 'Барномаҳои таълимии таъиншуда ва дастрас',
              }, lang)}
            </p>

            {/* Stats pills */}
            {enrollments && enrollments.length > 0 && (
              <div className="flex items-center gap-2 mt-4 ml-[52px] flex-wrap">
                <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20 text-sm">
                  <GraduationCap className="h-3.5 w-3.5" /> {enrollments.length} {t({ ru: 'назначено', tj: 'таъиншуда' }, lang)}
                </span>
                {completedCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20 text-sm">
                    <Trophy className="h-3.5 w-3.5" /> {completedCount} {t({ ru: 'завершено', tj: 'анҷомёфта' }, lang)}
                  </span>
                )}
                {overdueCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-red-400/30 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-red-300/30 text-sm">
                    <AlertTriangle className="h-3.5 w-3.5" /> {overdueCount} {t({ ru: 'просрочено', tj: 'мӯҳлаташ гузашт' }, lang)}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── My Enrollments ── */}
      <section className={`space-y-4 transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-emerald-500" />
          {t({ ru: 'Мои назначения', tj: 'Таъиноти ман' }, lang)}
          {enrollments && enrollments.length > 0 && (
            <span className="ml-1 text-xs font-bold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">
              {enrollments.length}
            </span>
          )}
        </h2>

        {enrollmentsLoading ? (
          <div className="space-y-3">
            {Array(3).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : !enrollments || enrollments.length === 0 ? (
          <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="h-8 w-8 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="text-gray-400 font-medium">
              {t({ ru: 'У вас пока нет назначенных траекторий', tj: 'Шумо ҳоло таъиноти таълимӣ надоред' }, lang)}
            </p>
            <Link href="#available" className="mt-4 inline-block">
              <Button variant="outline" size="sm" className="rounded-xl border-white dark:border-gray-700 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all duration-300">
                <Compass className="h-4 w-4 mr-1.5" />
                {t({ ru: 'Посмотреть доступные', tj: 'Дастрасро бубинед' }, lang)}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {enrollments.map((enrollment, i) => {
              const title = t({
                ru: enrollment.learning_path_title_ru,
                tj: enrollment.learning_path_title_tj,
              }, lang)
              const isOverdue = enrollment.is_overdue
              const isCompleted = enrollment.status === 'completed'
              const progressPercent = enrollment.progress_percent ?? 0

              return (
                <Link
                  key={enrollment.id}
                  href={`/learning-paths/${enrollment.learning_path_id}`}
                >
                  <div
                    className={`group rounded-2xl border-2 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-0.5 transition-all duration-400 cursor-pointer animate-in fade-in slide-in-from-bottom-2 ${
                      isOverdue
                        ? 'border-red-200 dark:border-red-800/50 hover:border-red-300 dark:hover:border-red-700'
                        : isCompleted
                          ? 'border-emerald-200 dark:border-emerald-800/50 hover:border-emerald-300 dark:hover:border-emerald-700'
                          : 'border-white dark:border-gray-800 hover:border-emerald-200 dark:hover:border-emerald-800'
                    }`}
                    style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                  >
                    {/* Thin accent bar at top */}
                    <div className={`h-1 ${
                      isCompleted
                        ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                        : isOverdue
                          ? 'bg-gradient-to-r from-red-400 to-orange-500'
                          : 'bg-gradient-to-r from-emerald-400/60 to-teal-500/60'
                    }`} style={{ width: isCompleted ? '100%' : `${Math.max(progressPercent, 3)}%` }} />

                    <div className="p-5">
                      <div className="flex items-start gap-4">
                        {/* Icon */}
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                          isCompleted
                            ? 'bg-emerald-100 dark:bg-emerald-900/30'
                            : isOverdue
                              ? 'bg-red-100 dark:bg-red-900/30'
                              : 'bg-emerald-50 dark:bg-emerald-900/20'
                        }`}>
                          {isCompleted ? (
                            <Trophy className="h-6 w-6 text-emerald-500" />
                          ) : (
                            <GraduationCap className={`h-6 w-6 ${isOverdue ? 'text-red-500' : 'text-emerald-500'}`} />
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-sm truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-300">
                              {title}
                            </h3>
                            {isOverdue && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                                <AlertTriangle className="h-3 w-3" />
                                {t({ ru: 'Просрочено', tj: 'Мӯҳлаташ гузашт' }, lang)}
                              </span>
                            )}
                            {isCompleted && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                <CheckCircle className="h-3 w-3" />
                                {t({ ru: 'Завершено', tj: 'Анҷомёфта' }, lang)}
                              </span>
                            )}
                          </div>

                          {/* Progress bar */}
                          <div className="flex items-center gap-3 mt-3">
                            <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-700 ${
                                  isCompleted
                                    ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                                    : isOverdue
                                      ? 'bg-gradient-to-r from-red-400 to-orange-500'
                                      : 'bg-gradient-to-r from-emerald-400 to-teal-500'
                                }`}
                                style={{ width: `${progressPercent}%` }}
                              />
                            </div>
                            <span className={`text-xs font-semibold flex-shrink-0 ${
                              isCompleted ? 'text-emerald-600 dark:text-emerald-400' : isOverdue ? 'text-red-500' : 'text-gray-500'
                            }`}>
                              {Math.round(progressPercent)}%
                            </span>
                          </div>

                          {/* Meta row */}
                          <div className="flex items-center gap-4 mt-2.5 text-xs text-gray-400 flex-wrap">
                            <span className="flex items-center gap-1">
                              <BookOpen className="h-3.5 w-3.5" />
                              {enrollment.completed_courses}/{enrollment.total_courses}{' '}
                              {t({ ru: 'курсов', tj: 'курсҳо' }, lang)}
                            </span>
                            {enrollment.deadline_at && (
                              <span className={`flex items-center gap-1 ${isOverdue ? 'text-red-500' : ''}`}>
                                <Calendar className="h-3.5 w-3.5" />
                                {t({ ru: 'Дедлайн:', tj: 'Мӯҳлат:' }, lang)}{' '}
                                {formatDate(enrollment.deadline_at)}
                              </span>
                            )}
                            {enrollment.days_remaining !== null && enrollment.days_remaining > 0 && !isCompleted && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" />
                                {enrollment.days_remaining}{' '}
                                {t({ ru: 'дн. осталось', tj: 'рӯз монд' }, lang)}
                              </span>
                            )}
                          </div>

                          {/* Next course */}
                          {enrollment.next_course_id && !isCompleted && (
                            <div className="mt-3">
                              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-1 rounded-lg">
                                <Play className="h-3 w-3" />
                                {t({ ru: 'Следующий:', tj: 'Навбатӣ:' }, lang)}{' '}
                                {enrollment.next_course_title ?? `#${enrollment.next_course_id}`}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Arrow */}
                        <ArrowRight className="h-5 w-5 text-gray-300 dark:text-gray-600 flex-shrink-0 mt-1 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all duration-300" />
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* ── Available Paths ── */}
      <section id="available" className={`space-y-4 transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Compass className="h-5 w-5 text-emerald-500" />
          {t({ ru: 'Доступные траектории', tj: 'Таълимотҳои дастрас' }, lang)}
          {availablePaths.length > 0 && (
            <span className="ml-1 text-xs font-bold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">
              {availablePaths.length}
            </span>
          )}
        </h2>

        {pathsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-2xl" />
            ))}
          </div>
        ) : availablePaths.length === 0 ? (
          <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
              <Compass className="h-8 w-8 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="text-gray-400 font-medium">
              {t({ ru: 'Нет доступных траекторий', tj: 'Таълимотҳои дастрас нест' }, lang)}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {availablePaths.map((path, i) => {
              const title = t({ ru: path.title_ru, tj: path.title_tj }, lang)

              return (
                <Link key={path.id} href={`/learning-paths/${path.id}`}>
                  <div
                    className="group h-full rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-xl hover:border-emerald-200 dark:hover:border-emerald-800 hover:-translate-y-1 transition-all duration-400 cursor-pointer animate-in fade-in slide-in-from-bottom-2"
                    style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                  >
                    {/* Cover */}
                    <div className="relative h-36 overflow-hidden">
                      {path.cover_url ? (
                        <img
                          src={path.cover_url}
                          alt={title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 flex items-center justify-center">
                          <div className="w-14 h-14 rounded-2xl bg-emerald-100/80 dark:bg-emerald-900/40 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                            <Route className="h-7 w-7 text-emerald-400 dark:text-emerald-600" />
                          </div>
                        </div>
                      )}

                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 transition-all duration-300 shadow-lg">
                          <ArrowRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                      </div>

                      {/* Badges on cover */}
                      {path.is_mandatory && (
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-amber-500/90 text-white backdrop-blur-sm">
                          {t({ ru: 'Обязательная', tj: 'Ҳатмӣ' }, lang)}
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-4">
                      <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-300 min-h-[2.5rem]">
                        {title}
                      </h3>

                      <div className="flex items-center gap-3 mt-3 text-xs text-gray-400 dark:text-gray-500">
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3 w-3" />
                          {path.courses_count} {t({ ru: 'курсов', tj: 'курсҳо' }, lang)}
                        </span>
                        {path.estimated_days > 0 && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {path.estimated_days} {t({ ru: 'дн.', tj: 'рӯз' }, lang)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
