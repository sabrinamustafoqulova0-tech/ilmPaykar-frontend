'use client'

import Link from 'next/link'
import { useState, useMemo, useEffect, useRef } from 'react'
import { useEnrollments } from '@/lib/hooks/useEnrollments'
import { useUserGradeSummaries } from '@/lib/hooks/useGrades'
import { useLearningPaths } from '@/lib/hooks/useLearningPaths'
import { EnrollmentDetail } from '@/lib/types/learning-path'
import { UserGradeSummary } from '@/lib/types/grades'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Search, BarChart3, CheckCircle2, Clock, TrendingUp,
  Users, AlertTriangle, Route, ChevronLeft, ChevronRight,
  X, Flame, Activity, Target, Award,
  BookOpen, Timer, ArrowUpRight, Zap,
} from 'lucide-react'

// ── Constants ────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; dot: string; bg: string }> = {
  assigned:    { label: 'Назначен',    color: 'text-sky-600 dark:text-sky-400',         dot: 'bg-sky-500',     bg: 'bg-sky-50 dark:bg-sky-900/20 ring-1 ring-sky-200/60 dark:ring-sky-800/60' },
  in_progress: { label: 'В процессе',  color: 'text-amber-600 dark:text-amber-400',     dot: 'bg-amber-500',   bg: 'bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-200/60 dark:ring-amber-800/60' },
  completed:   { label: 'Завершён',    color: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20 ring-1 ring-emerald-200/60 dark:ring-emerald-800/60' },
  overdue:     { label: 'Просрочен',   color: 'text-red-600 dark:text-red-400',         dot: 'bg-red-500',     bg: 'bg-red-50 dark:bg-red-900/20 ring-1 ring-red-200/60 dark:ring-red-800/60' },
  cancelled:   { label: 'Отменён',     color: 'text-gray-500 dark:text-gray-400',       dot: 'bg-gray-400',    bg: 'bg-gray-50 dark:bg-gray-800/40 ring-1 ring-gray-200/60 dark:ring-gray-700' },
}

const AVATAR_GRADIENTS = [
  'from-sky-400 to-blue-600',
  'from-violet-400 to-purple-600',
  'from-rose-400 to-pink-600',
  'from-amber-400 to-orange-600',
  'from-emerald-400 to-green-600',
  'from-cyan-400 to-teal-600',
]

type ScoreBand = 'all' | '85_plus' | '70_84' | '50_69' | 'under_50' | 'ungraded'

const SCORE_BAND_LABELS: Record<ScoreBand, string> = {
  all: 'Все баллы',
  '85_plus': '85+',
  '70_84': '70-84',
  '50_69': '50-69',
  under_50: '< 50',
  ungraded: 'Без оценки',
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
}

function formatDuration(startedAt: string | null, completedAt: string | null): string {
  if (!startedAt) return '—'
  const start = new Date(startedAt)
  const end = completedAt ? new Date(completedAt) : new Date()
  const days = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  if (days === 0) return 'Сегодня'
  if (days === 1) return '1 день'
  if (days < 5) return `${days} дня`
  return `${days} дней`
}

function academicTone(score: number | null) {
  if (score === null) return 'text-gray-400'
  if (score >= 85) return 'text-emerald-600 dark:text-emerald-400'
  if (score >= 70) return 'text-sky-600 dark:text-sky-400'
  if (score >= 50) return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
}

// ── AnimatedNumber ───────────────────────────────────────────────────────────

function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0)
  const prev = useRef(0)

  useEffect(() => {
    const from = prev.current
    const to = value
    if (from === to) { setDisplay(to); return }
    prev.current = to
    const duration = 600
    const start = performance.now()
    const animate = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(from + (to - from) * eased))
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [value])

  return <span className={className}>{display.toLocaleString()}</span>
}

// ── StatCard ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, gradient, delay }: {
  label: string; value: number; icon: React.ElementType; gradient: string; delay: number
}) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(t)
  }, [delay])

  return (
    <div className={cn(
      'relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm p-5 transition-all duration-700',
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
    )}>
      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-[0.07]" style={{ background: gradient }} />
      <div className="flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0" style={{ background: gradient }}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div>
          <AnimatedNumber value={value} className="text-2xl font-bold text-gray-800 dark:text-white tabular-nums" />
          <p className="text-xs text-gray-400 mt-0.5">{label}</p>
        </div>
      </div>
    </div>
  )
}

