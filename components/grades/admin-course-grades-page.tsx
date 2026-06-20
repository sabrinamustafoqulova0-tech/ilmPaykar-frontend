'use client'

import Link from 'next/link'
import { type ElementType, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Layers,
  ListChecks,
  Package,
  Search,
  Sparkles,
  Trophy,
  Users,
  Video,
  X,
} from 'lucide-react'

import { useLang } from '@/app/providers'
import {
  EmptyState,
  ScoreBadge,
  StatusBadge,
  formatGradeDate,
} from '@/components/grades/gradebook-ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useCourse } from '@/lib/hooks/useCourses'
import { useCourseGradebook, useCourseLeaderboard } from '@/lib/hooks/useGrades'
import { CourseStatus, CourseType } from '@/lib/types/course'
import { cn } from '@/lib/utils'
import { t } from '@/lib/utils/locale'

type Scope = 'global' | 'store'
type Period = 'daily' | 'weekly' | 'monthly' | 'all_time'
type SortBy = 'recent' | 'score' | 'progress'

const STATUS_COLORS: Record<CourseStatus, string> = {
  published: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60 dark:bg-emerald-900/30 dark:text-emerald-400 dark:ring-emerald-800',
  draft: 'bg-slate-50 text-slate-500 ring-1 ring-slate-200/60 dark:bg-slate-800/60 dark:text-slate-400 dark:ring-slate-700',
  archived: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/60 dark:bg-amber-900/30 dark:text-amber-400 dark:ring-amber-800',
}

const STATUS_DOT: Record<CourseStatus, string> = {
  published: 'bg-emerald-500',
  draft: 'bg-slate-400',
  archived: 'bg-amber-500',
}

const STATUS_LABELS: Record<CourseStatus, { ru: string; tj: string }> = {
  published: { ru: 'Опубликован', tj: 'Нашр шудааст' },
  draft: { ru: 'Черновик', tj: 'Черновик' },
  archived: { ru: 'Архив', tj: 'Бойгонӣ' },
}

const TYPE_LABELS: Record<CourseType, { ru: string; tj: string }> = {
  standard: { ru: 'Стандарт', tj: 'Стандарт' },
  scorm: { ru: 'SCORM', tj: 'SCORM' },
  video: { ru: 'Видео', tj: 'Видео' },
}

const TYPE_ICONS: Record<CourseType, ElementType> = {
  standard: FileText,
  scorm: Package,
  video: Video,
}

const TYPE_COLORS: Record<CourseType, string> = {
  standard: 'bg-blue-50 text-blue-600 ring-1 ring-blue-200/50 dark:bg-blue-900/20 dark:text-blue-400 dark:ring-blue-800',
  scorm: 'bg-violet-50 text-violet-600 ring-1 ring-violet-200/50 dark:bg-violet-900/20 dark:text-violet-400 dark:ring-violet-800',
  video: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/50 dark:bg-rose-900/20 dark:text-rose-400 dark:ring-rose-800',
}

const PERIOD_LABELS: Record<Period, { ru: string; tj: string }> = {
  daily: { ru: 'Сегодня', tj: 'Имрӯз' },
  weekly: { ru: 'Неделя', tj: 'Ҳафта' },
  monthly: { ru: 'Месяц', tj: 'Моҳ' },
  all_time: { ru: 'Всё время', tj: 'Ҳамаи вақт' },
}

const PARTICIPANT_STATUS_LABELS: Record<string, { ru: string; tj: string }> = {
  completed: { ru: 'Завершён', tj: 'Анҷом ёфт' },
  in_progress: { ru: 'В процессе', tj: 'Дар ҷараён' },
  failed: { ru: 'Не пройден', tj: 'Нагузашт' },
  not_started: { ru: 'Не начат', tj: 'Оғоз нашудааст' },
}

