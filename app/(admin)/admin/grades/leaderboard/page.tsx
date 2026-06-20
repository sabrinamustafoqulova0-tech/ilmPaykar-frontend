'use client'

import Link from 'next/link'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, BarChart3, GraduationCap, Trophy } from 'lucide-react'

import { useLang } from '@/app/providers'
import { EmptyState, MetricCard, ScoreBadge, SectionHeading, SurfaceCard, formatGradeDate } from '@/components/grades/gradebook-ui'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useCourses } from '@/lib/hooks/useCourses'
import { useAcademicLeaderboard, useCourseLeaderboard } from '@/lib/hooks/useGrades'
import { t } from '@/lib/utils/locale'

type Scope = 'global' | 'store'
type Period = 'daily' | 'weekly' | 'monthly' | 'all_time'

const PERIOD_LABELS: Record<Period, { ru: string; tj: string }> = {
  daily: { ru: 'Сегодня', tj: 'Имрӯз' },
  weekly: { ru: 'Неделя', tj: 'Ҳафта' },
  monthly: { ru: 'Месяц', tj: 'Моҳ' },
  all_time: { ru: 'Всё время', tj: 'Ҳамаи вақт' },
}

const LABELS = {
  back: { ru: 'Назад к оценкам', tj: 'Бозгашт ба баҳоҳо' },
  title: { ru: 'Учебный рейтинг', tj: 'Рейтинги таълимӣ' },
  subtitle: { ru: 'Общий и курсный рейтинг по академическим результатам.', tj: 'Рейтинги умумӣ ва курсӣ аз рӯи натиҷаҳои таълимӣ.' },
  course_filter: { ru: 'Курс', tj: 'Курс' },
  all_courses: { ru: 'Все курсы', tj: 'Ҳамаи курсҳо' },
  scope: { ru: 'Охват', tj: 'Ҳудуд' },
  scope_global: { ru: 'Глобально', tj: 'Умумӣ' },
  scope_store: { ru: 'По магазину', tj: 'Аз рӯи мағоза' },
  period: { ru: 'Период', tj: 'Давра' },
  leaderboard: { ru: 'Таблица рейтинга', tj: 'Ҷадвали рейтинг' },
  leaderboard_desc: { ru: 'Единая таблица для выбранного режима и фильтров.', tj: 'Ҷадвали ягона барои реҷа ва филтрҳои интихобшуда.' },
  rank: { ru: 'Место', tj: 'Ҷой' },
  learner: { ru: 'Ученик', tj: 'Донишомӯз' },
  store: { ru: 'Магазин', tj: 'Мағоза' },
  score: { ru: 'Средний балл', tj: 'Холи миёна' },
  courses: { ru: 'Курсы', tj: 'Курсҳо' },
  graded_items: { ru: 'Оценённые элементы', tj: 'Унсурҳои баҳогузоришуда' },
  last_graded: { ru: 'Последняя оценка', tj: 'Баҳои охирин' },
  open: { ru: 'Открыть журнал', tj: 'Кушодани журнал' },
  no_rows: { ru: 'Для выбранных фильтров данных нет', tj: 'Барои филтрҳои интихобшуда маълумот нест' },
  no_rows_desc: { ru: 'Измените режим, курс или период.', tj: 'Реҷа, курс ё давраро иваз кунед.' },
  rows: { ru: 'Строк', tj: 'Сатрҳо' },
  leader_score: { ru: 'Лучший балл', tj: 'Беҳтарин хол' },
  mode: { ru: 'Режим', tj: 'Реҷа' },
  course_mode: { ru: 'Рейтинг курса', tj: 'Рейтинги курс' },
  global_mode: { ru: 'Общий рейтинг', tj: 'Рейтинги умумӣ' },
  open_course: { ru: 'Открыть курс', tj: 'Кушодани курс' },
}

function LeaderboardPageSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-56 rounded-lg" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 rounded-[26px]" />
        ))}
      </div>
      <Skeleton className="h-[520px] rounded-[30px]" />
    </div>
  )
}

