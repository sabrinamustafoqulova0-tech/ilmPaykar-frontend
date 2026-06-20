'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { dashboardApi, type ActionableAnalytics, type ExecutiveTrends, type LearningStats } from '@/lib/api/dashboard'
import { StatsCard } from '@/components/admin/StatsCard'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useEffect, useRef, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, LineChart, Line,
} from 'recharts'
import {
  BarChart3, Store, Users, TrendingUp, Award, Target, BookOpen,
  Trophy, Sparkles, ArrowUpRight, ArrowDownRight, Crown, Medal,
  Play, Clock, CheckCircle2, Zap, FileText, MonitorPlay, Brain,
  Activity, GraduationCap, MousePointerClick, Layers,
  AlertTriangle, RefreshCw, ShieldAlert, Filter, Gauge, Search, TimerReset,
} from 'lucide-react'
import { formatPoints } from '@/lib/utils/format'

/* ── Animated counter hook ── */
function useCountUp(end: number, duration = 1200, enabled = true) {
  const [value, setValue] = useState(0)
  const rafRef = useRef<number>(0)
  useEffect(() => {
    if (!enabled) return
    const startTime = performance.now()
    function tick(now: number) {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(end * eased))
      if (progress < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [end, duration, enabled])
  return value
}

/* ── Stagger wrapper ── */
function FadeIn({ children, delay = 0, className = '' }: {
  children: React.ReactNode; delay?: number; className?: string
}) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(t)
  }, [delay])
  return (
    <div className={cn(
      'transition-all duration-700 ease-out',
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
      className,
    )}>{children}</div>
  )
}

/* ── Animated progress bar ── */
function AnimatedBar({ value, color, delay = 0 }: { value: number; color: string; delay?: number }) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setWidth(Math.min(value, 100)), delay + 300)
    return () => clearTimeout(t)
  }, [value, delay])
  return (
    <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
      <div className={cn('h-full rounded-full transition-all duration-1000 ease-out', color)} style={{ width: `${width}%` }} />
    </div>
  )
}

/* ── Chart colors ── */
const PIE_COLORS = ['#10b981', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#84cc16']
const MODULE_COLORS: Record<string, string> = {
  scorm: '#8b5cf6', video: '#0ea5e9', h5p: '#f59e0b', quiz: '#10b981',
  survey: '#ec4899', assignment: '#06b6d4', text: '#6b7280', file: '#84cc16',
}
const MODULE_ICONS: Record<string, typeof Play> = {
  scorm: MonitorPlay, video: Play, h5p: Zap, quiz: Brain,
  survey: FileText, assignment: GraduationCap, text: FileText, file: Layers,
}

const PERIOD_OPTIONS = [
  { label: '7 дней', value: 7 },
  { label: '30 дней', value: 30 },
  { label: '90 дней', value: 90 },
] as const

const TREND_METRIC_OPTIONS: Array<{ value: ExecutiveTrends['metric']; label: string }> = [
  { value: 'completions', label: 'Завершения' },
  { value: 'enrollments', label: 'Назначения' },
  { value: 'users', label: 'Новые сотрудники' },
  { value: 'points', label: 'Баллы' },
]

const TREND_PERIOD_OPTIONS: Array<{ value: ExecutiveTrends['period']; label: string }> = [
  { value: 'daily', label: 'По дням' },
  { value: 'weekly', label: 'По неделям' },
  { value: 'monthly', label: 'По месяцам' },
]

const COURSE_TYPE_OPTIONS = [
  { value: 'all', label: 'Все форматы' },
  { value: 'standard', label: 'Стандартные' },
  { value: 'scorm', label: 'SCORM' },
  { value: 'video', label: 'Видео' },
] as const

const PERFORMANCE_OPTIONS = [
  { value: 'all', label: 'Любой уровень' },
  { value: 'critical', label: 'Критично <25%' },
  { value: 'warning', label: 'Риск 25-69%' },
  { value: 'healthy', label: 'Сильные 70%+' },
] as const

const ACTION_FOCUS_OPTIONS = [
  { value: 'all', label: 'Все риски' },
  { value: 'overdue_enrollments', label: 'Просрочено' },
  { value: 'not_started_courses', label: 'Не начали' },
  { value: 'stalled_courses', label: 'Застряли' },
  { value: 'failed_quizzes', label: 'Провалы тестов' },
] as const

const LIST_PAGE_SIZE_OPTIONS = [5, 10, 20] as const
const ACTION_PAGE_SIZE_OPTIONS = [4, 8, 12] as const
const INITIAL_ACTION_PAGES: Record<keyof ActionableAnalytics, number> = {
  overdue_enrollments: 1,
  not_started_courses: 1,
  stalled_courses: 1,
  failed_quizzes: 1,
}

/* ── Custom tooltip ── */
function CustomTooltip({ active, payload, label, suffix = '' }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 px-4 py-3 min-w-[140px]">
      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-sm font-bold" style={{ color: entry.color || entry.fill || entry.stroke }}>
          {typeof entry.value === 'number' ? formatPoints(entry.value) : entry.value}{suffix}
        </p>
      ))}
    </div>
  )
}

/* ── Section header ── */
function SectionHeader({ icon: Icon, title, subtitle, color = 'emerald' }: {
  icon: typeof BarChart3; title: string; subtitle?: string; color?: string
}) {
  const gradients: Record<string, string> = {
    emerald: 'from-emerald-500 to-green-600',
    violet: 'from-violet-500 to-purple-600',
    sky: 'from-sky-400 to-blue-500',
    amber: 'from-amber-400 to-orange-500',
  }
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className={cn('w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm', gradients[color])}>
        <Icon className="h-4 w-4 text-white" />
      </div>
      <div>
        <h2 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h2>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  )
}

/* ── Funnel step ── */
function FunnelStep({ label, count, percent, color, delay }: {
  label: string; count: number; percent: number; color: string; delay: number
}) {
  const animatedCount = useCountUp(count, 1000, true)
  return (
    <FadeIn delay={delay} className="flex-1">
      <div className={cn('relative rounded-xl border p-4 text-center transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md', color)}>
        <p className="text-2xl font-bold text-gray-800 dark:text-white">{formatPoints(animatedCount)}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-medium">{label}</p>
        <div className="mt-2">
          <span className="text-xs font-bold text-gray-400">{percent}%</span>
        </div>
      </div>
    </FadeIn>
  )
}