const LABELS = {
  back: { ru: 'Назад к курсам', tj: 'Бозгашт ба курсҳо' },
  page_title: { ru: 'Журнал курса', tj: 'Журнали курс' },
  subtitle: { ru: 'Подробная ведомость, рейтинг и экспорт по выбранному курсу.', tj: 'Ведомости муфассал, рейтинг ва содирот барои курси интихобшуда.' },
  learners_in_journal: { ru: 'учеников в журнале', tj: 'донишомӯз дар журнал' },
  export_csv: { ru: 'Выгрузить CSV', tj: 'CSV боргирӣ' },
  leaderboard_page: { ru: 'Полный рейтинг', tj: 'Рейтинги пурра' },
  learners: { ru: 'Учеников', tj: 'Донишомӯзон' },
  average: { ru: 'Средний балл', tj: 'Холи миёна' },
  passed: { ru: 'Завершили', tj: 'Анҷом доданд' },
  items: { ru: 'Проверено элементов', tj: 'Элементҳои санҷидашуда' },
  course_overview: { ru: 'Карточка курса', tj: 'Корти курс' },
  course_overview_desc: { ru: 'Тот же курс, но теперь в формате журнала оценок и рейтинга.', tj: 'Ҳамин курс, вале ҳоло дар формати журнали баҳо ва рейтинг.' },
  no_description: { ru: 'Описание курса пока не заполнено.', tj: 'Тавсифи курс ҳоло пур карда нашудааст.' },
  modules: { ru: 'Модули', tj: 'Модулҳо' },
  duration: { ru: 'Длительность', tj: 'Давомнокӣ' },
  minutes_short: { ru: 'мин', tj: 'дақ' },
  threshold: { ru: 'Порог завершения', tj: 'Ҳадди анҷом' },
  updated: { ru: 'Обновлён', tj: 'Навсозӣ шуд' },
  category: { ru: 'Категория', tj: 'Категория' },
  author: { ru: 'Автор', tj: 'Муаллиф' },
  version: { ru: 'Версия', tj: 'Версия' },
  progress: { ru: 'Прогресс', tj: 'Пешрафт' },
  score: { ru: 'Оценка', tj: 'Баҳо' },
  status: { ru: 'Статус', tj: 'Ҳолат' },
  learner: { ru: 'Ученик', tj: 'Донишомӯз' },
  store: { ru: 'Магазин', tj: 'Мағоза' },
  checked: { ru: 'Проверено', tj: 'Санҷида шуд' },
  last_graded: { ru: 'Последняя оценка', tj: 'Баҳои охирин' },
  gradebook: { ru: 'Подробная ведомость', tj: 'Ведомости муфассал' },
  gradebook_desc: { ru: 'Поиск, сортировка и быстрый переход к карточке ученика.', tj: 'Ҷустуҷӯ, тартибдиҳӣ ва гузариши зуд ба корти донишомӯз.' },
  search: { ru: 'Поиск по ученику или магазину', tj: 'Ҷустуҷӯ аз рӯи донишомӯз ё мағоза' },
  sort: { ru: 'Сортировка', tj: 'Тартибдиҳӣ' },
  sort_recent: { ru: 'Сначала последние', tj: 'Аввал охиринҳо' },
  sort_score: { ru: 'По баллу', tj: 'Аз рӯи хол' },
  sort_progress: { ru: 'По прогрессу', tj: 'Аз рӯи пешрафт' },
  results: { ru: 'результатов', tj: 'натиҷа' },
  leaderboard: { ru: 'Лидеры курса', tj: 'Пешсафони курс' },
  leaderboard_desc: { ru: 'Рейтинг по среднему баллу в рамках выбранного курса.', tj: 'Рейтинг аз рӯи холи миёна дар доираи курси интихобшуда.' },
  scope: { ru: 'Охват', tj: 'Ҳудуд' },
  scope_global: { ru: 'Глобально', tj: 'Умумӣ' },
  scope_store: { ru: 'По магазину', tj: 'Аз рӯи мағоза' },
  period: { ru: 'Период', tj: 'Давра' },
  rank: { ru: 'Место', tj: 'Ҷой' },
  open: { ru: 'Открыть', tj: 'Кушодан' },
  no_rows: { ru: 'Для этого курса пока нет данных по оценкам', tj: 'Барои ин курс ҳоло маълумоти баҳо нест' },
  no_rows_desc: { ru: 'Строки появятся после первых вычисленных оценок.', tj: 'Сатрҳо пас аз баҳоҳои аввалини ҳисобшуда пайдо мешаванд.' },
  no_leaderboard: { ru: 'Рейтинг пока пуст', tj: 'Рейтинг ҳоло холӣ аст' },
  no_leaderboard_desc: { ru: 'Когда по курсу появятся оценки, рейтинг заполнится.', tj: 'Вақте ки барои курс баҳоҳо пайдо мешаванд, рейтинг пур мешавад.' },
}