// ── Circular progress ring ───────────────────────────────────────────────────

function ProgressRing({ value, size = 100, stroke = 8, color, label, delay = 0 }: {
  value: number; size?: number; stroke?: number; color: string; label: string; delay?: number
}) {
  const [animatedValue, setAnimatedValue] = useState(0)
  const [visible, setVisible] = useState(false)
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(t)
  }, [delay])

  useEffect(() => {
    if (!visible) return
    const duration = 1000
    const start = performance.now()
    const animate = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 4)
      setAnimatedValue(Math.round(value * eased))
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [value, visible])

  const offset = circumference - (animatedValue / 100) * circumference

  return (
    <div className={cn(
      'flex flex-col items-center gap-3 transition-all duration-700',
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
    )}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2} cy={size / 2} r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-gray-100 dark:text-gray-700/60"
          />
          <circle
            cx={size / 2} cy={size / 2} r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-100"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold text-gray-800 dark:text-white tabular-nums">{animatedValue}%</span>
        </div>
      </div>
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
    </div>
  )
}

// ── Status distribution bar ──────────────────────────────────────────────────

function StatusDistribution({ items }: { items: EnrollmentDetail[] }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 400)
    return () => clearTimeout(t)
  }, [])

  if (items.length === 0) return null

  const counts: Record<string, number> = { assigned: 0, in_progress: 0, completed: 0, overdue: 0, cancelled: 0 }
  items.forEach(e => {
    const st = e.is_overdue ? 'overdue' : e.status
    counts[st] = (counts[st] ?? 0) + 1
  })

  const barColors: Record<string, string> = {
    assigned: 'bg-sky-400',
    in_progress: 'bg-amber-400',
    completed: 'bg-emerald-500',
    overdue: 'bg-red-500',
    cancelled: 'bg-gray-300 dark:bg-gray-600',
  }

  const total = items.length

  return (
    <div className={cn(
      'transition-all duration-700',
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3',
    )}>
      {/* Bar */}
      <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
        {Object.entries(counts).filter(([, v]) => v > 0).map(([status, count]) => (
          <div
            key={status}
            className={cn('rounded-full transition-all duration-1000', barColors[status])}
            style={{ width: visible ? `${(count / total) * 100}%` : '0%' }}
          />
        ))}
      </div>
      {/* Legend */}
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3">
        {Object.entries(counts).filter(([, v]) => v > 0).map(([status, count]) => (
          <div key={status} className="flex items-center gap-1.5">
            <span className={cn('w-2 h-2 rounded-full', barColors[status])} />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {STATUS_CFG[status]?.label ?? status}
            </span>
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── FilterChip ───────────────────────────────────────────────────────────────

function FilterChip({ label, active, onClear }: { label: string; active: boolean; onClear: () => void }) {
  if (!active) return null
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 ring-1 ring-indigo-200/60 dark:ring-indigo-800/60 animate-in fade-in slide-in-from-left-2 duration-200">
      {label}
      <button onClick={onClear} className="hover:bg-indigo-200/60 dark:hover:bg-indigo-800/60 rounded-full p-0.5 transition-colors">
        <X className="h-3 w-3" />
      </button>
    </span>
  )
}

// ── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ page, total, pageSize, onChange }: {
  page: number; total: number; pageSize: number; onChange: (p: number) => void
}) {
  const pages = Math.ceil(total / pageSize)
  if (pages <= 1) return null

  const getPages = () => {
    const items: (number | '...')[] = []
    if (pages <= 7) {
      for (let i = 1; i <= pages; i++) items.push(i)
    } else {
      items.push(1)
      if (page > 3) items.push('...')
      for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) items.push(i)
      if (page < pages - 2) items.push('...')
      items.push(pages)
    }
    return items
  }

  return (
    <div className="flex items-center justify-center gap-1.5">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 dark:hover:text-gray-200 disabled:opacity-30 disabled:pointer-events-none transition-all active:scale-95"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {getPages().map((p, i) =>
        p === '...' ? (
          <span key={`e${i}`} className="w-9 text-center text-gray-400 text-sm">...</span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            className={cn(
              'min-w-[36px] h-9 rounded-xl text-sm font-medium transition-all active:scale-95',
              p === page
                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/25'
                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-800 dark:hover:text-gray-200',
            )}
          >
            {p}
          </button>
        )
      )}
      <button
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 dark:hover:text-gray-200 disabled:opacity-30 disabled:pointer-events-none transition-all active:scale-95"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

// ── ProgressRow ──────────────────────────────────────────────────────────────

function AcademicSummaryCell({ summary, isLoading }: { summary?: UserGradeSummary; isLoading: boolean }) {
  if (isLoading) {
    return (
      <div className="w-24 flex-shrink-0 text-right space-y-1">
        <div className="h-4 w-12 bg-gray-100 dark:bg-gray-700 rounded animate-pulse ml-auto" />
        <div className="h-3 w-16 bg-gray-50 dark:bg-gray-700/50 rounded animate-pulse ml-auto" />
      </div>
    )
  }

  return (
    <div className="w-24 flex-shrink-0 text-right">
      <p className={cn('text-sm font-bold tabular-nums', academicTone(summary?.average_score ?? null))}>
        {summary?.average_score ?? '—'}
      </p>
      <p className="text-[10px] text-gray-400 mt-0.5">{summary?.graded_items_count ?? 0} эл.</p>
    </div>
  )
}

function ProgressRow({
  enrollment,
  index,
  summary,
  summaryLoading,
}: {
  enrollment: EnrollmentDetail
  index: number
  summary?: UserGradeSummary
  summaryLoading: boolean
}) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60 + index * 35)
    return () => clearTimeout(t)
  }, [index])

  const userName = enrollment.user_name ?? `Пользователь #${enrollment.user_id}`
  const pathTitle = enrollment.learning_path_title ?? `Траектория #${enrollment.learning_path_id}`
  const displayStatus = enrollment.is_overdue ? 'overdue' : enrollment.status
  const s = STATUS_CFG[displayStatus] ?? STATUS_CFG.assigned
  const pct = enrollment.progress_percent

  const progressColor = pct >= 90
    ? 'from-emerald-400 to-green-500'
    : pct >= 60
      ? 'from-lime-400 to-green-500'
      : pct >= 30
        ? 'from-amber-400 to-orange-500'
        : 'from-sky-400 to-blue-500'

  const progressText = pct >= 90
    ? 'text-emerald-600 dark:text-emerald-400'
    : pct >= 60
      ? 'text-lime-600 dark:text-lime-400'
      : pct >= 30
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-sky-600 dark:text-sky-400'

  return (
    <div className={cn(
      'group rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 overflow-hidden',
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3',
    )}>
      {/* Progress accent bar at top */}
      <div className="h-0.5 bg-gray-100 dark:bg-gray-700/60">
        <div
          className={cn('h-full bg-gradient-to-r transition-all duration-1000 ease-out', progressColor)}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>

      <div className="flex items-center gap-4 px-5 py-4">
        {/* Avatar */}
        <div className={cn(
          'w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center flex-shrink-0 shadow-sm',
          AVATAR_GRADIENTS[enrollment.user_id % AVATAR_GRADIENTS.length],
        )}>
          <span className="text-xs font-bold text-white">{getInitials(userName)}</span>
        </div>

        {/* User + Path */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">{userName}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Route className="h-3 w-3 text-gray-400 flex-shrink-0" />
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{pathTitle}</p>
          </div>
        </div>

        {/* Courses completed */}
        <div className="flex-shrink-0 text-center w-20">
          <div className="flex items-center justify-center gap-0.5">
            <BookOpen className="h-3.5 w-3.5 text-gray-400" />
            <span className="text-sm font-bold text-gray-700 dark:text-gray-200">{enrollment.completed_courses}</span>
            <span className="text-xs text-gray-400">/ {enrollment.total_courses}</span>
          </div>
          <p className="text-[10px] text-gray-400 mt-0.5">курсов</p>
        </div>

        {/* Progress bar */}
        <div className="w-32 flex-shrink-0">
          <div className="flex items-center justify-between mb-1">
            <span className={cn('text-xs font-bold tabular-nums', progressText)}>{pct}%</span>
          </div>
          <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out', progressColor)}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
        </div>

        {/* Academic summary */}
        <AcademicSummaryCell summary={summary} isLoading={summaryLoading} />

        {/* Status */}
        <div className="flex-shrink-0">
          <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg', s.bg, s.color)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', s.dot)} />
            {s.label}
          </span>
        </div>

        {/* Duration */}
        <div className="w-24 flex-shrink-0 text-right">
          <div className="flex items-center justify-end gap-1.5 text-gray-500 dark:text-gray-400">
            <Timer className="h-3 w-3" />
            <span className="text-xs">{formatDuration(enrollment.started_at, enrollment.completed_at)}</span>
          </div>
          {enrollment.deadline_at && enrollment.days_remaining !== null && (
            <p className={cn(
              'text-[10px] font-medium mt-0.5',
              enrollment.is_overdue
                ? 'text-red-500'
                : enrollment.days_remaining <= 3
                  ? 'text-amber-500'
                  : 'text-gray-400',
            )}>
              {enrollment.is_overdue ? 'Просрочено' : `Осталось ${enrollment.days_remaining} дн`}
            </p>
          )}
        </div>

        {/* Started / Completed dates */}
        <div className="w-28 flex-shrink-0 text-right">
          {enrollment.completed_at ? (
            <div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center justify-end gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {new Date(enrollment.completed_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}
              </p>
            </div>
          ) : enrollment.started_at ? (
            <p className="text-xs text-gray-400">
              нач. {new Date(enrollment.started_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}
            </p>
          ) : (
            <span className="text-xs text-gray-300 dark:text-gray-600">Не начат</span>
          )}
        </div>

        {/* Gradebook quick link */}
        <div className="w-10 flex-shrink-0 flex justify-end">
          <Link
            href={`/admin/grades/users/${enrollment.user_id}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition-all hover:bg-gray-100 hover:text-indigo-600 dark:hover:bg-gray-700 dark:hover:text-indigo-300"
            title="Открыть журнал оценок"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}

// ── Skeleton ─────────────────────────────────────────────────────────────────

function ProgressSkeleton() {
  return (
    <div className="rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm overflow-hidden">
      <div className="h-0.5 bg-gray-100 dark:bg-gray-700/60" />
      <div className="flex items-center gap-4 px-5 py-4">
        <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-700 animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-32 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
          <div className="h-3 w-44 bg-gray-50 dark:bg-gray-700/50 rounded-lg animate-pulse" />
        </div>
        <div className="w-20 flex flex-col items-center gap-1">
          <div className="h-4 w-12 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
          <div className="h-2.5 w-8 bg-gray-50 dark:bg-gray-700/50 rounded animate-pulse" />
        </div>
        <div className="w-32 space-y-1.5">
          <div className="h-3 w-8 bg-gray-50 dark:bg-gray-700/50 rounded animate-pulse" />
          <div className="h-2 w-full bg-gray-100 dark:bg-gray-700 rounded-full animate-pulse" />
        </div>
        <div className="w-24"><div className="h-4 w-12 bg-gray-50 dark:bg-gray-700/50 rounded animate-pulse ml-auto" /></div>
        <div className="h-7 w-24 bg-gray-50 dark:bg-gray-700/50 rounded-lg animate-pulse" />
        <div className="w-24"><div className="h-4 w-16 bg-gray-50 dark:bg-gray-700/50 rounded animate-pulse ml-auto" /></div>
        <div className="w-28"><div className="h-4 w-20 bg-gray-50 dark:bg-gray-700/50 rounded animate-pulse ml-auto" /></div>
        <div className="w-10"><div className="h-9 w-9 bg-gray-50 dark:bg-gray-700/50 rounded-xl animate-pulse ml-auto" /></div>
      </div>
    </div>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function AdminProgressPage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string>('all')
  const [pathId, setPathId] = useState<string>('all')
  const [scoreBand, setScoreBand] = useState<ScoreBand>('all')
  const [page, setPage]     = useState(1)

  const PAGE_SIZE = 20

  const { data, isLoading } = useEnrollments({
    page,
    page_size: PAGE_SIZE,
    status_filter: status !== 'all' ? status : undefined,
    learning_path_id: pathId !== 'all' ? Number(pathId) : undefined,
  })

  const { data: pathsData } = useLearningPaths({ page_size: 100 })
  const paths = pathsData?.items ?? []

  const allItems = data?.items ?? []
  const visibleUserIds = useMemo(
    () => Array.from(new Set(allItems.map(item => item.user_id))),
    [allItems],
  )
  const gradeSummariesQuery = useUserGradeSummaries(visibleUserIds, undefined, visibleUserIds.length > 0)
  const gradeSummaryMap = useMemo(
    () => new Map((gradeSummariesQuery.data ?? []).map(summary => [summary.user_id, summary])),
    [gradeSummariesQuery.data],
  )

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()

    return allItems.filter(enrollment => {
      const matchesSearch = !q || (
        (enrollment.user_name ?? '').toLowerCase().includes(q) ||
        (enrollment.learning_path_title ?? '').toLowerCase().includes(q)
      )
      if (!matchesSearch) return false

      if (scoreBand === 'all' || gradeSummariesQuery.isLoading) {
        return true
      }

      const averageScore = gradeSummaryMap.get(enrollment.user_id)?.average_score ?? null
      if (scoreBand === 'ungraded') return averageScore === null
      if (averageScore === null) return false
      if (scoreBand === '85_plus') return averageScore >= 85
      if (scoreBand === '70_84') return averageScore >= 70 && averageScore < 85
      if (scoreBand === '50_69') return averageScore >= 50 && averageScore < 70
      return averageScore < 50
    })
  }, [allItems, search, scoreBand, gradeSummaryMap, gradeSummariesQuery.isLoading])

  const total      = data?.total ?? 0
  const inProgress = allItems.filter(e => e.status === 'in_progress').length
  const completed  = allItems.filter(e => e.status === 'completed').length
  const overdue    = allItems.filter(e => e.is_overdue).length

  const avgProgress = allItems.length > 0
    ? Math.round(allItems.reduce((acc, e) => acc + e.progress_percent, 0) / allItems.length)
    : 0

  const completionRate = allItems.length > 0
    ? Math.round((allItems.filter(e => e.status === 'completed').length / allItems.length) * 100)
    : 0

  const hasFilters = status !== 'all' || pathId !== 'all' || scoreBand !== 'all'
  const activePathLabel = pathId !== 'all' ? paths.find(p => String(p.id) === pathId)?.title_ru : null
  const scoreBandLabel = SCORE_BAND_LABELS[scoreBand]
  const displayTotal = search.trim() ? filteredItems.length : total

  return (
    <div className={cn(
      'space-y-6 max-w-7xl transition-all duration-700',
      mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
    )}>

      {/* ── Header ── */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 flex-shrink-0">
          <BarChart3 className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-500 bg-clip-text text-transparent">
            Прогресс обучения
          </h1>
          <p className="text-gray-400 text-sm mt-0.5">Мониторинг прохождения траекторий</p>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Всего"      value={total}      icon={Users}        gradient="linear-gradient(135deg, #6366f1, #4f46e5)" delay={0}   />
        <StatCard label="В процессе" value={inProgress} icon={TrendingUp}   gradient="linear-gradient(135deg, #f59e0b, #d97706)" delay={80}  />
        <StatCard label="Завершено"  value={completed}  icon={CheckCircle2} gradient="linear-gradient(135deg, #10b981, #059669)" delay={160} />
        <StatCard label="Просрочено" value={overdue}    icon={AlertTriangle} gradient="linear-gradient(135deg, #ef4444, #dc2626)" delay={240} />
      </div>

      {/* ── Summary panel ── */}
      {!isLoading && allItems.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm p-6 overflow-hidden">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Activity className="h-4 w-4 text-white" />
            </div>
            <h2 className="font-semibold text-gray-800 dark:text-white">Аналитика</h2>
          </div>

          <div className="flex items-start gap-10">
            {/* Progress rings */}
            <div className="flex items-center gap-8">
              <ProgressRing value={avgProgress} color="#6366f1" label="Средний прогресс" delay={300} />
              <ProgressRing value={completionRate} color="#10b981" label="Завершённость" delay={450} />
            </div>

            {/* Divider */}
            <div className="w-px h-32 bg-gray-100 dark:bg-gray-700/60 flex-shrink-0 self-center" />

            {/* Status distribution */}
            <div className="flex-1 self-center">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Распределение по статусам</p>
              <StatusDistribution items={allItems} />
            </div>
          </div>
        </div>
      )}

      {/* ── Filters ── */}
      <div className="rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm overflow-hidden">
        <div className="flex gap-3 flex-wrap items-center p-4">
          <div className="relative flex-1 min-w-52">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Поиск по имени или траектории..."
              className="pl-10 h-11 border-gray-200 dark:border-gray-600 focus-visible:ring-indigo-400/30 rounded-xl bg-gray-50/50 dark:bg-gray-900/30"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
            />
          </div>

          <Select value={pathId} onValueChange={v => { setPathId(v); setPage(1) }}>
            <SelectTrigger className="w-52 h-11 border-gray-200 dark:border-gray-600 rounded-xl">
              <Route className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
              <SelectValue placeholder="Траектория" />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">Все траектории</SelectItem>
              {paths.map(p => (
                <SelectItem key={p.id} value={String(p.id)}>{p.title_ru}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={status} onValueChange={v => { setStatus(v); setPage(1) }}>
            <SelectTrigger className="w-44 h-11 border-gray-200 dark:border-gray-600 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">Все статусы</SelectItem>
              {Object.entries(STATUS_CFG).map(([v, cfg]) => (
                <SelectItem key={v} value={v}>{cfg.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={scoreBand} onValueChange={value => { setScoreBand(value as ScoreBand); setPage(1) }}>
            <SelectTrigger className="w-44 h-11 border-gray-200 dark:border-gray-600 rounded-xl">
              <Award className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {Object.entries(SCORE_BAND_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="px-4 pb-3 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-gray-400 uppercase tracking-widest font-medium mr-1">Фильтры:</span>
            <FilterChip
              label={`Статус: ${STATUS_CFG[status]?.label ?? status}`}
              active={status !== 'all'}
              onClear={() => setStatus('all')}
            />
            <FilterChip
              label={`Траектория: ${activePathLabel ?? pathId}`}
              active={pathId !== 'all'}
              onClear={() => setPathId('all')}
            />
            <FilterChip
              label={`Балл: ${scoreBandLabel}`}
              active={scoreBand !== 'all'}
              onClear={() => setScoreBand('all')}
            />
          </div>
        )}
      </div>

      {/* ── List ── */}
      <div className="space-y-2">
        {/* Column headers */}
        <div className="px-5 py-2 flex items-center gap-4 text-[11px] font-semibold text-gray-400 uppercase tracking-widest">
          <div className="w-10" />
          <div className="flex-1">Пользователь</div>
          <div className="w-20 text-center">Курсы</div>
          <div className="w-32 text-center">Прогресс</div>
          <div className="w-24 text-right">Балл</div>
          <div className="w-[106px] text-center">Статус</div>
          <div className="w-24 text-right">Время</div>
          <div className="w-28 text-right">Дата</div>
          <div className="w-10 text-right">Журнал</div>
        </div>

        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => <ProgressSkeleton key={i} />)
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm py-20 flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center">
              <BarChart3 className="h-8 w-8 text-indigo-400" />
            </div>
            <div className="text-center">
              <p className="text-gray-600 dark:text-gray-300 font-medium">Данных не найдено</p>
              <p className="text-sm text-gray-400 mt-1">Попробуйте изменить фильтры поиска</p>
            </div>
          </div>
        ) : (
          filteredItems.map((e, i) => (
            <ProgressRow
              key={e.id}
              enrollment={e}
              index={i}
              summary={gradeSummaryMap.get(e.user_id)}
              summaryLoading={gradeSummariesQuery.isLoading || gradeSummariesQuery.isFetching}
            />
          ))
        )}
      </div>

      {/* ── Pagination ── */}
      {displayTotal > PAGE_SIZE && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400">
            Показано {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, displayTotal)} из {displayTotal}
          </p>
          <Pagination page={page} total={displayTotal} pageSize={PAGE_SIZE} onChange={setPage} />
        </div>
      )}
    </div>
  )
}