function formatUpdatedAt(timestamp: number) {
  if (!timestamp) return 'не обновлялось'
  const diffMinutes = Math.max(0, Math.round((Date.now() - timestamp) / 60000))
  if (diffMinutes < 1) return 'только что'
  if (diffMinutes < 60) return `${diffMinutes} мин назад`
  const diffHours = Math.round(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} ч назад`
  const diffDays = Math.round(diffHours / 24)
  return `${diffDays} дн назад`
}

function formatDeltaPercent(value: number) {
  if (!Number.isFinite(value)) return '0%'
  return `${value > 0 ? '+' : ''}${Math.round(value)}%`
}

function formatTrendBucketLabel(value: string, period: ExecutiveTrends['period']) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value

  if (period === 'monthly') {
    return parsed.toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' })
  }

  const label = `${parsed.getDate()}.${parsed.getMonth() + 1}`
  return period === 'weekly' ? `нед. ${label}` : label
}

function formatTrendValue(metric: ExecutiveTrends['metric'], value: number) {
  if (metric === 'points') return formatPoints(Math.round(value))
  return formatPoints(Math.round(value))
}

function getPerformanceBand(value: number) {
  if (value < 25) return 'critical'
  if (value < 70) return 'warning'
  return 'healthy'
}

function formatCompactDate(value: string | null | undefined) {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
}

function matchesSearch(query: string, values: Array<string | number | null | undefined>) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return true
  return values.some(value => String(value ?? '').toLowerCase().includes(normalized))
}

function paginateItems<T>(items: T[], page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(Math.max(page, 1), totalPages)
  const startIndex = (safePage - 1) * pageSize
  return {
    items: items.slice(startIndex, startIndex + pageSize),
    page: safePage,
    total: items.length,
    totalPages,
    startIndex,
  }
}

function PaginationControls({
  page,
  totalPages,
  total,
  pageSize,
  label,
  onPageChange,
}: {
  page: number
  totalPages: number
  total: number
  pageSize: number
  label: string
  onPageChange: (page: number) => void
}) {
  if (total <= pageSize) return null
  return (
    <div className="mt-4 flex flex-col gap-2 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400 sm:flex-row sm:items-center sm:justify-between">
      <span>{label}: страница {page} из {totalPages} · всего {formatPoints(total)}</span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-xl px-3"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          Назад
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-xl px-3"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Далее
        </Button>
      </div>
    </div>
  )
}

function InsightCard({
  title,
  description,
  tone,
  icon: Icon,
}: {
  title: string
  description: string
  tone: 'danger' | 'warning' | 'success' | 'info'
  icon: typeof AlertTriangle
}) {
  const styles = {
    danger: {
      wrap: 'border-red-200/80 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20',
      icon: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300',
      title: 'text-red-700 dark:text-red-300',
    },
    warning: {
      wrap: 'border-amber-200/80 bg-amber-50/80 dark:border-amber-900/40 dark:bg-amber-950/20',
      icon: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300',
      title: 'text-amber-700 dark:text-amber-300',
    },
    success: {
      wrap: 'border-emerald-200/80 bg-emerald-50/80 dark:border-emerald-900/40 dark:bg-emerald-950/20',
      icon: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300',
      title: 'text-emerald-700 dark:text-emerald-300',
    },
    info: {
      wrap: 'border-sky-200/80 bg-sky-50/80 dark:border-sky-900/40 dark:bg-sky-950/20',
      icon: 'bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-300',
      title: 'text-sky-700 dark:text-sky-300',
    },
  }[tone]

  return (
    <div className={cn('rounded-2xl border p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md', styles.wrap)}>
      <div className="flex items-start gap-3">
        <div className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl', styles.icon)}>
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0">
          <p className={cn('text-sm font-semibold', styles.title)}>{title}</p>
          <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-gray-400">{description}</p>
        </div>
      </div>
    </div>
  )
}

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState<number>(30)
  const [selectedStoreId, setSelectedStoreId] = useState<string>('all')
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all')
  const [selectedModuleType, setSelectedModuleType] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [courseTypeFilter, setCourseTypeFilter] = useState<string>('all')
  const [performanceFilter, setPerformanceFilter] = useState<string>('all')
  const [actionFocus, setActionFocus] = useState<string>('all')
  const [listPageSize, setListPageSize] = useState<number>(10)
  const [actionPageSize, setActionPageSize] = useState<number>(4)
  const [riskyCoursesPage, setRiskyCoursesPage] = useState(1)
  const [topCoursesPage, setTopCoursesPage] = useState(1)
  const [storeSpotlightPage, setStoreSpotlightPage] = useState(1)
  const [storeRankingPage, setStoreRankingPage] = useState(1)
  const [actionPages, setActionPages] = useState<Record<keyof ActionableAnalytics, number>>({ ...INITIAL_ACTION_PAGES })
  const [trendMetric, setTrendMetric] = useState<ExecutiveTrends['metric']>('completions')
  const [trendPeriod, setTrendPeriod] = useState<ExecutiveTrends['period']>('daily')
  const {
    data: overview,
    isLoading: loadingOverview,
    error: overviewError,
    refetch: refetchOverview,
    dataUpdatedAt: overviewUpdatedAt,
  } = useQuery({
    queryKey: ['admin-overview', selectedStoreId],
    queryFn: () => dashboardApi.executive({
      store_id: selectedStoreId !== 'all' ? Number(selectedStoreId) : undefined,
    }),
  })

  const {
    data: learning,
    isLoading: loadingLearning,
    isFetching: fetchingLearning,
    error: learningError,
    refetch: refetchLearning,
    dataUpdatedAt: learningUpdatedAt,
  } = useQuery({
    queryKey: ['admin-learning-stats', days, selectedStoreId, selectedCourseId, selectedModuleType],
    queryFn: () => dashboardApi.learningStats({
      days,
      store_id: selectedStoreId !== 'all' ? Number(selectedStoreId) : undefined,
      course_id: selectedCourseId !== 'all' ? Number(selectedCourseId) : undefined,
      module_type: selectedModuleType !== 'all' ? selectedModuleType : undefined,
      top_courses_limit: 50,
    }),
  })
  const {
    data: trends,
    isFetching: fetchingTrends,
  } = useQuery({
    queryKey: ['admin-trends', trendMetric, trendPeriod, days, selectedStoreId],
    queryFn: () => dashboardApi.trends({
      metric: trendMetric,
      period: trendPeriod,
      days,
      store_id: selectedStoreId !== 'all' ? Number(selectedStoreId) : undefined,
    }),
  })
  const {
    data: actionItems,
    isFetching: fetchingActionItems,
  } = useQuery({
    queryKey: ['admin-action-items', days, selectedStoreId, selectedCourseId],
    queryFn: () => dashboardApi.actionItems({
      days,
      store_id: selectedStoreId !== 'all' ? Number(selectedStoreId) : undefined,
      course_id: selectedCourseId !== 'all' ? Number(selectedCourseId) : undefined,
      item_limit: 100,
    }),
  })

  const isLoading = loadingOverview || loadingLearning
  const storeData = overview?.store_stats ?? []
  const loaded = !isLoading && !!overview
  const hasError = !!overviewError || !!learningError
  const latestUpdatedAt = Math.max(overviewUpdatedAt || 0, learningUpdatedAt || 0)

  // Animated counters for KPI
  const totalUsers = useCountUp(overview?.total_users ?? 0, 1000, loaded)
  const activeUsers = useCountUp(overview?.active_users ?? 0, 1000, loaded)
  const totalCourses = useCountUp(overview?.total_courses ?? 0, 800, loaded)
  const publishedCourses = useCountUp(overview?.published_courses ?? 0, 800, loaded)
  const avgCompletion = useCountUp(Math.round(overview?.avg_completion_rate ?? 0), 1200, loaded)
  const totalPointsIssued = useCountUp(overview?.total_points_issued ?? 0, 1400, loaded)

  const bestStore = storeData.length > 0
    ? storeData.reduce((a, b) => a.avg_completion > b.avg_completion ? a : b)
    : null

  const scorm = learning?.scorm_stats
  const funnel = learning?.funnel
  const courseOptions = [...(learning?.top_courses ?? [])].sort((a, b) => b.learners - a.learners)
  const moduleTypeOptions = [...(learning?.module_types ?? [])].sort((a, b) => b.completions - a.completions)
  const selectedStore = selectedStoreId === 'all'
    ? null
    : storeData.find(store => String(store.store_id) === selectedStoreId) ?? null
  const selectedCourse = selectedCourseId === 'all'
    ? null
    : (learning?.top_courses ?? []).find(course => String(course.course_id) === selectedCourseId) ?? null
  const selectedModule = selectedModuleType === 'all'
    ? null
    : (learning?.module_types ?? []).find(moduleType => moduleType.type === selectedModuleType) ?? null
  const baseStoreData = selectedStore ? [selectedStore] : storeData
  const baseCourseData = selectedCourse ? [selectedCourse] : (learning?.top_courses ?? [])
  const displayModuleTypes = selectedModule ? [selectedModule] : (learning?.module_types ?? [])
  const filteredStoreData = baseStoreData
    .filter(store => matchesSearch(searchQuery, [store.store_name]))
    .filter(store => performanceFilter === 'all' || getPerformanceBand(store.avg_completion) === performanceFilter)
  const filteredCourseData = baseCourseData
    .filter(course => matchesSearch(searchQuery, [course.title, course.course_type]))
    .filter(course => courseTypeFilter === 'all' || course.course_type === courseTypeFilter)
    .filter(course => performanceFilter === 'all' || getPerformanceBand(course.completion_rate) === performanceFilter)
  const riskyCourses = (learning?.top_courses ?? [])
    .filter(course => course.learners >= 3)
    .filter(course => selectedCourseId === 'all' || String(course.course_id) === selectedCourseId)
    .filter(course => matchesSearch(searchQuery, [course.title, course.course_type]))
    .filter(course => courseTypeFilter === 'all' || course.course_type === courseTypeFilter)
    .filter(course => performanceFilter === 'all' || getPerformanceBand(course.completion_rate) === performanceFilter)
    .sort((a, b) => {
      if (a.completion_rate === b.completion_rate) return b.learners - a.learners
      return a.completion_rate - b.completion_rate
    })
  const weakestStore = storeData.length > 0
    ? [...storeData].sort((a, b) => a.avg_completion - b.avg_completion)[0]
    : null
  const weakestStores = [...filteredStoreData]
    .sort((a, b) => a.avg_completion - b.avg_completion)
  const strongestStores = [...filteredStoreData]
    .sort((a, b) => b.avg_completion - a.avg_completion)
  const rankedStores = [...filteredStoreData]
    .sort((a, b) => b.avg_completion - a.avg_completion)
  const riskyCourse = learning?.top_courses && learning.top_courses.length > 0
    ? [...learning.top_courses]
      .filter(course => course.learners >= 5)
      .sort((a, b) => a.completion_rate - b.completion_rate)[0]
    : null
  const insights: Array<{ title: string; description: string; tone: 'danger' | 'warning' | 'success' | 'info'; icon: typeof AlertTriangle }> = []

  if (overview && (overview.avg_completion_rate ?? 0) < 55) {
    insights.push({
      title: 'Низкое общее завершение',
      description: `Средний completion по сети ${Math.round(overview.avg_completion_rate)}%. Это ниже комфортного уровня для стабильного обучения.`,
      tone: 'danger',
      icon: ShieldAlert,
    })
  }
  if (weakestStore && weakestStore.avg_completion < 45) {
    insights.push({
      title: 'Просадка по магазину',
      description: `${weakestStore.store_name} показывает только ${Math.round(weakestStore.avg_completion)}% завершения при ${weakestStore.users_count} сотрудниках.`,
      tone: 'warning',
      icon: Store,
    })
  }
  if (riskyCourse && riskyCourse.completion_rate < 40) {
    insights.push({
      title: 'Курс с риском оттока',
      description: `«${riskyCourse.title}» имеет только ${Math.round(riskyCourse.completion_rate)}% завершения при ${riskyCourse.learners} учениках.`,
      tone: 'warning',
      icon: BookOpen,
    })
  }
  if (scorm && scorm.pass_rate < 60) {
    insights.push({
      title: 'SCORM-модули плохо сдаются',
      description: `Pass rate по SCORM сейчас ${Math.round(scorm.pass_rate)}%. Стоит проверить сложность сценариев и качество контента.`,
      tone: 'info',
      icon: MonitorPlay,
    })
  }
  if (learning?.quiz_stats && learning.quiz_stats.pass_rate >= 80) {
    insights.push({
      title: 'Тесты проходят стабильно',
      description: `Pass rate по тестам ${Math.round(learning.quiz_stats.pass_rate)}%. Этот блок можно использовать как внутренний benchmark качества.`,
      tone: 'success',
      icon: Gauge,
    })
  }
  if (funnel && funnel.enrolled > 0 && funnel.started / funnel.enrolled < 0.65) {
    insights.push({
      title: 'Слабый старт после назначения',
      description: `Из записанных сотрудников только ${Math.round((funnel.started / funnel.enrolled) * 100)}% реально начали обучение.`,
      tone: 'danger',
      icon: TimerReset,
    })
  }

  const comparisonCards = learning?.comparison ? [
    {
      key: 'active',
      title: 'Активные ученики',
      value: formatPoints(learning.comparison.active_learners.current),
      subtitle: `было ${formatPoints(learning.comparison.active_learners.previous)} за предыдущие ${days} дн.`,
      trend: {
        value: learning.comparison.active_learners.delta_percent,
        label: 'к прошлому периоду',
      },
      icon: <Users className="h-5 w-5" />,
      gradient: 'from-emerald-400 to-green-600',
      textColor: 'text-emerald-600 dark:text-emerald-400',
      blobColor: 'bg-emerald-100 dark:bg-emerald-800/30',
      hoverShadow: 'hover:shadow-emerald-200/60',
      hoverBorder: 'hover:border-t-emerald-400',
      overlayGradient: 'from-emerald-50/60',
    },
    {
      key: 'completions',
      title: 'Завершения модулей',
      value: formatPoints(learning.comparison.module_completions.current),
      subtitle: `было ${formatPoints(learning.comparison.module_completions.previous)} за предыдущие ${days} дн.`,
      trend: {
        value: learning.comparison.module_completions.delta_percent,
        label: 'к прошлому периоду',
      },
      icon: <CheckCircle2 className="h-5 w-5" />,
      gradient: 'from-sky-400 to-blue-500',
      textColor: 'text-sky-600 dark:text-sky-400',
      blobColor: 'bg-sky-100 dark:bg-sky-800/30',
      hoverShadow: 'hover:shadow-sky-200/60',
      hoverBorder: 'hover:border-t-sky-400',
      overlayGradient: 'from-sky-50/60',
    },
    {
      key: 'hours',
      title: 'Часы обучения',
      value: learning.comparison.learning_hours.current,
      subtitle: `было ${learning.comparison.learning_hours.previous} ч за предыдущие ${days} дн.`,
      trend: {
        value: learning.comparison.learning_hours.delta_percent,
        label: 'к прошлому периоду',
      },
      icon: <Clock className="h-5 w-5" />,
      gradient: 'from-violet-400 to-purple-600',
      textColor: 'text-violet-600 dark:text-violet-400',
      blobColor: 'bg-violet-100 dark:bg-violet-800/30',
      hoverShadow: 'hover:shadow-violet-200/60',
      hoverBorder: 'hover:border-t-violet-400',
      overlayGradient: 'from-violet-50/60',
    },
    {
      key: 'quiz',
      title: 'Quiz pass rate',
      value: `${Math.round(learning.comparison.quiz_pass_rate.current)}%`,
      subtitle: `было ${Math.round(learning.comparison.quiz_pass_rate.previous)}% за предыдущие ${days} дн.`,
      trend: {
        value: learning.comparison.quiz_pass_rate.delta_percent,
        label: 'к прошлому периоду',
      },
      icon: <Brain className="h-5 w-5" />,
      gradient: 'from-amber-400 to-orange-500',
      textColor: 'text-amber-600 dark:text-amber-400',
      blobColor: 'bg-amber-100 dark:bg-amber-800/30',
      hoverShadow: 'hover:shadow-amber-200/60',
      hoverBorder: 'hover:border-t-amber-400',
      overlayGradient: 'from-amber-50/60',
    },
  ] : []
  const networkAverageCompletion = Math.round(overview?.avg_completion_rate ?? 0)
  const selectedStoreDiff = selectedStore ? Math.round(selectedStore.avg_completion - networkAverageCompletion) : 0
  const trendData = trends?.data ?? []
  const selectedTrendMetric = TREND_METRIC_OPTIONS.find(option => option.value === trendMetric) ?? TREND_METRIC_OPTIONS[0]
  const trendTotal = trendData.reduce((sum, point) => sum + point.value, 0)
  const trendAverage = trendData.length > 0 ? trendTotal / trendData.length : 0
  const trendPeakPoint = trendData.reduce<(typeof trendData)[number] | null>((peak, point) => {
    if (!peak || point.value > peak.value) return point
    return peak
  }, null)
  const trendStartValue = trendData[0]?.value ?? 0
  const trendEndValue = trendData[trendData.length - 1]?.value ?? 0
  const trendChangePercent = trendStartValue === 0
    ? (trendEndValue > 0 ? 100 : 0)
    : ((trendEndValue - trendStartValue) / trendStartValue) * 100
  const actionSections: Array<{
    key: keyof ActionableAnalytics
    title: string
    subtitle: string
    color: string
    badgeClassName: string
  }> = [
    {
      key: 'overdue_enrollments',
      title: 'Просрочено',
      subtitle: 'Дедлайн уже прошёл, обучение не завершено',
      color: 'red',
      badgeClassName: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    },
    {
      key: 'not_started_courses',
      title: 'Не начали',
      subtitle: 'Назначено, но в курс так и не зашли',
      color: 'amber',
      badgeClassName: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    },
    {
      key: 'stalled_courses',
      title: 'Застряли',
      subtitle: 'Были в процессе, но давно не возвращались',
      color: 'violet',
      badgeClassName: 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
    },
    {
      key: 'failed_quizzes',
      title: 'Провалы в тестах',
      subtitle: 'Повторные фейлы, нужен разбор знаний или контента',
      color: 'sky',
      badgeClassName: 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
    },
  ]
  const visibleActionSections = actionSections.filter(section => actionFocus === 'all' || section.key === actionFocus)
  const paginatedRiskyCourses = paginateItems(riskyCourses, riskyCoursesPage, listPageSize)
  const paginatedTopCourses = paginateItems(filteredCourseData, topCoursesPage, listPageSize)
  const paginatedWeakestStores = paginateItems(weakestStores, storeSpotlightPage, listPageSize)
  const paginatedStrongestStores = paginateItems(strongestStores, storeSpotlightPage, listPageSize)
  const paginatedStoreRankings = paginateItems(rankedStores, storeRankingPage, listPageSize)

  useEffect(() => {
    setRiskyCoursesPage(1)
    setTopCoursesPage(1)
    setStoreSpotlightPage(1)
    setStoreRankingPage(1)
    setActionPages({ ...INITIAL_ACTION_PAGES })
  }, [searchQuery, courseTypeFilter, performanceFilter, actionFocus, listPageSize, actionPageSize])

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5">
              <Skeleton className="h-10 w-10 rounded-xl mb-3" />
              <Skeleton className="h-3 w-24 mb-2" />
              <Skeleton className="h-7 w-16" />
            </div>
          ))}
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-80 rounded-2xl" />)}
        </div>
      </div>
    )
  }

  if (hasError) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500">
        <div className="rounded-3xl border border-red-200/80 bg-white p-8 shadow-sm dark:border-red-900/30 dark:bg-gray-900">
          <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-300">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Не удалось загрузить аналитику</h1>
                <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
                  Один или несколько источников данных не ответили. Страница сейчас не может показать достоверную картину.
                </p>
              </div>
            </div>
            <Button
              onClick={() => { refetchOverview(); refetchLearning() }}
              className="rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Повторить
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-7 max-w-7xl mx-auto">

      {/* ══════════════ HERO BANNER ══════════════ */}
      <FadeIn>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-green-500 to-teal-500 p-6 md:p-8 text-white shadow-xl shadow-emerald-500/20">
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl animate-pulse" style={{ animationDuration: '4s' }} />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-white/10 blur-3xl animate-pulse" style={{ animationDuration: '6s' }} />
          <div className="absolute top-1/2 right-1/3 w-20 h-20 rounded-full bg-teal-400/20 blur-2xl animate-pulse" style={{ animationDuration: '5s' }} />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p className="text-green-100/90 text-sm font-medium mb-1.5 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Аналитика платформы
              </p>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Полная аналитика</h1>
              <p className="text-green-100/80 mt-2 text-sm md:text-base max-w-lg leading-relaxed">
                Магазины, курсы, SCORM-модули, тесты, воронка обучения и активность сотрудников
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-green-100/85 backdrop-blur-sm">
                <RefreshCw className={cn('h-3.5 w-3.5', fetchingLearning && 'animate-spin')} />
                Обновлено {formatUpdatedAt(latestUpdatedAt)}
              </div>
            </div>

            <div className="flex gap-3 flex-shrink-0">
              {bestStore && (
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 shadow-inner min-w-[150px]">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Crown className="h-3.5 w-3.5 text-yellow-300" />
                    <span className="text-xs text-green-100/80 font-medium">Лидер</span>
                  </div>
                  <p className="text-lg font-bold leading-tight truncate">{bestStore.store_name}</p>
                  <p className="text-xs text-green-200/70 mt-0.5">{Math.round(bestStore.avg_completion)}% завершение</p>
                </div>
              )}
              {scorm && (
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 shadow-inner min-w-[140px]">
                  <div className="flex items-center gap-1.5 mb-2">
                    <MousePointerClick className="h-3.5 w-3.5 text-green-200" />
                    <span className="text-xs text-green-100/80 font-medium">SCORM</span>
                  </div>
                  <p className="text-2xl font-bold leading-none">{formatPoints(scorm.total_launches)}</p>
                  <p className="text-xs text-green-200/70 mt-0.5">запусков</p>
                </div>
              )}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 shadow-inner min-w-[130px] hidden md:block">
                <div className="flex items-center gap-1.5 mb-2">
                  <Clock className="h-3.5 w-3.5 text-green-200" />
                  <span className="text-xs text-green-100/80 font-medium">Обучение</span>
                </div>
                <p className="text-2xl font-bold leading-none">{formatPoints(Math.round(learning?.course_stats?.total_learning_hours ?? 0))}</p>
                <p className="text-xs text-green-200/70 mt-0.5">часов всего</p>
              </div>
            </div>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={70}>
        <div className="rounded-2xl border border-gray-200/80 bg-white/90 p-3 shadow-sm dark:border-gray-700/80 dark:bg-gray-800/80">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300">
                <Filter className="h-4 w-4" />
              </div>
              Фильтры аналитики
            </div>
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap gap-2">
                {PERIOD_OPTIONS.map(option => (
                  <button
                    key={option.value}
                    onClick={() => setDays(option.value)}
                    className={cn(
                      'rounded-2xl px-4 py-2 text-sm font-medium transition-all duration-200',
                      days === option.value
                        ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-200/60 dark:shadow-emerald-900/40'
                        : 'bg-gray-50 text-gray-500 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-300'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="grid gap-2 xl:min-w-[960px] xl:grid-cols-4">
                <div className="relative xl:col-span-2">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Поиск по курсам, магазинам и сотрудникам"
                    className="h-11 rounded-2xl border-gray-200 bg-gray-50/80 pl-11 pr-4 dark:border-gray-700 dark:bg-gray-900/70"
                  />
                </div>

                <Select value={selectedStoreId} onValueChange={setSelectedStoreId}>
                  <SelectTrigger className="h-11 w-full rounded-2xl border-gray-200 bg-gray-50/80 px-4 dark:border-gray-700 dark:bg-gray-900/70">
                    <SelectValue placeholder="Все магазины" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все магазины</SelectItem>
                    {storeData.map(store => (
                      <SelectItem key={store.store_id} value={String(store.store_id)}>{store.store_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                  <SelectTrigger className="h-11 w-full rounded-2xl border-gray-200 bg-gray-50/80 px-4 dark:border-gray-700 dark:bg-gray-900/70">
                    <SelectValue placeholder="Все курсы" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все курсы</SelectItem>
                    {courseOptions.map(course => (
                      <SelectItem key={course.course_id} value={String(course.course_id)}>{course.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedModuleType} onValueChange={setSelectedModuleType}>
                  <SelectTrigger className="h-11 w-full rounded-2xl border-gray-200 bg-gray-50/80 px-4 dark:border-gray-700 dark:bg-gray-900/70">
                    <SelectValue placeholder="Все типы контента" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все типы контента</SelectItem>
                    {moduleTypeOptions.map(moduleType => (
                      <SelectItem key={moduleType.type} value={moduleType.type}>{moduleType.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={courseTypeFilter} onValueChange={setCourseTypeFilter}>
                  <SelectTrigger className="h-11 w-full rounded-2xl border-gray-200 bg-gray-50/80 px-4 dark:border-gray-700 dark:bg-gray-900/70">
                    <SelectValue placeholder="Все форматы" />
                  </SelectTrigger>
                  <SelectContent>
                    {COURSE_TYPE_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={performanceFilter} onValueChange={setPerformanceFilter}>
                  <SelectTrigger className="h-11 w-full rounded-2xl border-gray-200 bg-gray-50/80 px-4 dark:border-gray-700 dark:bg-gray-900/70">
                    <SelectValue placeholder="Любой уровень" />
                  </SelectTrigger>
                  <SelectContent>
                    {PERFORMANCE_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={actionFocus} onValueChange={setActionFocus}>
                  <SelectTrigger className="h-11 w-full rounded-2xl border-gray-200 bg-gray-50/80 px-4 dark:border-gray-700 dark:bg-gray-900/70">
                    <SelectValue placeholder="Все риски" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_FOCUS_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={String(listPageSize)} onValueChange={(value) => setListPageSize(Number(value))}>
                  <SelectTrigger className="h-11 w-full rounded-2xl border-gray-200 bg-gray-50/80 px-4 dark:border-gray-700 dark:bg-gray-900/70">
                    <SelectValue placeholder="Размер списков" />
                  </SelectTrigger>
                  <SelectContent>
                    {LIST_PAGE_SIZE_OPTIONS.map(option => (
                      <SelectItem key={option} value={String(option)}>Списки по {option}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={String(actionPageSize)} onValueChange={(value) => setActionPageSize(Number(value))}>
                  <SelectTrigger className="h-11 w-full rounded-2xl border-gray-200 bg-gray-50/80 px-4 dark:border-gray-700 dark:bg-gray-900/70">
                    <SelectValue placeholder="Action items" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_PAGE_SIZE_OPTIONS.map(option => (
                      <SelectItem key={option} value={String(option)}>Риски по {option}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                className="rounded-2xl"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedStoreId('all')
                  setSelectedCourseId('all')
                  setSelectedModuleType('all')
                  setCourseTypeFilter('all')
                  setPerformanceFilter('all')
                  setActionFocus('all')
                  setListPageSize(10)
                  setActionPageSize(4)
                }}
              >
                Сбросить фокус
              </Button>
            </div>
          </div>
        </div>
      </FadeIn>

      {(selectedStore || selectedCourse || selectedModule) && (
        <FadeIn delay={95}>
          <div className="grid gap-4 xl:grid-cols-3">
            {selectedStore && (
              <div className="rounded-2xl border border-emerald-200/70 bg-white/95 p-5 shadow-sm dark:border-emerald-900/30 dark:bg-gray-800/90">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-500">Фокус: магазин</p>
                    <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{selectedStore.store_name}</p>
                  </div>
                  <Store className="h-5 w-5 text-emerald-500" />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-gray-400">Completion</p>
                    <p className="font-bold text-emerald-600 dark:text-emerald-400">{Math.round(selectedStore.avg_completion)}%</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Сотрудники</p>
                    <p className="font-bold text-gray-800 dark:text-white">{selectedStore.users_count}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">К сети</p>
                    <p className={cn('font-bold', selectedStoreDiff >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400')}>
                      {selectedStoreDiff >= 0 ? '+' : ''}{selectedStoreDiff} п.п.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {selectedCourse && (
              <div className="rounded-2xl border border-sky-200/70 bg-white/95 p-5 shadow-sm dark:border-sky-900/30 dark:bg-gray-800/90">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-500">Фокус: курс</p>
                    <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white line-clamp-2">{selectedCourse.title}</p>
                  </div>
                  <BookOpen className="h-5 w-5 text-sky-500" />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-gray-400">Ученики</p>
                    <p className="font-bold text-gray-800 dark:text-white">{selectedCourse.learners}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Completion</p>
                    <p className="font-bold text-sky-600 dark:text-sky-400">{Math.round(selectedCourse.completion_rate)}%</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Прогресс</p>
                    <p className="font-bold text-gray-800 dark:text-white">{Math.round(selectedCourse.avg_progress)}%</p>
                  </div>
                </div>
              </div>
            )}

            {selectedModule && (
              <div className="rounded-2xl border border-violet-200/70 bg-white/95 p-5 shadow-sm dark:border-violet-900/30 dark:bg-gray-800/90">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-500">Фокус: контент</p>
                    <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{selectedModule.label}</p>
                  </div>
                  <Layers className="h-5 w-5 text-violet-500" />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-gray-400">Модулей</p>
                    <p className="font-bold text-gray-800 dark:text-white">{selectedModule.total_modules}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Завершений</p>
                    <p className="font-bold text-violet-600 dark:text-violet-400">{formatPoints(selectedModule.completions)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Ученики</p>
                    <p className="font-bold text-gray-800 dark:text-white">{selectedModule.unique_learners}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </FadeIn>
      )}

      {insights.length > 0 && (
        <FadeIn delay={120}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-amber-400 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <SectionHeader icon={AlertTriangle} title="Требует внимания" subtitle="Сигналы, на которые стоит отреагировать в первую очередь" color="amber" />
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2.5 py-1 rounded-full">
                {insights.length} приоритетов
              </span>
            </div>
            <div className="grid gap-3 p-5 md:grid-cols-2 xl:grid-cols-3">
              {insights.slice(0, 6).map((insight, i) => (
                <FadeIn key={insight.title} delay={150 + i * 70}>
                  <InsightCard {...insight} />
                </FadeIn>
              ))}
            </div>
          </div>
        </FadeIn>
      )}

      {comparisonCards.length > 0 && (
        <FadeIn delay={180}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <SectionHeader icon={TrendingUp} title="Динамика к прошлому периоду" subtitle={`Сравнение последних ${days} дней с предыдущими ${days} днями`} color="emerald" />
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Активность', value: learning?.comparison.active_learners.delta_percent ?? 0 },
                  { label: 'Завершения', value: learning?.comparison.module_completions.delta_percent ?? 0 },
                  { label: 'Quiz', value: learning?.comparison.quiz_pass_rate.delta_percent ?? 0 },
                ].map(item => (
                  <div
                    key={item.label}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold',
                      item.value >= 0
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        : 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300'
                    )}
                  >
                    {item.label}: {formatDeltaPercent(item.value)}
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
              {comparisonCards.map((card, i) => (
                <FadeIn key={card.key} delay={220 + i * 80}>
                  <StatsCard
                    title={card.title}
                    value={card.value}
                    subtitle={card.subtitle}
                    trend={card.trend}
                    icon={card.icon}
                    gradient={card.gradient}
                    textColor={card.textColor}
                    blobColor={card.blobColor}
                    hoverShadow={card.hoverShadow}
                    hoverBorder={card.hoverBorder}
                    overlayGradient={card.overlayGradient}
                  />
                </FadeIn>
              ))}
            </div>
          </div>
        </FadeIn>
      )}

      {trendData.length > 0 && (
        <FadeIn delay={195}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-sky-400 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <SectionHeader
                  icon={BarChart3}
                  title="Тренд метрик"
                  subtitle={`Динамика ${selectedTrendMetric.label.toLowerCase()} ${selectedStore ? `по магазину ${selectedStore.store_name}` : 'по всей сети'}`}
                  color="sky"
                />
              </div>
              <div className="flex flex-col gap-3 xl:items-end">
                <div className="flex flex-wrap gap-2">
                  {TREND_METRIC_OPTIONS.map(option => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setTrendMetric(option.value)}
                      className={cn(
                        'rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200',
                        trendMetric === option.value
                          ? 'bg-sky-500 text-white shadow-sm shadow-sky-200/70 dark:shadow-sky-900/40'
                          : 'bg-gray-100 text-gray-500 hover:bg-sky-50 hover:text-sky-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-sky-900/20 dark:hover:text-sky-300'
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {TREND_PERIOD_OPTIONS.map(option => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setTrendPeriod(option.value)}
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200',
                        trendPeriod === option.value
                          ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-200/70 dark:shadow-emerald-900/40'
                          : 'bg-gray-100 text-gray-500 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-300'
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                  <div className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                    <RefreshCw className={cn('h-3 w-3', fetchingTrends && 'animate-spin')} />
                    {days} дн.
                  </div>
                </div>
              </div>
            </div>
            <div className="grid gap-4 p-5 xl:grid-cols-[minmax(0,1fr)_260px]">
              <div className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4 dark:border-sky-900/30 dark:bg-sky-950/10">
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={trendData}>
                    <defs>
                      <linearGradient id="trendLineFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: '#9ca3af' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value) => formatTrendBucketLabel(value, trendPeriod)}
                      interval={Math.max(0, Math.floor(trendData.length / 8))}
                    />
                    <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(value: number | string | undefined) => [formatTrendValue(trendMetric, Number(value ?? 0)), selectedTrendMetric.label]}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.12)' }}
                    />
                    <Line type="monotone" dataKey="value" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 3, fill: '#0ea5e9' }} activeDot={{ r: 5 }} animationDuration={1400} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-gray-900/40">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">Сумма за период</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{formatTrendValue(trendMetric, trendTotal)}</p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">За последние {days} дней</p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-gray-900/40">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">Среднее значение</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{formatTrendValue(trendMetric, trendAverage)}</p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{trendPeriod === 'daily' ? 'На день' : trendPeriod === 'weekly' ? 'На неделю' : 'На месяц'}</p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-gray-900/40">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">Пиковая точка</p>
                    <span className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      trendChangePercent >= 0
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        : 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300'
                    )}>
                      {formatDeltaPercent(trendChangePercent)}
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                    {trendPeakPoint ? formatTrendValue(trendMetric, trendPeakPoint.value) : '0'}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {trendPeakPoint ? formatTrendBucketLabel(trendPeakPoint.date, trendPeriod) : 'Нет данных'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>
      )}

      {actionItems && (
        <FadeIn delay={205}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-amber-400 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <SectionHeader
                icon={TimerReset}
                title="Действия"
                subtitle="Кого и где нужно разбирать прямо сейчас"
                color="amber"
              />
              <div className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                <RefreshCw className={cn('h-3 w-3', fetchingActionItems && 'animate-spin')} />
                по текущим фильтрам
              </div>
            </div>
            <div className="grid gap-4 p-5 xl:grid-cols-2">
              {visibleActionSections.map(section => {
                const data = actionItems[section.key] as { count: number; items: any[] }
                const filteredItems = data.items.filter(item => matchesSearch(searchQuery, [
                  item.full_name,
                  item.store_name,
                  item.course_title,
                ]))
                const paginatedItems = paginateItems(filteredItems, actionPages[section.key], actionPageSize)
                return (
                  <div key={section.key} className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-700 dark:bg-gray-900/30">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{section.title}</p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{section.subtitle}</p>
                      </div>
                      <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-semibold', section.badgeClassName)}>
                        {filteredItems.length}{filteredItems.length !== data.count ? ` / ${data.count}` : ''}
                      </span>
                    </div>

                    {filteredItems.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-gray-200 bg-white/70 p-4 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-400">
                        По текущим фильтрам здесь ничего критичного не найдено.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {paginatedItems.items.map((item, index) => (
                          <div key={`${section.key}-${item.user_id}-${index}`} className="rounded-xl border border-white/80 bg-white/80 p-3 dark:border-gray-800 dark:bg-gray-800/60">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{item.full_name}</p>
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                  {item.store_name ?? 'Без магазина'}
                                  {item.course_title ? ` · ${item.course_title}` : ''}
                                </p>
                              </div>
                              {section.key === 'overdue_enrollments' && (
                                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-300">
                                  {item.days_overdue} дн
                                </span>
                              )}
                              {section.key === 'not_started_courses' && (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                  {item.days_since_assignment} дн
                                </span>
                              )}
                              {section.key === 'stalled_courses' && item.days_inactive !== null && (
                                <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                                  {item.days_inactive} дн
                                </span>
                              )}
                              {section.key === 'failed_quizzes' && (
                                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
                                  {item.failed_attempts} фейла
                                </span>
                              )}
                            </div>

                            <div className="mt-3 grid gap-2 text-xs text-gray-500 dark:text-gray-400 sm:grid-cols-2">
                              {section.key === 'overdue_enrollments' && (
                                <>
                                  <div>Дедлайн: <span className="font-medium text-gray-700 dark:text-gray-300">{formatCompactDate(item.deadline_at)}</span></div>
                                  <div>Прогресс: <span className="font-medium text-gray-700 dark:text-gray-300">{item.progress_percent}%</span></div>
                                </>
                              )}
                              {section.key === 'not_started_courses' && (
                                <>
                                  <div>Назначено: <span className="font-medium text-gray-700 dark:text-gray-300">{formatCompactDate(item.assigned_at)}</span></div>
                                  <div>Дедлайн: <span className="font-medium text-gray-700 dark:text-gray-300">{formatCompactDate(item.deadline_at)}</span></div>
                                </>
                              )}
                              {section.key === 'stalled_courses' && (
                                <>
                                  <div>Последняя активность: <span className="font-medium text-gray-700 dark:text-gray-300">{formatCompactDate(item.last_accessed_at)}</span></div>
                                  <div>Прогресс: <span className="font-medium text-gray-700 dark:text-gray-300">{item.progress_percent}%</span></div>
                                </>
                              )}
                              {section.key === 'failed_quizzes' && (
                                <>
                                  <div>Ср. балл: <span className="font-medium text-gray-700 dark:text-gray-300">{item.avg_score}</span></div>
                                  <div>Последняя попытка: <span className="font-medium text-gray-700 dark:text-gray-300">{formatCompactDate(item.last_attempt_at)}</span></div>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                        <PaginationControls
                          page={paginatedItems.page}
                          totalPages={paginatedItems.totalPages}
                          total={filteredItems.length}
                          pageSize={actionPageSize}
                          label={section.title}
                          onPageChange={(page) => setActionPages(prev => ({ ...prev, [section.key]: page }))}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </FadeIn>
      )}

      {(riskyCourses.length > 0 || weakestStores.length > 0) && (
        <FadeIn delay={210}>
          <div className="grid gap-4 xl:grid-cols-2">
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-red-400 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                <SectionHeader icon={ShieldAlert} title="Проблемные курсы" subtitle="Курсы с самым низким completion среди заметных по охвату" color="amber" />
                <span className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2.5 py-1 rounded-full">
                  {riskyCourses.length} курсов
                </span>
              </div>
              <div className="p-4 space-y-2.5">
                {paginatedRiskyCourses.items.map((course, i) => {
                  const severity =
                    course.completion_rate < 25 ? 'critical'
                    : course.completion_rate < 45 ? 'warning'
                    : 'normal'
                  return (
                    <div
                      key={course.course_id}
                      className={cn(
                        'rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md',
                        severity === 'critical'
                          ? 'border-red-200 bg-red-50/60 dark:border-red-900/30 dark:bg-red-950/10'
                          : severity === 'warning'
                            ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900/30 dark:bg-amber-950/10'
                            : 'border-gray-100 bg-gray-50/60 dark:border-gray-700 dark:bg-gray-900/30'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className={cn(
                          'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-sm font-bold',
                          severity === 'critical'
                            ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300'
                            : severity === 'warning'
                              ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300'
                              : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                        )}>
                          {paginatedRiskyCourses.startIndex + i + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-gray-800 dark:text-white">{course.title}</p>
                              <p className="mt-1 text-xs text-gray-400">
                                {course.learners} учеников · {course.completed} завершили · {course.total_hours > 0 ? `${course.total_hours} ч суммарно` : 'время ещё не накоплено'}
                              </p>
                            </div>
                            <span className={cn(
                              'rounded-full px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap',
                              severity === 'critical'
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                                : severity === 'warning'
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                            )}>
                              {Math.round(course.completion_rate)}%
                            </span>
                          </div>
                          <div className="mt-3 flex items-center gap-3">
                            <div className="h-2 flex-1 rounded-full bg-white/80 dark:bg-gray-800 overflow-hidden">
                              <div
                                className={cn(
                                  'h-full rounded-full',
                                  severity === 'critical'
                                    ? 'bg-gradient-to-r from-red-400 to-red-500'
                                    : severity === 'warning'
                                      ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                                      : 'bg-gradient-to-r from-emerald-400 to-green-500'
                                )}
                                style={{ width: `${Math.min(course.completion_rate, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-400 tabular-nums min-w-[52px] text-right">
                              {Math.round(course.avg_progress)}% прогресс
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <PaginationControls
                  page={paginatedRiskyCourses.page}
                  totalPages={paginatedRiskyCourses.totalPages}
                  total={riskyCourses.length}
                  pageSize={listPageSize}
                  label="Проблемные курсы"
                  onPageChange={setRiskyCoursesPage}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-orange-400 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                <SectionHeader icon={Store} title="Слабые и сильные магазины" subtitle="Крайние точки по completion для быстрого разбора" color="amber" />
                <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30 px-2.5 py-1 rounded-full">
                  {filteredStoreData.length} магазинов
                </span>
              </div>
              <div className="grid gap-4 p-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red-500">Риск-зона</p>
                  {paginatedWeakestStores.items.map((store) => (
                    <div key={`weak-${store.store_name}`} className="rounded-2xl border border-red-200 bg-red-50/60 p-3.5 dark:border-red-900/30 dark:bg-red-950/10">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-800 dark:text-white">{store.store_name}</p>
                          <p className="text-xs text-gray-400">{store.users_count} сотрудников</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-red-600 dark:text-red-300">{Math.round(store.avg_completion)}%</p>
                          <p className="text-[10px] text-gray-400">{formatPoints(store.total_points)} б.</p>
                        </div>
                      </div>
                      <div className="mt-3 h-2 rounded-full bg-white/80 dark:bg-gray-800 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-500" style={{ width: `${Math.min(store.avg_completion, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-500">Лидеры</p>
                  {paginatedStrongestStores.items.map((store) => (
                    <div key={`strong-${store.store_name}`} className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-900/30 dark:bg-emerald-950/10">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-800 dark:text-white">{store.store_name}</p>
                          <p className="text-xs text-gray-400">{store.users_count} сотрудников</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-300">{Math.round(store.avg_completion)}%</p>
                          <p className="text-[10px] text-gray-400">{formatPoints(store.total_points)} б.</p>
                        </div>
                      </div>
                      <div className="mt-3 h-2 rounded-full bg-white/80 dark:bg-gray-800 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-500" style={{ width: `${Math.min(store.avg_completion, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="px-4 pb-4">
                <PaginationControls
                  page={paginatedWeakestStores.page}
                  totalPages={paginatedWeakestStores.totalPages}
                  total={weakestStores.length}
                  pageSize={listPageSize}
                  label="Слабые и сильные магазины"
                  onPageChange={setStoreSpotlightPage}
                />
              </div>
            </div>
          </div>
        </FadeIn>
      )}

      {/* ══════════════ KPI CARDS ══════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <FadeIn delay={100}>
          <StatsCard title="Пользователей" value={formatPoints(totalUsers)} subtitle={`${formatPoints(activeUsers)} активных`}
            icon={<Users className="h-5 w-5" />} gradient="from-emerald-400 to-green-600"
            textColor="text-emerald-600 dark:text-emerald-400" blobColor="bg-emerald-100 dark:bg-emerald-800/30"
            hoverShadow="hover:shadow-emerald-200/60" hoverBorder="hover:border-t-emerald-400" overlayGradient="from-emerald-50/60" />
        </FadeIn>
        <FadeIn delay={180}>
          <StatsCard title="Курсы" value={publishedCourses} subtitle={`из ${totalCourses} всего`}
            icon={<BookOpen className="h-5 w-5" />} gradient="from-sky-400 to-blue-500"
            textColor="text-sky-600 dark:text-sky-400" blobColor="bg-sky-100 dark:bg-sky-800/30"
            hoverShadow="hover:shadow-sky-200/60" hoverBorder="hover:border-t-sky-400" overlayGradient="from-sky-50/60" />
        </FadeIn>
        <FadeIn delay={260}>
          <StatsCard title="Ср. завершение" value={`${avgCompletion}%`}
            icon={<Target className="h-5 w-5" />} gradient="from-violet-400 to-purple-600"
            textColor="text-violet-600 dark:text-violet-400" blobColor="bg-violet-100 dark:bg-violet-800/30"
            hoverShadow="hover:shadow-violet-200/60" hoverBorder="hover:border-t-violet-400" overlayGradient="from-violet-50/60" />
        </FadeIn>
        <FadeIn delay={340}>
          <StatsCard title="Выдано баллов" value={formatPoints(totalPointsIssued)}
            icon={<Trophy className="h-5 w-5" />} gradient="from-amber-400 to-orange-500"
            textColor="text-amber-600 dark:text-amber-400" blobColor="bg-amber-100 dark:bg-amber-800/30"
            hoverShadow="hover:shadow-amber-200/60" hoverBorder="hover:border-t-amber-400" overlayGradient="from-amber-50/60" />
        </FadeIn>
      </div>

      {/* ══════════════ LEARNING FUNNEL ══════════════ */}
      {funnel && (
        <FadeIn delay={400}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-violet-400 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700">
              <SectionHeader icon={Activity} title="Воронка обучения" subtitle="Путь сотрудника от регистрации до завершения" color="violet" />
            </div>
            <div className="p-5">
              <div className="flex gap-3 items-stretch">
                {[
                  { label: 'Всего', count: funnel.total_users, percent: 100, color: 'border-gray-200 dark:border-gray-600 bg-gray-50/50 dark:bg-gray-700/30' },
                  { label: 'Записаны', count: funnel.enrolled, percent: funnel.total_users > 0 ? Math.round(funnel.enrolled / funnel.total_users * 100) : 0, color: 'border-sky-200 dark:border-sky-800/40 bg-sky-50/50 dark:bg-sky-900/10' },
                  { label: 'Начали', count: funnel.started, percent: funnel.total_users > 0 ? Math.round(funnel.started / funnel.total_users * 100) : 0, color: 'border-violet-200 dark:border-violet-800/40 bg-violet-50/50 dark:bg-violet-900/10' },
                  { label: 'Завершили', count: funnel.completed, percent: funnel.total_users > 0 ? Math.round(funnel.completed / funnel.total_users * 100) : 0, color: 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-900/10' },
                ].map((step, i) => (
                  <FunnelStep key={step.label} {...step} delay={450 + i * 100} />
                ))}
              </div>
              {/* Connecting arrows */}
              <div className="flex gap-3 mt-3">
                {funnel.enrolled > 0 && funnel.total_users > 0 && (
                  <div className="flex-1 text-center text-xs text-gray-400">
                    <ArrowDownRight className="h-3 w-3 inline mr-0.5" />
                    {Math.round(funnel.enrolled / funnel.total_users * 100)}% записались
                  </div>
                )}
                {funnel.started > 0 && funnel.enrolled > 0 && (
                  <div className="flex-1 text-center text-xs text-gray-400">
                    <ArrowDownRight className="h-3 w-3 inline mr-0.5" />
                    {Math.round(funnel.started / funnel.enrolled * 100)}% начали
                  </div>
                )}
                {funnel.completed > 0 && funnel.started > 0 && (
                  <div className="flex-1 text-center text-xs text-emerald-500">
                    <CheckCircle2 className="h-3 w-3 inline mr-0.5" />
                    {Math.round(funnel.completed / funnel.started * 100)}% завершили
                  </div>
                )}
              </div>
            </div>
          </div>
        </FadeIn>
      )}

      {/* ══════════════ SCORM STATS ══════════════ */}
      {scorm && (
        <FadeIn delay={500}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-purple-400 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <SectionHeader icon={MonitorPlay} title="SCORM аналитика" subtitle="Интерактивные обучающие пакеты" color="violet" />
              <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/30 px-2.5 py-1 rounded-full">
                {scorm.total_modules} модулей
              </span>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
                {[
                  { label: 'Запусков', value: scorm.total_launches, icon: MousePointerClick, color: 'text-violet-600 dark:text-violet-400' },
                  { label: 'Завершений', value: scorm.total_completions, icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400' },
                  { label: 'Сдали', value: scorm.total_passed, icon: Award, color: 'text-sky-600 dark:text-sky-400' },
                  { label: 'Ср. балл', value: scorm.avg_score, icon: Target, color: 'text-amber-600 dark:text-amber-400' },
                  { label: 'Ср. время', value: `${Math.round(scorm.avg_time_minutes)} мин`, icon: Clock, color: 'text-teal-600 dark:text-teal-400' },
                ].map(item => (
                  <div key={item.label} className="rounded-xl border border-gray-100 dark:border-gray-700 p-3 hover:border-violet-200 dark:hover:border-violet-800/40 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                    <div className="flex items-center gap-1.5 mb-1">
                      <item.icon className={cn('h-3.5 w-3.5', item.color)} />
                      <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">{item.label}</span>
                    </div>
                    <p className={cn('text-xl font-bold', item.color)}>
                      {typeof item.value === 'number' ? formatPoints(item.value) : item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* SCORM completion/pass rate bars */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400 font-medium">Завершаемость</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{scorm.completion_rate}%</span>
                  </div>
                  <AnimatedBar value={scorm.completion_rate} color="bg-gradient-to-r from-emerald-400 to-emerald-500" delay={200} />
                  <p className="text-[10px] text-gray-400">{formatPoints(scorm.total_completions)} из {formatPoints(scorm.total_launches)} запусков</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400 font-medium">Процент сдачи</span>
                    <span className="font-bold text-sky-600 dark:text-sky-400">{scorm.pass_rate}%</span>
                  </div>
                  <AnimatedBar value={scorm.pass_rate} color="bg-gradient-to-r from-sky-400 to-sky-500" delay={300} />
                  <p className="text-[10px] text-gray-400">{formatPoints(scorm.total_passed)} из {formatPoints(scorm.total_completions)} завершённых</p>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>
      )}

      {/* ══════════════ MODULE TYPES BREAKDOWN + QUIZ ══════════════ */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Module types */}
        <FadeIn delay={600}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-sky-400 shadow-sm overflow-hidden h-full">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
              <SectionHeader icon={Layers} title="Типы контента" subtitle="Модули по типам" color="sky" />
            </div>
            <div className="p-5">
              {displayModuleTypes.length > 0 ? (
                <div className="space-y-3">
                  {displayModuleTypes
                    .sort((a, b) => b.completions - a.completions)
                    .map((mt, i) => {
                      const Icon = MODULE_ICONS[mt.type] || FileText
                      const color = MODULE_COLORS[mt.type] || '#6b7280'
                      const maxCompletions = Math.max(...displayModuleTypes.map(m => m.completions), 1)
                      const barPercent = (mt.completions / maxCompletions) * 100

                      return (
                        <div key={mt.type} className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-200">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${color}20` }}>
                            <Icon className="h-4 w-4" style={{ color }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-semibold text-gray-800 dark:text-white">{mt.label}</span>
                              <div className="flex items-center gap-2 text-xs text-gray-400">
                                <span>{mt.total_modules} мод.</span>
                                <span className="font-bold" style={{ color }}>{formatPoints(mt.completions)}</span>
                              </div>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-1000 ease-out"
                                style={{ width: `${barPercent}%`, backgroundColor: color }}
                              />
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-400">
                              <span>{mt.unique_learners} учеников</span>
                              {mt.avg_score > 0 && <span>ср. {mt.avg_score} баллов</span>}
                              {mt.avg_time_minutes > 0 && <span>{Math.round(mt.avg_time_minutes)} мин</span>}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                </div>
              ) : (
                <p className="text-sm text-gray-400 text-center py-8">Нет данных по выбранному типу контента</p>
              )}
            </div>
          </div>
        </FadeIn>

        {/* Quiz + pie chart */}
        <FadeIn delay={680}>
          <div className="space-y-4 h-full flex flex-col">
            {/* Quiz stats card */}
            {learning?.quiz_stats && (
              <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                  <SectionHeader icon={Brain} title="Тестирование" subtitle="Результаты всех тестов" color="emerald" />
                </div>
                <div className="p-5">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="text-center p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/30">
                      <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{formatPoints(learning.quiz_stats.total_attempts)}</p>
                      <p className="text-[10px] text-gray-400 font-medium mt-0.5">ПОПЫТОК</p>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-sky-50/50 dark:bg-sky-900/10 border border-sky-100 dark:border-sky-800/30">
                      <p className="text-xl font-bold text-sky-600 dark:text-sky-400">{learning.quiz_stats.pass_rate}%</p>
                      <p className="text-[10px] text-gray-400 font-medium mt-0.5">СДАЛИ</p>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30">
                      <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{learning.quiz_stats.avg_score}</p>
                      <p className="text-[10px] text-gray-400 font-medium mt-0.5">СР. БАЛЛ</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Completion distribution pie */}
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-teal-400 shadow-sm overflow-hidden flex-1">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                <SectionHeader icon={Award} title="Завершение по магазинам" color="emerald" />
              </div>
              <div className="p-4 flex items-center justify-center">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={filteredStoreData.map(s => ({ name: s.store_name, value: Math.round(s.avg_completion) }))}
                      dataKey="value" nameKey="name" cx="50%" cy="50%"
                      innerRadius={45} outerRadius={80} paddingAngle={3}
                      animationBegin={400} animationDuration={1200}
                      label={({ value }) => `${value}%`} labelLine={{ stroke: '#d1d5db', strokeWidth: 1 }}
                    >
                      {filteredStoreData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="none" />)}
                    </Pie>
                    <Tooltip formatter={(v: unknown) => [`${v}%`, 'Завершение']} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.12)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="px-4 pb-4 flex flex-wrap gap-2 justify-center">
                {filteredStoreData.map((s, i) => (
                  <div key={s.store_name} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-[10px] text-gray-500 dark:text-gray-400">{s.store_name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </FadeIn>
      </div>

      {/* ══════════════ DAILY ACTIVITY CHART ══════════════ */}
      {learning?.daily_activity && learning.daily_activity.length > 0 && (
        <FadeIn delay={750}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <SectionHeader icon={Activity} title="Активность обучения" subtitle={`Завершения модулей и активные ученики за ${days} дн.`} color="emerald" />
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5"><div className="w-3 h-1.5 rounded-full bg-emerald-400" /><span className="text-gray-400">Завершений</span></div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-1.5 rounded-full bg-sky-400" /><span className="text-gray-400">Учеников</span></div>
              </div>
            </div>
            <div className="p-5">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={learning.daily_activity}>
                  <defs>
                    <linearGradient id="completionsArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="learnersArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: '#9ca3af' }}
                    axisLine={false} tickLine={false}
                    tickFormatter={(v) => { const d = new Date(v); return `${d.getDate()}.${d.getMonth() + 1}` }}
                    interval={Math.max(0, Math.floor(learning.daily_activity.length / 8))}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="module_completions" stroke="#10b981" strokeWidth={2} fill="url(#completionsArea)" animationDuration={1500} />
                  <Area type="monotone" dataKey="active_learners" stroke="#0ea5e9" strokeWidth={2} fill="url(#learnersArea)" animationDuration={1500} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </FadeIn>
      )}

      {/* ══════════════ TOP COURSES ══════════════ */}
      {filteredCourseData.length > 0 && (
        <FadeIn delay={820}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-sky-400 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <SectionHeader icon={BookOpen} title="Топ курсы" subtitle="По количеству учеников" color="sky" />
              <span className="text-xs font-semibold text-gray-400 bg-gray-100 dark:bg-gray-700 px-2.5 py-1 rounded-full">
                {selectedCourse ? 'Выбранный курс' : `${filteredCourseData.length} в выборке`}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50/70 dark:bg-gray-800/80">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">#</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Курс</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ученики</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-32">Завершение</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ср. балл</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Время</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                  {paginatedTopCourses.items.map((course, i) => (
                    <tr key={course.course_id} className="group hover:bg-sky-50/40 dark:hover:bg-sky-900/10 transition-colors duration-200">
                      <td className="px-5 py-3.5">
                        <div className={cn(
                          'w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold',
                          paginatedTopCourses.startIndex + i < 3 ? 'bg-gradient-to-br from-sky-400 to-blue-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400',
                        )}>{paginatedTopCourses.startIndex + i + 1}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          {course.course_type === 'scorm' && <MonitorPlay className="h-3.5 w-3.5 text-violet-400 flex-shrink-0" />}
                          <span className="font-semibold text-gray-800 dark:text-gray-200 truncate max-w-[280px]">{course.title}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-gray-600 dark:text-gray-400">{course.learners}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                            <div className={cn(
                              'h-full rounded-full',
                              course.completion_rate >= 70 ? 'bg-emerald-400' : course.completion_rate >= 40 ? 'bg-amber-400' : 'bg-red-400',
                            )} style={{ width: `${Math.min(course.completion_rate, 100)}%` }} />
                          </div>
                          <span className={cn(
                            'text-xs font-bold tabular-nums min-w-[36px] text-right',
                            course.completion_rate >= 70 ? 'text-emerald-600 dark:text-emerald-400' : course.completion_rate >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-red-500',
                          )}>{Math.round(course.completion_rate)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {course.avg_score > 0 ? (
                          <span className={cn('font-semibold', course.avg_score >= 70 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400')}>
                            {course.avg_score}
                          </span>
                        ) : <span className="text-gray-300 dark:text-gray-600">—</span>}
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-gray-400 tabular-nums">
                        {course.total_hours > 0 ? `${course.total_hours} ч` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 pb-4">
              <PaginationControls
                page={paginatedTopCourses.page}
                totalPages={paginatedTopCourses.totalPages}
                total={filteredCourseData.length}
                pageSize={listPageSize}
                label="Топ курсы"
                onPageChange={setTopCoursesPage}
              />
            </div>
          </div>
        </FadeIn>
      )}


      {/* ══════════════ STORE RANKINGS ══════════════ */}
      <FadeIn delay={890}>
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
            <SectionHeader icon={Store} title="Рейтинг магазинов" subtitle="Завершение курсов, сотрудники, баллы" color="emerald" />
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-2.5 py-1 rounded-full">
              Ср. {Math.round(overview?.avg_completion_rate ?? 0)}%
            </span>
          </div>
          <div className="p-5 space-y-2.5">
            {paginatedStoreRankings.items.map((store, i) => {
                const avg = overview?.avg_completion_rate ?? 0
                const diff = store.avg_completion - avg
                const isAbove = diff >= 0
                const completionColor = store.avg_completion >= 70
                  ? 'bg-gradient-to-r from-emerald-400 to-emerald-500'
                  : store.avg_completion >= 40 ? 'bg-gradient-to-r from-amber-400 to-amber-500'
                  : 'bg-gradient-to-r from-red-400 to-red-500'

                return (
                  <div key={store.store_name} className={cn(
                    'group flex items-center gap-4 p-3 rounded-xl transition-all duration-300 hover:bg-gray-50 dark:hover:bg-gray-700/50',
                    paginatedStoreRankings.startIndex + i === 0 && 'bg-emerald-50/50 dark:bg-emerald-900/10 ring-1 ring-emerald-200/50 dark:ring-emerald-800/30',
                  )}>
                    <div className={cn(
                      'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold',
                      paginatedStoreRankings.startIndex + i === 0 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-white shadow-sm' :
                      paginatedStoreRankings.startIndex + i === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-white' :
                      paginatedStoreRankings.startIndex + i === 2 ? 'bg-gradient-to-br from-orange-300 to-orange-400 text-white' :
                      'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400',
                    )}>
                      {paginatedStoreRankings.startIndex + i === 0 ? <Crown className="h-3.5 w-3.5" /> : paginatedStoreRankings.startIndex + i + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-semibold text-gray-800 dark:text-white truncate">{store.store_name}</span>
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            'text-sm font-bold tabular-nums',
                            store.avg_completion >= 70 ? 'text-emerald-600 dark:text-emerald-400'
                              : store.avg_completion >= 40 ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-500 dark:text-red-400'
                          )}>{Math.round(store.avg_completion)}%</span>
                          <span className={cn(
                            'text-[10px] font-semibold flex items-center gap-0.5 px-1.5 py-0.5 rounded-full',
                            isAbove ? 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30'
                              : 'text-red-500 bg-red-50 dark:text-red-400 dark:bg-red-900/30'
                          )}>
                            {isAbove ? <ArrowUpRight className="h-2.5 w-2.5" /> : <ArrowDownRight className="h-2.5 w-2.5" />}
                            {Math.abs(Math.round(diff))}
                          </span>
                        </div>
                      </div>
                      <AnimatedBar value={store.avg_completion} color={completionColor} delay={i * 80} />
                    </div>

                    <div className="flex-shrink-0 text-right hidden sm:block space-y-0.5">
                      <p className="text-xs text-gray-500 dark:text-gray-400">{store.users_count} чел.</p>
                      <p className="text-xs text-gray-400">{formatPoints(store.total_points)} б.</p>
                    </div>
                  </div>
                )
              })}
            <PaginationControls
              page={paginatedStoreRankings.page}
              totalPages={paginatedStoreRankings.totalPages}
              total={rankedStores.length}
              pageSize={listPageSize}
              label="Рейтинг магазинов"
              onPageChange={setStoreRankingPage}
            />
          </div>
        </div>
      </FadeIn>

      {/* ══════════════ STORE CHARTS ══════════════ */}
      <div className="grid md:grid-cols-2 gap-4">
        <FadeIn delay={950}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-sky-400 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
              <SectionHeader icon={Users} title="Сотрудники по магазинам" color="sky" />
            </div>
            <div className="p-5">
              <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={filteredStoreData} barCategoryGap="20%">
                  <defs>
                    <linearGradient id="usersGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={1} />
                      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="store_name" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip suffix=" чел." />} cursor={{ fill: 'rgba(56,189,248,0.06)' }} />
                  <Bar dataKey="users_count" fill="url(#usersGrad2)" radius={[8, 8, 0, 0]} animationDuration={1200} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={1020}>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-amber-400 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
              <SectionHeader icon={TrendingUp} title="Баллы по магазинам" color="amber" />
            </div>
            <div className="p-5">
              <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={filteredStoreData} barCategoryGap="20%">
                  <defs>
                    <linearGradient id="pointsGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fbbf24" stopOpacity={1} />
                      <stop offset="100%" stopColor="#d97706" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="store_name" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip suffix=" баллов" />} cursor={{ fill: 'rgba(251,191,36,0.06)' }} />
                  <Bar dataKey="total_points" fill="url(#pointsGrad2)" radius={[8, 8, 0, 0]} animationDuration={1200} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </FadeIn>
      </div>

    </div>
  )
}