function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0)
  const prev = useRef(0)

  useEffect(() => {
    const from = prev.current
    const to = value

    if (from === to) {
      setDisplay(to)
      return
    }

    prev.current = to
    const start = performance.now()

    const animate = (now: number) => {
      const progress = Math.min((now - start) / 500, 1)
      setDisplay(Math.round(from + (to - from) * (1 - Math.pow(1 - progress, 3))))
      if (progress < 1) requestAnimationFrame(animate)
    }

    requestAnimationFrame(animate)
  }, [value])

  return <span className={className}>{display}</span>
}

function StatCard({
  label,
  value,
  icon: Icon,
  gradient,
  delay,
}: {
  label: string
  value: number | string
  icon: ElementType
  gradient: string
  delay: number
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-700 dark:border-gray-700/60 dark:bg-gray-800/80',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
      )}
    >
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-[0.06]" style={{ background: gradient }} />
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl shadow-lg" style={{ background: gradient }}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div>
          {typeof value === 'number' ? (
            <AnimatedNumber value={value} className="tabular-nums text-2xl font-bold text-gray-800 dark:text-white" />
          ) : (
            <span className="tabular-nums text-2xl font-bold text-gray-800 dark:text-white">{value}</span>
          )}
          <p className="mt-0.5 text-xs text-gray-400">{label}</p>
        </div>
      </div>
    </div>
  )
}

function statusTone(status: string) {
  if (status === 'completed') return 'emerald' as const
  if (status === 'in_progress') return 'sky' as const
  if (status === 'failed') return 'rose' as const
  return 'slate' as const
}

function statusLabel(status: string, lang: 'ru' | 'tj') {
  const label = PARTICIPANT_STATUS_LABELS[status]
  if (label) return t(label, lang)
  return status.replaceAll('_', ' ')
}

