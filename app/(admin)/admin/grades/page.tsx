'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  FolderOpen,
  Layers,
  Package,
  Search,
  Sparkles,
  Trophy,
  Users,
  Video,
  X,
} from 'lucide-react'

import { useLang } from '@/app/providers'
import { ScoreBadge } from '@/components/grades/gradebook-ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useCourses } from '@/lib/hooks/useCourses'
import { useAcademicLeaderboard } from '@/lib/hooks/useGrades'
import { cn } from '@/lib/utils'
import { t } from '@/lib/utils/locale'
import { CourseListItem, CourseStatus, CourseType } from '@/lib/types/course'

type CourseFilter = 'all' | CourseStatus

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

const TYPE_ICONS: Record<CourseType, React.ElementType> = {
  standard: FileText,
  scorm: Package,
  video: Video,
}

const TYPE_COLORS: Record<CourseType, string> = {
  standard: 'bg-blue-50 text-blue-600 ring-1 ring-blue-200/50 dark:bg-blue-900/20 dark:text-blue-400 dark:ring-blue-800',
  scorm: 'bg-violet-50 text-violet-600 ring-1 ring-violet-200/50 dark:bg-violet-900/20 dark:text-violet-400 dark:ring-violet-800',
  video: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/50 dark:bg-rose-900/20 dark:text-rose-400 dark:ring-rose-800',
}

const LABELS = {
  title: { ru: 'Журнал оценок', tj: 'Журнали баҳоҳо' },
  subtitle: { ru: 'Открывайте курс и переходите в его gradebook, рейтинг и карточки учеников.', tj: 'Курсро кушоед ва ба gradebook, рейтинг ва корти донишомӯзони он гузаред.' },
  total_courses: { ru: 'Всего', tj: 'Ҳамагӣ' },
  published_courses: { ru: 'Опубликовано', tj: 'Нашр шудааст' },
  draft_courses: { ru: 'Черновики', tj: 'Черновикҳо' },
  archived_courses: { ru: 'Архив', tj: 'Бойгонӣ' },
  courses_on_platform: { ru: 'курсов на платформе', tj: 'курс дар платформа' },
  open_rating: { ru: 'Общий рейтинг', tj: 'Рейтинги умумӣ' },
  search: { ru: 'Поиск курсов для журнала...', tj: 'Ҷустуҷӯи курсҳо барои журнал...' },
  all_statuses: { ru: 'Все статусы', tj: 'Ҳама ҳолатҳо' },
  status: { ru: 'Статус', tj: 'Ҳолат' },
  no_courses: { ru: 'Курсы не найдены', tj: 'Курсҳо ёфт нашуданд' },
  no_courses_desc: { ru: 'Попробуйте изменить поиск или фильтр статуса.', tj: 'Ҷустуҷӯ ё филтри ҳолатро тағйир диҳед.' },
  reset_filters: { ru: 'Сбросить все', tj: 'Пок кардани ҳама' },
  leaderboard: { ru: 'Лучшие ученики', tj: 'Беҳтарин донишомӯзон' },
  leaderboard_desc: { ru: 'Глобальный рейтинг по среднему баллу по платформе.', tj: 'Рейтинги умумӣ аз рӯи холи миёна дар платформа.' },
  learner: { ru: 'Ученик', tj: 'Донишомӯз' },
  store: { ru: 'Магазин', tj: 'Мағоза' },
  score: { ru: 'Средний балл', tj: 'Холи миёна' },
  courses: { ru: 'Курсы', tj: 'Курсҳо' },
  card: { ru: 'Карточка', tj: 'Корт' },
  open_card: { ru: 'Открыть карточку', tj: 'Кушодани корт' },
  empty_rating: { ru: 'Рейтинг пока пуст', tj: 'Рейтинг ҳоло холӣ аст' },
  empty_rating_desc: { ru: 'Данные появятся после первых оценок и пересчётов.', tj: 'Маълумот пас аз баҳоҳои аввал ва бозҳисобҳо пайдо мешавад.' },
  completion: { ru: 'завершение', tj: 'анҷом' },
  learners: { ru: 'учеников', tj: 'донишомӯз' },
  modules_short: { ru: 'мод.', tj: 'мод.' },
  minutes_short: { ru: 'мин', tj: 'дақ' },
  journal: { ru: 'Открыть журнал', tj: 'Кушодани журнал' },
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
      const p = Math.min((now - start) / 500, 1)
      setDisplay(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))))
      if (p < 1) requestAnimationFrame(animate)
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
  value: number
  icon: React.ElementType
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
          <AnimatedNumber value={value} className="tabular-nums text-2xl font-bold text-gray-800 dark:text-white" />
          <p className="mt-0.5 text-xs text-gray-400">{label}</p>
        </div>
      </div>
    </div>
  )
}