function AdminGradesLeaderboardPageContent() {
  const { lang } = useLang()
  const locale = lang === 'tj' ? 'tg-TJ' : 'ru-RU'
  const searchParams = useSearchParams()
  const initialCourseId = searchParams.get('courseId')

  const [scope, setScope] = useState<Scope>('global')
  const [period, setPeriod] = useState<Period>('all_time')
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId && Number(initialCourseId) > 0 ? initialCourseId : 'all')

  useEffect(() => {
    const courseId = searchParams.get('courseId')
    if (courseId && Number(courseId) > 0) {
      setSelectedCourseId(courseId)
    }
  }, [searchParams])

  const { data: coursesResponse, isLoading: coursesLoading } = useCourses({ page: 1, page_size: 100 })
  const courses = coursesResponse?.items ?? []
  const numericCourseId = selectedCourseId !== 'all' ? Number(selectedCourseId) : null

  const globalLeaderboard = useAcademicLeaderboard({ scope, period, limit: 100 })
  const courseLeaderboard = useCourseLeaderboard(numericCourseId, { scope, period, limit: 100 })

  const isCourseMode = numericCourseId !== null
  const leaderboard = isCourseMode ? courseLeaderboard.data : globalLeaderboard.data
  const isLoading = isCourseMode ? courseLeaderboard.isLoading : globalLeaderboard.isLoading

  const selectedCourse = useMemo(
    () => courses.find(course => course.id === numericCourseId) ?? null,
    [courses, numericCourseId],
  )

  const leaderScore = leaderboard?.entries?.[0]?.average_score ?? null

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div className="space-y-2">
          <Button asChild variant="ghost" size="sm" className="w-fit rounded-full">
            <Link href="/admin/grades">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t(LABELS.back, lang)}
            </Link>
          </Button>
          <div className="rounded-[34px] border border-amber-100 bg-gradient-to-br from-[#fffaf2] via-white to-[#fdf3e7] p-6 shadow-[0_30px_90px_-40px_rgba(245,158,11,0.22)] dark:border-amber-900/30 dark:from-[#17130b] dark:via-[#101826] dark:to-[#18140d]">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xl shadow-amber-500/25">
                <BarChart3 className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-950 dark:text-white">{t(LABELS.title, lang)}</h1>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{t(LABELS.subtitle, lang)}</p>
              </div>
            </div>
          </div>
        </div>

        {numericCourseId ? (
          <Button asChild className="rounded-full">
            <Link href={`/admin/grades/${numericCourseId}`}>
              <GraduationCap className="mr-2 h-4 w-4" />
              {t(LABELS.open_course, lang)}
            </Link>
          </Button>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-36 rounded-[26px]" />)
        ) : (
          <>
            <MetricCard label={t(LABELS.rows, lang)} value={leaderboard?.entries.length ?? 0} icon={BarChart3} tone="amber" />
            <MetricCard label={t(LABELS.leader_score, lang)} value={leaderScore ?? '—'} icon={Trophy} tone="emerald" />
            <MetricCard label={t(LABELS.mode, lang)} value={isCourseMode ? t(LABELS.course_mode, lang) : t(LABELS.global_mode, lang)} icon={GraduationCap} tone="sky" />
            <MetricCard label={t(LABELS.course_filter, lang)} value={isCourseMode ? (selectedCourse ? (lang === 'tj' ? selectedCourse.title_tj : selectedCourse.title_ru) : `#${numericCourseId}`) : t(LABELS.all_courses, lang)} icon={BarChart3} tone="violet" />
          </>
        )}
      </div>

      <SurfaceCard>
        <SectionHeading
          title={t(LABELS.leaderboard, lang)}
          description={t(LABELS.leaderboard_desc, lang)}
        />
        <div className="space-y-4 p-6">
          <div className="grid gap-3 lg:grid-cols-3">
            <div>
              {coursesLoading ? (
                <Skeleton className="h-12 rounded-[18px]" />
              ) : (
                <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                  <SelectTrigger className="h-12 rounded-[18px]">
                    <SelectValue placeholder={t(LABELS.course_filter, lang)} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t(LABELS.all_courses, lang)}</SelectItem>
                    {courses.map(course => (
                      <SelectItem key={course.id} value={String(course.id)}>
                        {lang === 'tj' ? course.title_tj : course.title_ru}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <Select value={scope} onValueChange={value => setScope(value as Scope)}>
              <SelectTrigger className="h-12 rounded-[18px]">
                <SelectValue placeholder={t(LABELS.scope, lang)} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="global">{t(LABELS.scope_global, lang)}</SelectItem>
                <SelectItem value="store">{t(LABELS.scope_store, lang)}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={period} onValueChange={value => setPeriod(value as Period)}>
              <SelectTrigger className="h-12 rounded-[18px]">
                <SelectValue placeholder={t(LABELS.period, lang)} />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PERIOD_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {t(label, lang)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="h-16 rounded-[18px]" />)}
            </div>
          ) : !leaderboard?.entries.length ? (
            <EmptyState title={t(LABELS.no_rows, lang)} description={t(LABELS.no_rows_desc, lang)} />
          ) : (
            <div className="overflow-hidden rounded-[24px] border border-gray-100 dark:border-gray-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80 dark:bg-slate-900/40">
                    <TableHead>{t(LABELS.rank, lang)}</TableHead>
                    <TableHead>{t(LABELS.learner, lang)}</TableHead>
                    <TableHead>{t(LABELS.store, lang)}</TableHead>
                    <TableHead>{t(LABELS.score, lang)}</TableHead>
                    {!isCourseMode ? <TableHead>{t(LABELS.courses, lang)}</TableHead> : null}
                    <TableHead>{t(LABELS.graded_items, lang)}</TableHead>
                    <TableHead>{t(LABELS.last_graded, lang)}</TableHead>
                    {isCourseMode ? <TableHead className="text-right">{t(LABELS.open, lang)}</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaderboard.entries.map(entry => (
                    <TableRow key={`${selectedCourseId}-${entry.user_id}`} className="hover:bg-amber-50/40 dark:hover:bg-amber-950/10">
                      <TableCell className="font-semibold text-gray-900 dark:text-white">#{entry.rank}</TableCell>
                      <TableCell className="font-medium text-gray-900 dark:text-white">{entry.user_name}</TableCell>
                      <TableCell>{entry.store_name ?? '—'}</TableCell>
                      <TableCell><ScoreBadge score={entry.average_score} suffix="" /></TableCell>
                      {!isCourseMode ? <TableCell>{entry.completed_courses}</TableCell> : null}
                      <TableCell>{entry.graded_items_count}</TableCell>
                      <TableCell>{formatGradeDate(entry.last_graded_at, locale)}</TableCell>
                      {isCourseMode ? (
                        <TableCell className="text-right">
                          <Button asChild variant="ghost" size="sm" className="rounded-full">
                            <Link href={`/admin/grades/users/${entry.user_id}?courseId=${numericCourseId}`}>
                              {t(LABELS.open, lang)}
                            </Link>
                          </Button>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </SurfaceCard>
    </div>
  )
}

export default function AdminGradesLeaderboardPage() {
  return (
    <Suspense fallback={<LeaderboardPageSkeleton />}>
      <AdminGradesLeaderboardPageContent />
    </Suspense>
  )
}