function exportCsv(filename: string, headers: string[], rows: Array<Array<string | number | null>>) {
  const escapeCell = (value: string | number | null) => {
    const normalized = value === null ? '' : String(value)
    return `"${normalized.replace(/"/g, '""')}"`
  }

  const csv = '\uFEFF' + [headers, ...rows].map(row => row.map(escapeCell).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function leaderboardRankClasses(rank: number) {
  if (rank === 1) return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70 dark:bg-amber-900/20 dark:text-amber-300 dark:ring-amber-800'
  if (rank === 2) return 'bg-slate-100 text-slate-700 ring-1 ring-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
  if (rank === 3) return 'bg-orange-50 text-orange-700 ring-1 ring-orange-200/70 dark:bg-orange-900/20 dark:text-orange-300 dark:ring-orange-800'
  return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-900/20 dark:text-emerald-300 dark:ring-emerald-800'
}

export function AdminCourseGradesPage() {
  const params = useParams<{ id: string }>()
  const rawCourseId = Number(params.id)
  const courseId = Number.isFinite(rawCourseId) && rawCourseId > 0 ? rawCourseId : 0
  const { lang } = useLang()
  const locale = lang === 'tj' ? 'tg-TJ' : 'ru-RU'

  const [mounted, setMounted] = useState(false)
  const [scope, setScope] = useState<Scope>('global')
  const [period, setPeriod] = useState<Period>('all_time')
  const [sortBy, setSortBy] = useState<SortBy>('score')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  const { data: course, isLoading: courseLoading } = useCourse(courseId)
  const { data: gradebookRows, isLoading: gradebookLoading } = useCourseGradebook(courseId, { limit: 500 })
  const { data: leaderboard, isLoading: leaderboardLoading } = useCourseLeaderboard(courseId, { scope, period, limit: 10 })

  const courseTitle = course ? (lang === 'tj' ? course.title_tj : course.title_ru) : `#${params.id}`
  const courseDescription = course
    ? t(
        {
          ru: course.short_description_ru ?? course.description_ru ?? LABELS.no_description.ru,
          tj: course.short_description_tj ?? course.description_tj ?? course.description_ru ?? LABELS.no_description.tj,
        },
        lang,
      )
    : t(LABELS.subtitle, lang)
  const CourseTypeIcon = course ? TYPE_ICONS[course.course_type] : BookOpen

  const filteredRows = useMemo(() => {
    const baseRows = [...(gradebookRows ?? [])]
    const term = search.trim().toLowerCase()
    const visibleRows = term
      ? baseRows.filter(row => `${row.user_name} ${row.store_name ?? ''}`.toLowerCase().includes(term))
      : baseRows

    visibleRows.sort((a, b) => {
      if (sortBy === 'score') {
        const scoreDelta = (b.score ?? -1) - (a.score ?? -1)
        if (scoreDelta !== 0) return scoreDelta
        const progressDelta = b.progress_percent - a.progress_percent
        if (progressDelta !== 0) return progressDelta
        return b.graded_items_count - a.graded_items_count
      }

      if (sortBy === 'progress') {
        const progressDelta = b.progress_percent - a.progress_percent
        if (progressDelta !== 0) return progressDelta
        return (b.score ?? -1) - (a.score ?? -1)
      }

      const dateA = a.last_graded_at ? new Date(a.last_graded_at).getTime() : 0
      const dateB = b.last_graded_at ? new Date(b.last_graded_at).getTime() : 0
      if (dateB !== dateA) return dateB - dateA
      return a.user_name.localeCompare(b.user_name)
    })

    return visibleRows
  }, [gradebookRows, search, sortBy])

  const stats = useMemo(() => {
    const rows = gradebookRows ?? []
    const scoredRows = rows.filter(row => row.score !== null)
    const scoreSum = scoredRows.reduce((sum, row) => sum + (row.score ?? 0), 0)
    const avgScore = scoredRows.length > 0 ? Math.round((scoreSum / scoredRows.length) * 10) / 10 : null

    return {
      learners: rows.length,
      averageScore: avgScore,
      passed: rows.filter(row => row.status === 'completed').length,
      checkedItems: rows.reduce((sum, row) => sum + row.graded_items_count, 0),
    }
  }, [gradebookRows])

  const handleExport = () => {
    exportCsv(
      `course-gradebook-${courseId}.csv`,
      [
        t(LABELS.learner, lang),
        t(LABELS.store, lang),
        t(LABELS.progress, lang),
        t(LABELS.score, lang),
        t(LABELS.checked, lang),
        t(LABELS.status, lang),
        t(LABELS.last_graded, lang),
      ],
      filteredRows.map(row => [
        row.user_name,
        row.store_name ?? '—',
        `${row.progress_percent}%`,
        row.score ?? '—',
        row.graded_items_count,
        statusLabel(row.status, lang),
        formatGradeDate(row.last_graded_at, locale),
      ]),
    )
  }

  return (
    <div className="max-w-7xl space-y-6 pb-8">
      <div
        className={cn(
          'flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between transition-all duration-700',
          mounted ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0',
        )}
      >
        <div className="space-y-3">
          <Button asChild variant="ghost" size="sm" className="w-fit rounded-full px-3 text-gray-500 hover:bg-white hover:text-emerald-600 dark:hover:bg-gray-800/80 dark:hover:text-emerald-400">
            <Link href="/admin/grades">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t(LABELS.back, lang)}
            </Link>
          </Button>

          <div className="flex items-start gap-4">
            <div className="relative">
              <div className="flex h-13 w-13 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 shadow-xl shadow-emerald-500/25">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <div className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-400 dark:border-gray-900">
                <Sparkles className="h-2.5 w-2.5 text-white" />
              </div>
            </div>

            <div>
              <h1 className="bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 bg-clip-text text-2xl font-bold text-transparent dark:from-white dark:via-gray-200 dark:to-white">
                {courseLoading ? <Skeleton className="h-8 w-72 rounded-lg" /> : courseTitle}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-400">
                <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <span>{t(LABELS.page_title, lang)}</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-300">#{courseId}</span>
                </span>
                <span className="text-gray-300 dark:text-gray-600">•</span>
                <span>
                  <AnimatedNumber value={stats.learners} className="font-semibold text-gray-500 dark:text-gray-300" /> {t(LABELS.learners_in_journal, lang)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExport} disabled={!filteredRows.length} className="rounded-xl border-gray-200 bg-white shadow-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/80 dark:hover:bg-gray-800">
            <Download className="mr-2 h-4 w-4" />
            {t(LABELS.export_csv, lang)}
          </Button>
          <Link
            href={`/admin/grades/leaderboard?courseId=${courseId}`}
            className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-amber-500/25 transition-all duration-200 hover:from-amber-600 hover:to-orange-700 hover:shadow-amber-500/40 active:scale-[0.97]"
          >
            <Trophy className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-6" />
            {t(LABELS.leaderboard_page, lang)}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {gradebookLoading ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-28 rounded-2xl" />)
        ) : (
          <>
            <StatCard label={t(LABELS.learners, lang)} value={stats.learners} icon={Users} gradient="linear-gradient(135deg, #0ea5e9, #2563eb)" delay={100} />
            <StatCard
              label={t(LABELS.average, lang)}
              value={stats.averageScore === null ? '—' : `${stats.averageScore}%`}
              icon={GraduationCap}
              gradient="linear-gradient(135deg, #34d399, #059669)"
              delay={200}
            />
            <StatCard label={t(LABELS.passed, lang)} value={stats.passed} icon={CheckCircle2} gradient="linear-gradient(135deg, #fbbf24, #d97706)" delay={300} />
            <StatCard label={t(LABELS.items, lang)} value={stats.checkedItems} icon={ListChecks} gradient="linear-gradient(135deg, #8b5cf6, #7c3aed)" delay={400} />
          </>
        )}
      </div>

      <div
        className={cn(
          'overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-700 dark:border-gray-700/60 dark:bg-gray-800/80',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        )}
      >
        {courseLoading ? (
          <div className="grid gap-0 lg:grid-cols-[280px,1fr]">
            <Skeleton className="h-56 rounded-none lg:h-full" />
            <div className="space-y-4 p-5">
              <Skeleton className="h-5 w-24 rounded-lg" />
              <Skeleton className="h-7 w-2/3 rounded-lg" />
              <Skeleton className="h-4 w-full rounded-lg" />
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-20 rounded-xl" />)}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-0 lg:grid-cols-[280px,1fr]">
            <div className="relative h-56 overflow-hidden bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900 lg:h-full">
              {course?.cover_url ? (
                <img src={course.cover_url} alt={courseTitle} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <CourseTypeIcon className="h-16 w-16 text-gray-200 dark:text-gray-700" />
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />

              {course ? (
                <>
                  <div className="absolute left-4 top-4">
                    <span className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-semibold backdrop-blur-sm', STATUS_COLORS[course.status])}>
                      <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[course.status])} />
                      {t(STATUS_LABELS[course.status], lang)}
                    </span>
                  </div>
                  <div className="absolute right-4 top-4">
                    <span className={cn('inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold backdrop-blur-sm', TYPE_COLORS[course.course_type])}>
                      <CourseTypeIcon className="h-3 w-3" />
                      {t(TYPE_LABELS[course.course_type], lang)}
                    </span>
                  </div>
                </>
              ) : null}

              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-2 text-sm font-semibold text-white backdrop-blur-sm">
                <span>{t(LABELS.page_title, lang)}</span>
                <span className="font-mono tabular-nums text-white/80">#{courseId}</span>
              </div>
            </div>

            <div className="space-y-5 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                  {t(LABELS.version, lang)} {course?.version ?? '—'}
                </span>
                {course?.category_name ? (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                    {t(LABELS.category, lang)}: {course.category_name}
                  </span>
                ) : null}
                {course?.creator_name ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                    {t(LABELS.author, lang)}: {course.creator_name}
                  </span>
                ) : null}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">{t(LABELS.course_overview, lang)}</p>
                <p className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">{courseTitle}</p>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-500 dark:text-gray-400">{courseDescription}</p>
                <p className="mt-2 text-xs text-gray-400">{t(LABELS.course_overview_desc, lang)}</p>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl bg-gray-50/80 px-4 py-3 dark:bg-gray-900/60">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-gray-400">{t(LABELS.modules, lang)}</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white">
                    <Layers className="h-4 w-4 text-emerald-500" />
                    {course?.modules_count ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50/80 px-4 py-3 dark:bg-gray-900/60">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-gray-400">{t(LABELS.duration, lang)}</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white">
                    <Clock className="h-4 w-4 text-sky-500" />
                    {course?.estimated_minutes ?? 0} {t(LABELS.minutes_short, lang)}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50/80 px-4 py-3 dark:bg-gray-900/60">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-gray-400">{t(LABELS.threshold, lang)}</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white">
                    <CheckCircle2 className="h-4 w-4 text-amber-500" />
                    {course?.completion_threshold ?? 0}%
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50/80 px-4 py-3 dark:bg-gray-900/60">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-gray-400">{t(LABELS.updated, lang)}</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white">
                    <Sparkles className="h-4 w-4 text-violet-500" />
                    {formatGradeDate(course?.updated_at ?? null, locale)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        className={cn(
          'grid gap-6 transition-all duration-700 delay-150 xl:grid-cols-[minmax(0,1.15fr),380px]',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        )}
      >
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-700/60 dark:bg-gray-800/80">
          <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-5 dark:border-gray-700/70 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">{t(LABELS.gradebook, lang)}</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t(LABELS.gradebook_desc, lang)}</p>
            </div>
            <div className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
              {filteredRows.length} {t(LABELS.results, lang)}
            </div>
          </div>

          <div className="space-y-4 p-5">
            <div className="grid gap-3 lg:grid-cols-[1fr,220px]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  className="h-11 rounded-xl border-gray-200 bg-white pl-11 shadow-sm transition-shadow duration-200 hover:shadow-md focus-visible:ring-2 focus-visible:ring-emerald-400/30 dark:border-gray-700 dark:bg-gray-800/80"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder={t(LABELS.search, lang)}
                />
                {search ? (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <Select value={sortBy} onValueChange={value => setSortBy(value as SortBy)}>
                <SelectTrigger className="h-11 rounded-xl border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/80">
                  <SelectValue placeholder={t(LABELS.sort, lang)} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="score">{t(LABELS.sort_score, lang)}</SelectItem>
                  <SelectItem value="recent">{t(LABELS.sort_recent, lang)}</SelectItem>
                  <SelectItem value="progress">{t(LABELS.sort_progress, lang)}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {gradebookLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 7 }).map((_, index) => <Skeleton key={index} className="h-16 rounded-[18px]" />)}
              </div>
            ) : !filteredRows.length ? (
              <EmptyState title={t(LABELS.no_rows, lang)} description={t(LABELS.no_rows_desc, lang)} />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-gray-100 dark:border-gray-700/70">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 dark:bg-slate-900/40 dark:hover:bg-slate-900/40">
                      <TableHead>{t(LABELS.learner, lang)}</TableHead>
                      <TableHead>{t(LABELS.store, lang)}</TableHead>
                      <TableHead>{t(LABELS.progress, lang)}</TableHead>
                      <TableHead>{t(LABELS.score, lang)}</TableHead>
                      <TableHead>{t(LABELS.checked, lang)}</TableHead>
                      <TableHead>{t(LABELS.status, lang)}</TableHead>
                      <TableHead>{t(LABELS.last_graded, lang)}</TableHead>
                      <TableHead className="text-right">{t(LABELS.open, lang)}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRows.map(row => (
                      <TableRow key={row.user_id} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/10">
                        <TableCell className="font-medium text-gray-900 dark:text-white">{row.user_name}</TableCell>
                        <TableCell>{row.store_name ?? '—'}</TableCell>
                        <TableCell>{row.progress_percent}%</TableCell>
                        <TableCell><ScoreBadge score={row.score} /></TableCell>
                        <TableCell>{row.graded_items_count}</TableCell>
                        <TableCell><StatusBadge label={statusLabel(row.status, lang)} tone={statusTone(row.status)} /></TableCell>
                        <TableCell>{formatGradeDate(row.last_graded_at, locale)}</TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="ghost" size="sm" className="rounded-full">
                            <Link href={`/admin/grades/users/${row.user_id}?courseId=${courseId}`}>
                              {t(LABELS.open, lang)}
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-700/60 dark:bg-gray-800/80">
          <div className="border-b border-gray-100 px-5 py-5 dark:border-gray-700/70">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">{t(LABELS.leaderboard, lang)}</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t(LABELS.leaderboard_desc, lang)}</p>
          </div>

          <div className="space-y-4 p-5">
            <div className="grid gap-3">
              <Select value={scope} onValueChange={value => setScope(value as Scope)}>
                <SelectTrigger className="h-11 rounded-xl border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/80">
                  <SelectValue placeholder={t(LABELS.scope, lang)} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="global">{t(LABELS.scope_global, lang)}</SelectItem>
                  <SelectItem value="store">{t(LABELS.scope_store, lang)}</SelectItem>
                </SelectContent>
              </Select>

              <Select value={period} onValueChange={value => setPeriod(value as Period)}>
                <SelectTrigger className="h-11 rounded-xl border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/80">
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

            {leaderboardLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-20 rounded-2xl" />)}
              </div>
            ) : !leaderboard?.entries.length ? (
              <EmptyState title={t(LABELS.no_leaderboard, lang)} description={t(LABELS.no_leaderboard_desc, lang)} />
            ) : (
              <div className="space-y-3">
                {leaderboard.entries.map(entry => (
                  <div
                    key={entry.user_id}
                    className="rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-slate-50/70 p-4 shadow-sm dark:border-gray-700/70 dark:from-gray-900 dark:to-slate-900/60"
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn('flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-sm font-semibold', leaderboardRankClasses(entry.rank))}>
                        #{entry.rank}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{entry.user_name}</p>
                        <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{entry.store_name ?? '—'}</p>
                      </div>
                      <ScoreBadge score={entry.average_score} suffix="" />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
                      <span>{t(LABELS.checked, lang)}</span>
                      <span>{entry.graded_items_count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Button asChild variant="outline" className="w-full rounded-xl border-gray-200 bg-white shadow-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/80 dark:hover:bg-gray-800">
              <Link href={`/admin/grades/leaderboard?courseId=${courseId}`}>
                {t(LABELS.leaderboard_page, lang)}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminCourseGradesPage
