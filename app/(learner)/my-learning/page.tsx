'use client'

import { useState, useEffect } from 'react'
import { useMyCourseProgress, useMyPaths, useCourses } from '@/lib/hooks/useCourses'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { formatDate } from '@/lib/utils/format'
import {
  BookOpen, GraduationCap, Clock, CheckCircle2, Play, ArrowRight,
  Trophy, Target, Calendar, Layers, Flame, Sparkles, BookMarked
} from 'lucide-react'
import Link from 'next/link'

const L = {
  title:           { ru: 'Моё обучение', tj: 'Таълими ман' },
  subtitle:        { ru: 'Ваши курсы и траектории', tj: 'Курсҳо ва траекторияҳои шумо' },
  total_courses:   { ru: 'Всего курсов', tj: 'Ҳамагӣ курсҳо' },
  finished:        { ru: 'Завершено', tj: 'Анҷом ёфт' },
  avg_progress:    { ru: 'Ср. прогресс', tj: 'Миёнаи пешрафт' },
  courses_tab:     { ru: 'Курсы', tj: 'Курсҳо' },
  paths_tab:       { ru: 'Траектории', tj: 'Траекторияҳо' },
  in_progress:     { ru: 'В процессе', tj: 'Дар ҷараён' },
  completed_label: { ru: 'Завершено', tj: 'Анҷом ёфт' },
  modules:         { ru: 'модулей', tj: 'модулҳо' },
  points:          { ru: 'баллов', tj: 'балл' },
  courses_word:    { ru: 'курсов', tj: 'курсҳо' },
  assigned_at:     { ru: 'Назначена', tj: 'Таъин шуд' },
  overdue:         { ru: 'Просрочена', tj: 'Мӯҳлат гузашт' },
  days_left:       { ru: 'дн.', tj: 'р.' },
  deadline_at:     { ru: 'Дедлайн', tj: 'Мӯҳлат' },
  passed:          { ru: 'Пройдена', tj: 'Гузашта шуд' },
  empty_courses:   { ru: 'Вы ещё не начали ни один курс', tj: 'Шумо ҳоло ягон курсро оғоз накардаед' },
  empty_courses_d: { ru: 'Перейдите в каталог, чтобы начать обучение', tj: 'Барои оғози таълим ба каталог гузаред' },
  go_catalog:      { ru: 'Перейти к каталогу', tj: 'Ба каталог гузаред' },
  empty_paths:     { ru: 'Траектории не назначены', tj: 'Траекторияҳо таъин нашудаанд' },
  empty_paths_d:   { ru: 'Траектории обучения назначаются администратором', tj: 'Траекторияҳои таълимро администратор таъин мекунад' },
  remaining:       { ru: 'Осталось', tj: 'Монд' },
}

export default function MyLearningPage() {
  const { lang } = useLang()
  const [mounted, setMounted] = useState(false)
  const [tab, setTab] = useState('courses')

  useEffect(() => { setMounted(true) }, [])

  const { data: courseProgressList, isLoading: progressLoading } = useMyCourseProgress()
  const { data: paths, isLoading: pathsLoading } = useMyPaths()
  const { data: courseListData } = useCourses({ page_size: 100 })

  const getTitle = (courseId: number) => {
    const c = courseListData?.items?.find(item => item.id === courseId)
    if (c) return lang === 'tj' && c.title_tj ? c.title_tj : c.title_ru
    return `${t(L.courses_tab, lang)} #${courseId}`
  }

  const getCoverUrl = (courseId: number) => {
    const c = courseListData?.items?.find(item => item.id === courseId)
    return c?.cover_url || c?.thumbnail_url || null
  }

  const active = courseProgressList?.filter(p => !p.completed_at) ?? []
  const completed = courseProgressList?.filter(p => p.completed_at) ?? []
  const totalCourses = (courseProgressList?.length ?? 0)
  const totalCompleted = completed.length
  const avgProgress = totalCourses > 0
    ? Math.round(courseProgressList!.reduce((sum, p) => sum + p.progress_percent, 0) / totalCourses)
    : 0

  const formatTime = (seconds: number) => {
    if (!seconds || seconds <= 0) return null
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    if (h > 0) return `${h}ч ${m}м`
    return `${m}м`
  }

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className={`transition-all duration-600 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-600 p-6 text-white shadow-xl">
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <BookMarked className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">{t(L.title, lang)}</h1>
                <p className="text-white/70 text-sm">{t(L.subtitle, lang)}</p>
              </div>
            </div>

            {/* Mini stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Layers className="h-4 w-4 text-white/70" />
                  <span className="text-xs text-white/70">{t(L.total_courses, lang)}</span>
                </div>
                <p className="text-xl font-bold">{totalCourses}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Trophy className="h-4 w-4 text-white/70" />
                  <span className="text-xs text-white/70">{t(L.finished, lang)}</span>
                </div>
                <p className="text-xl font-bold">{totalCompleted}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Flame className="h-4 w-4 text-white/70" />
                  <span className="text-xs text-white/70">{t(L.avg_progress, lang)}</span>
                </div>
                <p className="text-xl font-bold">{avgProgress}%</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={`transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-gray-100/80 dark:bg-gray-800/80 backdrop-blur rounded-xl p-1 h-auto">
            <TabsTrigger value="courses" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-900 data-[state=active]:shadow-sm px-4 py-2 gap-2 transition-all">
              <BookOpen className="h-4 w-4" />
              <span>{t(L.courses_tab, lang)}</span>
              {totalCourses > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                  {totalCourses}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="paths" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-900 data-[state=active]:shadow-sm px-4 py-2 gap-2 transition-all">
              <GraduationCap className="h-4 w-4" />
              <span>{t(L.paths_tab, lang)}</span>
              {paths && paths.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300">
                  {paths.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Courses Tab */}
          <TabsContent value="courses" className="mt-5">
            {progressLoading ? (
              <div className="space-y-3">
                {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
              </div>
            ) : !courseProgressList || courseProgressList.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-12 w-12" />}
                title={t(L.empty_courses, lang)}
                description={t(L.empty_courses_d, lang)}
                link={{ href: '/courses', label: t(L.go_catalog, lang) }}
              />
            ) : (
              <div className="space-y-6">
                {/* Active courses */}
                {active.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                        <Play className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                      </div>
                      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">{t(L.in_progress, lang)}</h2>
                      <span className="text-xs text-gray-400">({active.length})</span>
                    </div>
                    <div className="space-y-2">
                      {active.map((p, i) => (
                        <Link key={p.id} href={`/courses/${p.course_id}`}>
                          <div
                            className="group relative rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 hover:shadow-lg hover:border-indigo-200 dark:hover:border-indigo-800 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer animate-in fade-in slide-in-from-bottom-2"
                            style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                          >
                            <div className="flex items-center gap-4">
                              {/* Course icon/cover */}
                              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/40 dark:to-blue-900/40 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300 overflow-hidden">
                                {getCoverUrl(p.course_id) ? (
                                  <img src={getCoverUrl(p.course_id)!} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <BookOpen className="h-6 w-6 text-indigo-500" />
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1.5">
                                  <p className="font-semibold text-sm truncate">{getTitle(p.course_id)}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all duration-700 ease-out"
                                      style={{ width: `${p.progress_percent}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
                                    {Math.round(p.progress_percent)}%
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400">
                                  <span className="flex items-center gap-1">
                                    <Layers className="h-3 w-3" />
                                    {p.completed_modules}/{p.total_modules} {t(L.modules, lang)}
                                  </span>
                                  {p.time_spent_seconds > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      {formatTime(p.time_spent_seconds)}
                                    </span>
                                  )}
                                  {p.score !== null && p.score > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Target className="h-3 w-3" />
                                      {p.score} {t(L.points, lang)}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <ArrowRight className="h-4 w-4 text-gray-300 dark:text-gray-600 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all duration-300 shrink-0" />
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Completed courses */}
                {completed.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">{t(L.completed_label, lang)}</h2>
                      <span className="text-xs text-gray-400">({completed.length})</span>
                    </div>
                    <div className="space-y-2">
                      {completed.map((p, i) => (
                        <Link key={p.id} href={`/courses/${p.course_id}`}>
                          <div
                            className="group rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 hover:shadow-md transition-all duration-300 cursor-pointer animate-in fade-in slide-in-from-bottom-2"
                            style={{ animationDelay: `${(active.length + i) * 60}ms`, animationFillMode: 'both' }}
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/40 dark:to-teal-900/40 flex items-center justify-center shrink-0 overflow-hidden">
                                {getCoverUrl(p.course_id) ? (
                                  <img src={getCoverUrl(p.course_id)!} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm truncate mb-1">{getTitle(p.course_id)}</p>
                                <div className="flex items-center gap-3 text-xs text-gray-400">
                                  {p.completed_at && (
                                    <span className="flex items-center gap-1">
                                      <Calendar className="h-3 w-3" />
                                      {formatDate(p.completed_at)}
                                    </span>
                                  )}
                                  {p.time_spent_seconds > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      {formatTime(p.time_spent_seconds)}
                                    </span>
                                  )}
                                  {p.score !== null && p.score > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Target className="h-3 w-3" />
                                      {p.score} {t(L.points, lang)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <Badge className="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border-0 rounded-lg text-xs font-semibold px-2 py-1 shrink-0">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                100%
                              </Badge>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Paths Tab */}
          <TabsContent value="paths" className="mt-5">
            {pathsLoading ? (
              <div className="space-y-3">
                {Array(2).fill(0).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
              </div>
            ) : !paths || paths.length === 0 ? (
              <EmptyState
                icon={<GraduationCap className="h-12 w-12" />}
                title={t(L.empty_paths, lang)}
                description={t(L.empty_paths_d, lang)}
              />
            ) : (
              <div className="space-y-3">
                {paths.map((path, i) => {
                  const isComplete = path.progress_percent >= 100
                  const hasDeadline = !!path.deadline_at
                  const deadlineUrgent = hasDeadline && path.days_remaining !== null && path.days_remaining <= 3 && path.days_remaining >= 0

                  return (
                    <Link
                      key={path.id}
                      href={path.next_course_id ? `/courses/${path.next_course_id}` : `/learning-paths/${path.learning_path_id}`}
                    >
                      <div
                        className="group rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 animate-in fade-in slide-in-from-bottom-2 cursor-pointer"
                        style={{ animationDelay: `${i * 80}ms`, animationFillMode: 'both' }}
                      >
                        {/* Progress bar top accent */}
                        <div className="h-1 bg-gray-100 dark:bg-gray-800">
                          <div
                            className={`h-full rounded-r-full transition-all duration-1000 ease-out ${
                              isComplete
                                ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                                : 'bg-gradient-to-r from-purple-500 to-indigo-500'
                            }`}
                            style={{ width: `${path.progress_percent}%` }}
                          />
                        </div>

                        <div className="p-5">
                          <div className="flex items-start gap-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300 overflow-hidden ${
                              isComplete
                                ? 'bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30'
                                : 'bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30'
                            }`}>
                              {path.learning_path_cover_url ? (
                                <img src={path.learning_path_cover_url} alt="" className="w-full h-full object-cover" />
                              ) : isComplete ? (
                                <Trophy className="h-6 w-6 text-emerald-500" />
                              ) : (
                                <GraduationCap className="h-6 w-6 text-purple-500" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-bold text-base truncate">
                                  {t({ ru: path.learning_path_title_ru, tj: path.learning_path_title_tj }, lang)}
                                </h3>
                                {isComplete && (
                                  <Badge className="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border-0 rounded-lg text-[10px] font-bold px-1.5 py-0.5 shrink-0">
                                    {t(L.passed, lang)}
                                  </Badge>
                                )}
                              </div>

                              {/* Progress */}
                              <div className="flex items-center gap-3 mb-3">
                                <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-1000 ease-out ${
                                      isComplete
                                        ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                                        : 'bg-gradient-to-r from-purple-500 to-indigo-500'
                                    }`}
                                    style={{ width: `${path.progress_percent}%` }}
                                  />
                                </div>
                                <span className={`text-xs font-bold tabular-nums shrink-0 ${
                                  isComplete ? 'text-emerald-500' : 'text-purple-600 dark:text-purple-400'
                                }`}>
                                  {Math.round(path.progress_percent)}%
                                </span>
                              </div>

                              {/* Next course */}
                              {path.next_course_title && !isComplete && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 truncate">
                                  <ArrowRight className="h-3 w-3 inline mr-1" />
                                  {path.next_course_title}
                                </p>
                              )}

                              {/* Meta */}
                              <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                                <span className="flex items-center gap-1">
                                  <Layers className="h-3 w-3" />
                                  {path.completed_courses}/{path.total_courses} {t(L.courses_word, lang)}
                                </span>
                                {hasDeadline && (
                                  <span className={`flex items-center gap-1 ${
                                    path.is_overdue ? 'text-red-500 font-medium' : deadlineUrgent ? 'text-red-500 font-medium' : ''
                                  }`}>
                                    <Clock className="h-3 w-3" />
                                    {path.is_overdue
                                      ? t(L.overdue, lang)
                                      : deadlineUrgent
                                        ? `${t(L.remaining, lang)} ${path.days_remaining} ${t(L.days_left, lang)}`
                                        : `${t(L.deadline_at, lang)} ${formatDate(path.deadline_at)}`
                                    }
                                  </span>
                                )}
                              </div>
                            </div>

                            <ArrowRight className="h-4 w-4 text-gray-300 dark:text-gray-600 group-hover:text-purple-500 group-hover:translate-x-1 transition-all duration-300 shrink-0 mt-3" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function EmptyState({ icon, title, description, link }: {
  icon: React.ReactNode
  title: string
  description: string
  link?: { href: string; label: string }
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 animate-in fade-in duration-500">
      <div className="w-20 h-20 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mb-4 text-gray-300 dark:text-gray-600">
        {icon}
      </div>
      <p className="font-semibold text-gray-500 dark:text-gray-400 mb-1">{title}</p>
      <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">{description}</p>
      {link && (
        <Link href={link.href} className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors group">
          {link.label}
          <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}
    </div>
  )
}