function FilterChip({
  label,
  onRemove,
  color,
}: {
  label: string
  onRemove: () => void
  color: 'emerald' | 'blue'
}) {
  const colors = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400',
    blue: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  }

  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium animate-in fade-in zoom-in-90 duration-200', colors[color])}>
      {label}
      <button onClick={onRemove} className="rounded p-0.5 transition-colors hover:bg-black/5 dark:hover:bg-white/10">
        <X className="h-3 w-3" />
      </button>
    </span>
  )
}

function Pagination({
  page,
  total,
  pageSize,
  onChange,
}: {
  page: number
  total: number
  pageSize: number
  onChange: (page: number) => void
}) {
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null

  const getPages = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)

    const pages: Array<number | '...'> = []
    if (page <= 4) pages.push(1, 2, 3, 4, 5, '...', totalPages)
    else if (page >= totalPages - 3) pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
    else pages.push(1, '...', page - 1, page, page + 1, '...', totalPages)
    return pages
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-sm text-gray-400">
        <span className="font-medium text-gray-600 dark:text-gray-300">
          {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, total)}
        </span>{' '}
        из <span className="font-medium text-gray-600 dark:text-gray-300">{total}</span>
      </p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg text-sm transition-all duration-200',
            page === 1 ? 'cursor-not-allowed text-gray-300' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600',
          )}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {getPages().map((value, index) => value === '...' ? (
          <span key={`dots-${index}`} className="flex h-8 w-8 items-center justify-center text-sm text-gray-400">···</span>
        ) : (
          <button
            key={value}
            onClick={() => onChange(value)}
            className={cn(
              'h-8 w-8 rounded-lg text-sm font-medium transition-all duration-200',
              value === page ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600',
            )}
          >
            {value}
          </button>
        ))}

        <button
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg text-sm transition-all duration-200',
            page >= totalPages ? 'cursor-not-allowed text-gray-300' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600',
          )}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

function GradesCourseCard({
  course,
  lang,
  onClick,
  delay,
}: {
  course: CourseListItem
  lang: 'ru' | 'tj'
  onClick: () => void
  delay: number
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  const TypeIcon = TYPE_ICONS[course.course_type] ?? FileText
  const courseTitle = t({ ru: course.title_ru, tj: course.title_tj }, lang)
  const courseDescription = course.short_description_ru
    ?? (lang === 'tj' ? course.description_tj : course.description_ru)
    ?? course.description_ru
    ?? ''
  const completionRate = typeof course.completion_rate === 'number' ? `${Math.round(course.completion_rate)}%` : '—'

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative cursor-pointer overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-500 dark:border-gray-700/60 dark:bg-gray-800/80',
        'hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 dark:hover:border-emerald-800/60',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0',
      )}
    >
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900">
        {course.cover_url ? (
          <img src={course.cover_url} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <BookOpen className="h-12 w-12 text-gray-200 transition-transform duration-500 group-hover:rotate-3 group-hover:scale-110 dark:text-gray-700" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        <div className="absolute left-3 top-3">
          <span className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-semibold backdrop-blur-sm', STATUS_COLORS[course.status])}>
            <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[course.status])} />
            {t(STATUS_LABELS[course.status], lang)}
          </span>
        </div>

        <div className="absolute right-3 top-3">
          <span className={cn('inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold backdrop-blur-sm', TYPE_COLORS[course.course_type])}>
            <TypeIcon className="h-3 w-3" />
            {t(TYPE_LABELS[course.course_type], lang)}
          </span>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="min-w-0">
          <h3 className="truncate text-[14px] font-semibold leading-tight text-gray-900 transition-colors duration-200 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
            {courseTitle}
          </h3>
          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-gray-400">
            {courseDescription || t(LABELS.journal, lang)}
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <span className="flex items-center gap-1 text-[11px] text-gray-400">
            <Layers className="h-3 w-3" />
            {course.modules_count ?? 0} {t(LABELS.modules_short, lang)}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-gray-400">
            <Clock className="h-3 w-3" />
            {course.estimated_minutes ?? 0} {t(LABELS.minutes_short, lang)}
          </span>
          <span className="ml-auto font-mono text-[10px] tabular-nums text-gray-300 dark:text-gray-600">
            #{course.id}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-gray-50/80 px-3 py-2 dark:bg-gray-900/60">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-gray-400">{t(LABELS.completion, lang)}</p>
            <p className="mt-1 text-xs font-semibold text-gray-700 dark:text-gray-200">{completionRate}</p>
          </div>
          <div className="min-w-0 text-right">
            <p className="text-[10px] uppercase tracking-[0.16em] text-gray-400">{t(LABELS.learners, lang)}</p>
            <p className="mt-1 text-xs font-semibold text-gray-700 dark:text-gray-200">{course.enrolled_count ?? 0}</p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 right-4 -translate-x-2 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
        <ArrowRight className="h-4 w-4 text-emerald-500" />
      </div>
    </div>
  )
}

function CourseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white dark:border-gray-700/60 dark:bg-gray-800/80">
      <Skeleton className="h-36 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-5 w-3/4 rounded-lg" />
        <Skeleton className="h-3 w-full rounded-lg" />
        <div className="flex gap-3 pt-1">
          <Skeleton className="h-3 w-16 rounded-lg" />
          <Skeleton className="h-3 w-16 rounded-lg" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  )
}

export default function AdminGradesPage() {
  const router = useRouter()
  const { lang } = useLang()

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<CourseFilter>('all')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useCourses({
    page,
    page_size: 20,
    status_filter: status !== 'all' ? status : undefined,
    search: search || undefined,
  })
  const { data: leaderboard, isLoading: leaderboardLoading } = useAcademicLeaderboard({
    scope: 'global',
    period: 'all_time',
    limit: 8,
  })

  const courses = data?.items ?? []
  const total = data?.total ?? 0
  const published = courses.filter(course => course.status === 'published').length
  const drafts = courses.filter(course => course.status === 'draft').length
  const hasFilters = status !== 'all'

  const filterLabel = useMemo(() => {
    if (status === 'all') return null
    return `${t(LABELS.status, lang)}: ${t(STATUS_LABELS[status], lang)}`
  }, [lang, status])

  return (
    <div className="max-w-7xl space-y-6">
      <div
        className={cn(
          'flex items-center justify-between gap-4 transition-all duration-700',
          mounted ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0',
        )}
      >
        <div className="flex items-center gap-4">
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
              {t(LABELS.title, lang)}
            </h1>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-gray-400">
              <AnimatedNumber value={total} className="font-semibold text-gray-500 dark:text-gray-300" /> {t(LABELS.courses_on_platform, lang)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push('/admin/grades/leaderboard')}
            className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-amber-500/25 transition-all duration-200 hover:from-amber-600 hover:to-orange-700 hover:shadow-amber-500/40 active:scale-[0.97]"
          >
            <Trophy className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-6" />
            {t(LABELS.open_rating, lang)}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label={t(LABELS.total_courses, lang)} value={total} icon={BookOpen} gradient="linear-gradient(135deg, #64748b, #475569)" delay={100} />
        <StatCard label={t(LABELS.published_courses, lang)} value={published} icon={CheckCircle2} gradient="linear-gradient(135deg, #34d399, #059669)" delay={200} />
        <StatCard label={t(LABELS.draft_courses, lang)} value={drafts} icon={FolderOpen} gradient="linear-gradient(135deg, #fbbf24, #d97706)" delay={300} />
      </div>

      <div
        className={cn(
          'space-y-3 transition-all duration-500 delay-200',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        )}
      >
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder={t(LABELS.search, lang)}
              className="h-11 rounded-xl border-gray-200 bg-white pl-11 shadow-sm transition-shadow duration-200 hover:shadow-md focus-visible:ring-2 focus-visible:ring-emerald-400/30 dark:border-gray-700 dark:bg-gray-800/80"
              value={search}
              onChange={event => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
            {search && (
              <button
                onClick={() => {
                  setSearch('')
                  setPage(1)
                }}
                className="absolute right-3 top-1/2 rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select value={status} onValueChange={value => {
            setStatus(value as CourseFilter)
            setPage(1)
          }}>
            <SelectTrigger className="h-11 w-44 rounded-xl border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/80">
              <div className="flex items-center gap-2">
                <Eye className="h-3.5 w-3.5 text-gray-400" />
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">{t(LABELS.all_statuses, lang)}</SelectItem>
              {(Object.keys(STATUS_LABELS) as CourseStatus[]).map(value => (
                <SelectItem key={value} value={value}>
                  <span className="flex items-center gap-2">
                    <span className={cn('h-2 w-2 rounded-full', STATUS_DOT[value])} />
                    {t(STATUS_LABELS[value], lang)}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasFilters && filterLabel && (
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip label={filterLabel} onRemove={() => { setStatus('all'); setPage(1) }} color="emerald" />
            <button
              onClick={() => {
                setStatus('all')
                setPage(1)
              }}
              className="px-2 py-1 text-[11px] text-gray-400 transition-colors hover:text-red-500"
            >
              {t(LABELS.reset_filters, lang)}
            </button>
          </div>
        )}
      </div>

      <div
        className={cn(
          'transition-all duration-500 delay-300',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        )}
      >
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => <CourseCardSkeleton key={index} />)}
          </div>
        ) : !courses.length ? (
          <div className="flex flex-col items-center justify-center gap-4 py-20">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gray-100 dark:bg-gray-800">
              <BookOpen className="h-10 w-10 text-gray-300 dark:text-gray-600" />
            </div>
            <div className="text-center">
              <p className="font-medium text-gray-500 dark:text-gray-400">{t(LABELS.no_courses, lang)}</p>
              <p className="mt-1 text-xs text-gray-400">{t(LABELS.no_courses_desc, lang)}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((course, index) => (
              <GradesCourseCard
                key={course.id}
                course={course}
                lang={lang}
                onClick={() => router.push(`/admin/grades/${course.id}`)}
                delay={50 + index * 40}
              />
            ))}
          </div>
        )}
      </div>

      {total > 20 && (
        <Pagination page={page} total={total} pageSize={20} onChange={setPage} />
      )}

      <div
        className={cn(
          'overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-500 delay-400 dark:border-gray-700/60 dark:bg-gray-800/80',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-700/60">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">{t(LABELS.leaderboard, lang)}</h2>
            <p className="mt-1 text-xs text-gray-500">{t(LABELS.leaderboard_desc, lang)}</p>
          </div>
          <Button variant="outline" className="rounded-xl" onClick={() => router.push('/admin/grades/leaderboard')}>
            {t(LABELS.open_rating, lang)}
          </Button>
        </div>

        <div className="p-5">
          {leaderboardLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-16 rounded-xl" />)}
            </div>
          ) : !leaderboard?.entries.length ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-900">
                <Trophy className="h-7 w-7 text-gray-300 dark:text-gray-600" />
              </div>
              <div>
                <p className="font-medium text-gray-500 dark:text-gray-400">{t(LABELS.empty_rating, lang)}</p>
                <p className="mt-1 text-xs text-gray-400">{t(LABELS.empty_rating_desc, lang)}</p>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-700/60">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/80 dark:bg-gray-900/50">
                    <TableHead>{t(LABELS.learner, lang)}</TableHead>
                    <TableHead>{t(LABELS.store, lang)}</TableHead>
                    <TableHead>{t(LABELS.score, lang)}</TableHead>
                    <TableHead>{t(LABELS.courses, lang)}</TableHead>
                    <TableHead className="text-right">{t(LABELS.card, lang)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaderboard.entries.map(entry => (
                    <TableRow key={entry.user_id} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/10">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{entry.user_name}</TableCell>
                      <TableCell>{entry.store_name ?? '—'}</TableCell>
                      <TableCell>
                        <ScoreBadge score={entry.average_score} suffix="" />
                      </TableCell>
                      <TableCell>{entry.completed_courses}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="sm" className="rounded-full">
                          <Link href={`/admin/grades/users/${entry.user_id}`}>
                            {t(LABELS.open_card, lang)}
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
    </div>
  )
}
