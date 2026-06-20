'use client'

import { use, useState, useEffect } from 'react'
import {
  useLearningPath,
  useSelfEnrollLearningPath,
  useCompleteLearningPathCourse,
} from '@/lib/hooks/useLearningPaths'
import { useMyEnrollments } from '@/lib/hooks/useEnrollments'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { formatDate } from '@/lib/utils/format'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ArrowLeft, GraduationCap, BookOpen, Clock,
  CheckCircle, Lock, ArrowRight, Calendar,
  AlertTriangle, Star, Route, Sparkles,
  Trophy, Play, Target, MoreHorizontal,
  LogIn,
  Loader2,
} from 'lucide-react'
import Link from 'next/link'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'

export default function LearningPathDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const pathId = Number(id)
  const { lang } = useLang()
  const [mounted, setMounted] = useState(false)
  const [completingCourseId, setCompletingCourseId] = useState<number | null>(null)
  useEffect(() => { setMounted(true) }, [])

  const { data: path, isLoading } = useLearningPath(pathId)
  const { data: enrollments } = useMyEnrollments()
  const enrollMutation = useSelfEnrollLearningPath()
  const completeCourseMutation = useCompleteLearningPathCourse()

  const myEnrollment = enrollments?.find(e => e.learning_path_id === pathId)
  const progressPercent = myEnrollment?.progress_percent ?? 0
  const completedCourses = myEnrollment?.completed_courses ?? 0
  const totalCourses = myEnrollment?.total_courses ?? path?.items?.length ?? 0
  const isEnrolled = !!myEnrollment
  const isCompleted = myEnrollment?.status === 'completed'
  const isOverdue = myEnrollment?.is_overdue ?? false

  const handleEnroll = async () => {
    try {
      await enrollMutation.mutateAsync(pathId)
      toast.success(t({
        ru: 'Вы записаны на траекторию',
        tj: 'Шумо ба таълимот сабт шудед',
      }, lang))
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail
        ?? t({
          ru: 'Не удалось записаться на траекторию',
          tj: 'Сабт ба таълимот иҷро нашуд',
        }, lang)
      )
    }
  }

  const handleCompleteCourse = async (courseId: number) => {
    if (!isEnrolled) {
      toast.error(t({
        ru: 'Сначала запишитесь на траекторию',
        tj: 'Аввал ба таълимот сабт шавед',
      }, lang))
      return
    }

    setCompletingCourseId(courseId)
    try {
      const response = await completeCourseMutation.mutateAsync({ pathId, courseId })
      toast.success(response.message)
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail
        ?? t({
          ru: 'Не удалось отметить курс как выполненный',
          tj: 'Курс ҳамчун анҷомёфта қайд карда нашуд',
        }, lang)
      )
    } finally {
      setCompletingCourseId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-56 rounded-2xl" />
        <div className="space-y-3">
          {Array(4).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  if (!path) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <div className="w-20 h-20 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
          <GraduationCap className="h-10 w-10 text-gray-300 dark:text-gray-600" />
        </div>
        <p className="font-semibold text-gray-500 dark:text-gray-400">
          {t({ ru: 'Траектория не найдена', tj: 'Таълимот ёфт нашуд' }, lang)}
        </p>
        <Link href="/learning-paths" className="mt-4 inline-block">
          <Button variant="outline" size="sm" className="rounded-xl border-white dark:border-gray-700 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all duration-300">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {t({ ru: 'К траекториям', tj: 'Ба таълимотҳо' }, lang)}
          </Button>
        </Link>
      </div>
    )
  }

  const title = t({ ru: path.title_ru, tj: path.title_tj }, lang)
  const description = t({ ru: path.description_ru ?? '', tj: path.description_tj }, lang)

  const sortedItems = path.items
    ? [...path.items].sort((a, b) => a.sort_order - b.sort_order)
    : []

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* Back link */}
      <div className={`transition-all duration-600 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <Link
          href="/learning-paths"
          className="group inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors duration-300"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform duration-300" />
          {t({ ru: 'Назад к траекториям', tj: 'Бозгашт ба таълимотҳо' }, lang)}
        </Link>
      </div>

      {/* Header card */}
      <div className={`transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
          {/* Cover / Gradient header */}
          {path.cover_url ? (
            <div className="relative h-48 md:h-56 overflow-hidden">
              <img src={path.cover_url} alt={title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <h1 className="text-2xl md:text-3xl font-bold text-white drop-shadow-lg">{title}</h1>
              </div>
            </div>
          ) : (
            <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-green-500 to-teal-500 p-6 md:p-8 text-white">
              <div className="absolute top-0 right-0 w-60 h-60 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
              <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />
              <div className="relative z-10 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <Route className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-green-100/80 text-xs font-medium flex items-center gap-1 mb-1">
                    <Sparkles className="h-3 w-3" /> {t({ ru: 'Траектория обучения', tj: 'Таълимот' }, lang)}
                  </p>
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{title}</h1>
                </div>
              </div>
            </div>
          )}

          {/* Content */}
          <div className="p-6 space-y-5">
            {/* Badges */}
            <div className="flex items-center gap-2 flex-wrap">
              {path.is_mandatory && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                  <Star className="h-3 w-3" />
                  {t({ ru: 'Обязательная', tj: 'Ҳатмӣ' }, lang)}
                </span>
              )}
              {isOverdue && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                  <AlertTriangle className="h-3 w-3" />
                  {t({ ru: 'Просрочено', tj: 'Мӯҳлаташ гузашт' }, lang)}
                </span>
              )}
              {isCompleted && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                  <Trophy className="h-3 w-3" />
                  {t({ ru: 'Завершено', tj: 'Анҷомёфта' }, lang)}
                </span>
              )}
              {path.is_sequential && (
                <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                  <Lock className="h-3 w-3" />
                  {t({ ru: 'Последовательная', tj: 'Пайдарпай' }, lang)}
                </span>
              )}
            </div>

            {/* Description */}
            {description && (
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                {description}
              </p>
            )}

            {/* Stats pills */}
            <div className="flex items-center gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 px-3 py-1.5 rounded-lg">
                <BookOpen className="h-4 w-4 text-emerald-500" />
                {totalCourses} {t({ ru: 'курсов', tj: 'курсҳо' }, lang)}
              </span>
              {path.estimated_days > 0 && (
                <span className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 px-3 py-1.5 rounded-lg">
                  <Clock className="h-4 w-4 text-emerald-500" />
                  {path.estimated_days} {t({ ru: 'дн.', tj: 'рӯз' }, lang)}
                </span>
              )}
              {myEnrollment?.deadline_at && (
                <span className={`inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg ${
                  isOverdue
                    ? 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400'
                    : 'text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50'
                }`}>
                  <Calendar className="h-4 w-4" />
                  {t({ ru: 'Дедлайн:', tj: 'Мӯҳлат:' }, lang)} {formatDate(myEnrollment.deadline_at)}
                </span>
              )}
            </div>

            {/* Enroll button */}
            {!isEnrolled && (
              <Button
                disabled={enrollMutation.isPending}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all duration-300 gap-2"
                onClick={handleEnroll}
              >
                {enrollMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                {enrollMutation.isPending
                  ? t({ ru: 'Записываем...', tj: 'Сабт шуда истодааст...' }, lang)
                  : t({ ru: 'Записаться на траекторию', tj: 'Ба таълимот сабт шавед' }, lang)}
              </Button>
            )}

            {/* Progress bar */}
            {isEnrolled && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">
                    {t({ ru: 'Общий прогресс', tj: 'Пешрафти умумӣ' }, lang)}
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {completedCourses}/{totalCourses} &middot; {Math.round(progressPercent)}%
                  </span>
                </div>
                <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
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
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Course list */}
      <div className={`space-y-3 transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest px-1 flex items-center gap-2">
          <Target className="h-4 w-4" />
          {t({ ru: 'Курсы в траектории', tj: 'Курсҳо дар таълимот' }, lang)}
        </h2>

        {sortedItems.length === 0 ? (
          <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="h-8 w-8 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="text-gray-400 font-medium">
              {t({ ru: 'Курсы ещё не добавлены', tj: 'Курсҳо ҳанӯз илова нашудаанд' }, lang)}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedItems.map((item, idx) => {
              const courseTitle = t({
                ru: item.course_title_ru ?? `Course #${item.course_id}`,
                tj: item.course_title_tj,
              }, lang)

              const isDone = isEnrolled && idx < completedCourses
              const isNext = isEnrolled && !isCompleted && idx === completedCourses
              const isLocked = isEnrolled && path.is_sequential && idx > completedCourses
              const isCompletingThisCourse = completeCourseMutation.isPending && completingCourseId === item.course_id
              const canCompleteCourse = isEnrolled && !isLocked && !isDone

              return (
                <DropdownMenu key={item.id}>
                  <DropdownMenuTrigger asChild disabled={isLocked}>
                    <div
                      className={`group rounded-2xl border-2 bg-white dark:bg-gray-900 shadow-sm overflow-hidden transition-all duration-400 animate-in fade-in slide-in-from-bottom-2 ${
                        isNext
                          ? 'border-emerald-300 dark:border-emerald-700 shadow-md shadow-emerald-500/10 hover:shadow-xl hover:-translate-y-0.5 cursor-pointer'
                          : isLocked
                            ? 'opacity-50 border-gray-200 dark:border-gray-800 cursor-not-allowed'
                            : isDone
                              ? 'border-emerald-100 dark:border-emerald-900/30 hover:shadow-md hover:-translate-y-0.5 cursor-pointer'
                              : 'border-white dark:border-gray-800 hover:border-emerald-200 dark:hover:border-emerald-800 hover:shadow-md hover:-translate-y-0.5 cursor-pointer'
                      }`}
                      style={{ animationDelay: `${idx * 60}ms`, animationFillMode: 'both' }}
                    >
                      <div className="p-4 flex items-center gap-4">
                        {/* Step number */}
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold transition-transform duration-300 ${
                          !isLocked ? 'group-hover:scale-110' : ''
                        } ${
                          isDone
                            ? 'bg-emerald-100 dark:bg-emerald-900/30'
                            : isNext
                              ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/30'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                        }`}>
                          {isDone ? (
                            <CheckCircle className="h-5 w-5 text-emerald-500" />
                          ) : isLocked ? (
                            <Lock className="h-4 w-4" />
                          ) : (
                            idx + 1
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={`text-sm font-medium truncate transition-colors duration-300 ${
                              isDone
                                ? 'text-gray-400 line-through'
                                : isNext
                                  ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                                  : 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                            }`}>
                              {courseTitle}
                            </p>
                            {item.is_required && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400">
                                {t({ ru: 'Обязат.', tj: 'Ҳатмӣ' }, lang)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                            {item.course_estimated_minutes > 0 && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {item.course_estimated_minutes} {t({ ru: 'мин', tj: 'дақ' }, lang)}
                              </span>
                            )}
                            {isDone && (
                              <span className="text-emerald-500 font-medium">
                                {t({ ru: 'Пройден', tj: 'Гузашта' }, lang)}
                              </span>
                            )}
                            {isNext && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                                <Play className="h-3 w-3" />
                                {t({ ru: 'Текущий', tj: 'Ҷорӣ' }, lang)}
                              </span>
                            )}
                            {isLocked && (
                              <span className="text-gray-400">
                                {t({ ru: 'Заблокирован', tj: 'Баста шудааст' }, lang)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Right indicator */}
                        {isDone ? (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 flex-shrink-0">
                            100%
                          </span>
                        ) : isNext ? (
                          <MoreHorizontal className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                        ) : !isLocked ? (
                          <MoreHorizontal className="h-5 w-5 text-gray-200 dark:text-gray-700 flex-shrink-0 group-hover:text-emerald-500 transition-all duration-300" />
                        ) : null}
                      </div>
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link href={`/courses/${item.course_id}`} className="flex items-center gap-2 cursor-pointer">
                        <ArrowRight className="h-4 w-4" />
                        {t({ ru: 'Перейти к курсу', tj: 'Ба курс гузаред' }, lang)}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={!canCompleteCourse || completeCourseMutation.isPending}
                      onClick={() => handleCompleteCourse(item.course_id)}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      {isCompletingThisCourse ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle className="h-4 w-4" />
                      )}
                      {isCompletingThisCourse
                        ? t({ ru: 'Отмечаем...', tj: 'Қайд шуда истодааст...' }, lang)
                        : t({ ru: 'Отметить как выполненное', tj: 'Ҳамчун анҷомёфта қайд кунед' }, lang)}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
