'use client'

import { useState, useEffect, useRef } from 'react'
import { useEnrollments, useBulkEnroll, useCancelEnrollment } from '@/lib/hooks/useEnrollments'
import { useLearningPaths } from '@/lib/hooks/useLearningPaths'
import { EnrollmentDetail, BulkEnrollmentCreate } from '@/lib/types/learning-path'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  Dialog, DialogContent, DialogTitle,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Search, UserCheck, Plus, Clock, CheckCircle2,
  AlertTriangle, XCircle, Users, TrendingUp,
  X, CalendarDays, Route, Loader2,
  ChevronLeft, ChevronRight, ArrowUpRight,
  Timer, BarChart3, Target, Flame,
} from 'lucide-react'
import { toast } from 'sonner'

// ── Constants ────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; dot: string; bg: string }> = {
  assigned:    { label: 'Назначен',    color: 'text-sky-600 dark:text-sky-400',     dot: 'bg-sky-500',     bg: 'bg-sky-50 dark:bg-sky-900/20 ring-1 ring-sky-200/60 dark:ring-sky-800/60' },
  in_progress: { label: 'В процессе',  color: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500',   bg: 'bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-200/60 dark:ring-amber-800/60' },
  completed:   { label: 'Завершён',    color: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20 ring-1 ring-emerald-200/60 dark:ring-emerald-800/60' },
  overdue:     { label: 'Просрочен',   color: 'text-red-600 dark:text-red-400',     dot: 'bg-red-500',     bg: 'bg-red-50 dark:bg-red-900/20 ring-1 ring-red-200/60 dark:ring-red-800/60' },
  cancelled:   { label: 'Отменён',     color: 'text-gray-500 dark:text-gray-400',   dot: 'bg-gray-400',    bg: 'bg-gray-50 dark:bg-gray-800/40 ring-1 ring-gray-200/60 dark:ring-gray-700' },
}

const PROGRESS_COLORS = [
  { min: 0,   bar: 'bg-gradient-to-r from-sky-400 to-blue-500',   text: 'text-sky-600' },
  { min: 30,  bar: 'bg-gradient-to-r from-amber-400 to-orange-500', text: 'text-amber-600' },
  { min: 60,  bar: 'bg-gradient-to-r from-lime-400 to-green-500',   text: 'text-lime-600' },
  { min: 90,  bar: 'bg-gradient-to-r from-emerald-400 to-green-600', text: 'text-emerald-600' },
]

function getProgressStyle(pct: number) {
  return [...PROGRESS_COLORS].reverse().find(c => pct >= c.min) ?? PROGRESS_COLORS[0]
}

const AVATAR_GRADIENTS = [
  'from-sky-400 to-blue-600',
  'from-violet-400 to-purple-600',
  'from-rose-400 to-pink-600',
  'from-amber-400 to-orange-600',
  'from-emerald-400 to-green-600',
  'from-cyan-400 to-teal-600',
]

function getAvatarGradient(id: number) {
  return AVATAR_GRADIENTS[id % AVATAR_GRADIENTS.length]
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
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
    const duration = 500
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

// ── FilterChip ───────────────────────────────────────────────────────────────

function FilterChip({ label, active, onClear }: { label: string; active: boolean; onClear: () => void }) {
  if (!active) return null
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 ring-1 ring-emerald-200/60 dark:ring-emerald-800/60 animate-in fade-in slide-in-from-left-2 duration-200">
      {label}
      <button onClick={onClear} className="hover:bg-emerald-200/60 dark:hover:bg-emerald-800/60 rounded-full p-0.5 transition-colors">
        <X className="h-3 w-3" />
      </button>
    </span>
  )
}

// ── ToggleSwitch ─────────────────────────────────────────────────────────────

function ToggleSwitch({ checked, onChange, label, icon: Icon, color = 'emerald' }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; icon?: React.ElementType; color?: string
}) {
  const colors: Record<string, { on: string; ring: string }> = {
    emerald: { on: 'bg-emerald-500', ring: 'ring-emerald-400/30' },
    red:     { on: 'bg-red-500',     ring: 'ring-red-400/30' },
    amber:   { on: 'bg-amber-500',   ring: 'ring-amber-400/30' },
  }
  const c = colors[color] ?? colors.emerald

  return (
    <label className="flex items-center gap-2.5 cursor-pointer group">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative w-10 h-[22px] rounded-full transition-all duration-300 flex-shrink-0',
          checked ? `${c.on} shadow-sm ${c.ring} ring-4` : 'bg-gray-200 dark:bg-gray-600',
        )}
      >
        <div className={cn(
          'absolute top-[3px] w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300',
          checked ? 'left-[22px]' : 'left-[3px]',
        )} />
      </button>
      <div className="flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors" />}
        <span className="text-sm text-gray-600 dark:text-gray-300 group-hover:text-gray-800 dark:group-hover:text-gray-100 transition-colors whitespace-nowrap">{label}</span>
      </div>
    </label>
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
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25'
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

// ── EnrollmentCard ───────────────────────────────────────────────────────────

function EnrollmentCard({ enrollment, index, onCancel, cancelling }: {
  enrollment: EnrollmentDetail; index: number; onCancel: (id: number) => void; cancelling: boolean
}) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60 + index * 40)
    return () => clearTimeout(t)
  }, [index])

  const s = STATUS_CFG[enrollment.status] ?? STATUS_CFG.assigned
  const pStyle = getProgressStyle(enrollment.progress_percent)
  const userName = enrollment.user_name ?? `Пользователь #${enrollment.user_id}`
  const pathTitle = enrollment.learning_path_title ?? `Траектория #${enrollment.learning_path_id}`
  const canCancel = enrollment.status !== 'cancelled' && enrollment.status !== 'completed'

  return (
    <div className={cn(
      'group relative rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300',
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3',
    )}>
      <div className="flex items-center gap-4 p-4">
        {/* Avatar */}
        <div className={cn(
          'w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center flex-shrink-0 shadow-sm',
          getAvatarGradient(enrollment.user_id),
        )}>
          <span className="text-xs font-bold text-white">{getInitials(userName)}</span>
        </div>

        {/* User & Path */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">{userName}</p>
            <span className="text-[10px] text-gray-400 font-mono">#{enrollment.id}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Route className="h-3 w-3 text-gray-400 flex-shrink-0" />
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{pathTitle}</p>
          </div>
        </div>

        {/* Progress */}
        <div className="w-36 flex-shrink-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className={cn('text-xs font-bold tabular-nums', pStyle.text)}>{enrollment.progress_percent}%</span>
            <span className="text-[10px] text-gray-400">
              {enrollment.completed_courses}/{enrollment.total_courses} курсов
            </span>
          </div>
          <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all duration-700 ease-out', pStyle.bar)}
              style={{ width: `${Math.min(enrollment.progress_percent, 100)}%` }}
            />
          </div>
        </div>

        {/* Status */}
        <div className="flex-shrink-0">
          <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg', s.bg, s.color)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', s.dot)} />
            {s.label}
          </span>
        </div>

        {/* Deadline */}
        <div className="w-28 flex-shrink-0 text-right">
          {enrollment.deadline_at ? (
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {new Date(enrollment.deadline_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: '2-digit' })}
              </p>
              {enrollment.days_remaining !== null && (
                <p className={cn(
                  'text-[11px] font-medium mt-0.5',
                  enrollment.is_overdue
                    ? 'text-red-500'
                    : enrollment.days_remaining <= 3
                      ? 'text-amber-500'
                      : 'text-gray-400',
                )}>
                  {enrollment.is_overdue ? 'Просрочено' : `${enrollment.days_remaining} дн`}
                </p>
              )}
            </div>
          ) : (
            <span className="text-xs text-gray-300 dark:text-gray-600">—</span>
          )}
        </div>

        {/* Cancel */}
        <div className="w-24 flex-shrink-0 flex justify-end">
          {canCancel ? (
            <button
              onClick={e => { e.stopPropagation(); onCancel(enrollment.id) }}
              disabled={cancelling}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl
                bg-gray-50 text-gray-400 opacity-0 group-hover:opacity-100
                hover:bg-red-50 hover:text-red-600
                dark:bg-gray-700/50 dark:hover:bg-red-900/20 dark:hover:text-red-400
                transition-all duration-200 active:scale-[0.97]"
            >
              <XCircle className="h-3.5 w-3.5" />
              Отменить
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

// ── Skeleton ─────────────────────────────────────────────────────────────────

function EnrollmentSkeleton() {
  return (
    <div className="rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm p-4">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-700 animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-36 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
          <div className="h-3 w-48 bg-gray-50 dark:bg-gray-700/50 rounded-lg animate-pulse" />
        </div>
        <div className="w-36 space-y-1.5">
          <div className="h-3 w-full bg-gray-50 dark:bg-gray-700/50 rounded animate-pulse" />
          <div className="h-1.5 w-full bg-gray-100 dark:bg-gray-700 rounded-full animate-pulse" />
        </div>
        <div className="h-7 w-24 bg-gray-50 dark:bg-gray-700/50 rounded-lg animate-pulse" />
        <div className="w-28 flex justify-end"><div className="h-4 w-16 bg-gray-50 dark:bg-gray-700/50 rounded animate-pulse" /></div>
        <div className="w-24" />
      </div>
    </div>
  )
}

// ── Bulk Enroll Dialog ───────────────────────────────────────────────────────

function BulkEnrollDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: pathsData } = useLearningPaths({ page_size: 100 })
  const paths = pathsData?.items?.filter(p => p.status === 'published') ?? []

  const [form, setForm] = useState<BulkEnrollmentCreate>({
    learning_path_id: 0,
    user_ids: [],
    deadline_days: 30,
    send_notification: true,
  })
  const [userIdsInput, setUserIdsInput] = useState('')

  const set = <K extends keyof BulkEnrollmentCreate>(k: K, v: BulkEnrollmentCreate[K]) =>
    setForm(f => ({ ...f, [k]: v }))

  const bulkMutation = useBulkEnroll()

  const handleSubmit = () => {
    const userIds = userIdsInput
      .split(/[,\s\n]+/)
      .map(s => parseInt(s.trim(), 10))
      .filter(n => !isNaN(n) && n > 0)

    if (!form.learning_path_id) {
      toast.error('Выберите траекторию обучения')
      return
    }
    if (userIds.length === 0 && !form.role_id && !form.store_id) {
      toast.error('Укажите пользователей, роль или магазин')
      return
    }

    const payload: BulkEnrollmentCreate = {
      ...form,
      user_ids: userIds.length > 0 ? userIds : undefined,
    }

    bulkMutation.mutate(payload, {
      onSuccess: (res) => {
        toast.success(`Назначено: ${res.enrolled_count} пользователей`)
        onClose()
        setForm({ learning_path_id: 0, user_ids: [], deadline_days: 30, send_notification: true })
        setUserIdsInput('')
      },
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка назначения'),
    })
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-xl w-full p-0 gap-0 overflow-hidden rounded-2xl border-0 shadow-2xl">
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-5">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.12),transparent_70%)]" />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Users className="h-5 w-5 text-white" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-white">
                  Массовое назначение
                </DialogTitle>
                <p className="text-emerald-100 text-xs mt-0.5">Назначьте траекторию группе пользователей</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-all hover:rotate-90 duration-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5 overflow-y-auto max-h-[65vh]">
          {/* Learning path select */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Route className="h-3.5 w-3.5 text-emerald-500" />
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Траектория обучения *</p>
            </div>
            <Select
              value={form.learning_path_id ? String(form.learning_path_id) : '0'}
              onValueChange={v => set('learning_path_id', Number(v))}
            >
              <SelectTrigger className="rounded-xl border-gray-200 dark:border-gray-600 h-11">
                <SelectValue placeholder="Выберите траекторию" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="0" disabled>Выберите траекторию</SelectItem>
                {paths.map(p => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.title_ru}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* User IDs */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-emerald-500" />
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">ID пользователей</p>
            </div>
            <textarea
              className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 px-4 py-3 min-h-[80px] resize-none focus:outline-none focus:ring-2 focus:ring-emerald-400/30 focus:border-emerald-300 placeholder:text-gray-400 transition-all"
              placeholder="Введите ID через запятую: 1, 2, 3..."
              value={userIdsInput}
              onChange={e => setUserIdsInput(e.target.value)}
            />
            <p className="text-[11px] text-gray-400">Или используйте роль / магазин ниже для автоматического назначения</p>
          </div>

          {/* Role & Store IDs */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Target className="h-3.5 w-3.5 text-violet-500" />
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">ID роли</p>
              </div>
              <Input
                type="number" min={0}
                className="rounded-xl border-gray-200 dark:border-gray-600 h-11 focus-visible:ring-emerald-400/30"
                placeholder="Необязательно"
                value={form.role_id ?? ''}
                onChange={e => set('role_id', e.target.value ? Number(e.target.value) : null)}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-3.5 w-3.5 text-blue-500" />
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">ID магазина</p>
              </div>
              <Input
                type="number" min={0}
                className="rounded-xl border-gray-200 dark:border-gray-600 h-11 focus-visible:ring-emerald-400/30"
                placeholder="Необязательно"
                value={form.store_id ?? ''}
                onChange={e => set('store_id', e.target.value ? Number(e.target.value) : null)}
              />
            </div>
          </div>

          {/* Deadline */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-3.5 w-3.5 text-amber-500" />
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Срок (дней)</p>
            </div>
            <div className="relative max-w-48">
              <Timer className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="number" min={1}
                className="pl-10 rounded-xl border-gray-200 dark:border-gray-600 h-11 focus-visible:ring-emerald-400/30"
                value={form.deadline_days ?? 30}
                onChange={e => set('deadline_days', Number(e.target.value))}
              />
            </div>
          </div>

          {/* Notification toggle */}
          <ToggleSwitch
            checked={form.send_notification ?? true}
            onChange={v => set('send_notification', v)}
            label="Отправить уведомление"
            color="emerald"
          />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-700 flex items-center gap-3 bg-gray-50/50 dark:bg-gray-800/50">
          <Button
            className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl h-11 font-medium shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.98]"
            onClick={handleSubmit}
            disabled={bulkMutation.isPending}
          >
            {bulkMutation.isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Назначение...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4" /> Назначить
              </span>
            )}
          </Button>
          <Button variant="outline" className="rounded-xl h-11 px-6 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={onClose}>
            Отмена
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function AdminEnrollmentsPage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const [search, setSearch]           = useState('')
  const [status, setStatus]           = useState<string>('all')
  const [pathId, setPathId]           = useState<string>('all')
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [page, setPage]               = useState(1)
  const [bulkOpen, setBulkOpen]       = useState(false)

  const PAGE_SIZE = 20

  const { data, isLoading } = useEnrollments({
    page,
    page_size: PAGE_SIZE,
    learning_path_id: pathId !== 'all' ? Number(pathId) : undefined,
    status_filter: status !== 'all' ? status : undefined,
    overdue_only: overdueOnly || undefined,
  })

  const { data: pathsData } = useLearningPaths({ page_size: 100 })
  const paths = pathsData?.items ?? []

  const cancelMutation = useCancelEnrollment()

  const handleCancel = (id: number) => {
    cancelMutation.mutate(id, {
      onSuccess: () => toast.success('Назначение отменено'),
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
    })
  }

  const total       = data?.total ?? 0
  const items       = data?.items ?? []
  const inProgress  = items.filter(e => e.status === 'in_progress').length
  const completed   = items.filter(e => e.status === 'completed').length
  const overdue     = items.filter(e => e.is_overdue).length

  const hasFilters = status !== 'all' || pathId !== 'all' || overdueOnly
  const activePathLabel = pathId !== 'all' ? paths.find(p => String(p.id) === pathId)?.title_ru : null

  return (
    <div className={cn(
      'space-y-6 max-w-7xl transition-all duration-700',
      mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
    )}>

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25 flex-shrink-0">
            <UserCheck className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
              Назначения
            </h1>
            <p className="text-gray-400 text-sm mt-0.5">
              <AnimatedNumber value={total} className="font-semibold text-gray-600 dark:text-gray-300" /> назначений на платформе
            </p>
          </div>
        </div>
        <Button
          onClick={() => setBulkOpen(true)}
          className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl shadow-lg shadow-emerald-500/20 h-11 px-5 font-medium transition-all active:scale-[0.97] group"
        >
          <Plus className="h-4 w-4 transition-transform group-hover:rotate-90 duration-300" /> Назначить
        </Button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Всего"      value={total}      icon={UserCheck}    gradient="linear-gradient(135deg, #64748b, #475569)" delay={0}   />
        <StatCard label="В процессе" value={inProgress} icon={TrendingUp}   gradient="linear-gradient(135deg, #f59e0b, #d97706)" delay={80}  />
        <StatCard label="Завершено"  value={completed}  icon={CheckCircle2} gradient="linear-gradient(135deg, #10b981, #059669)" delay={160} />
        <StatCard label="Просрочено" value={overdue}    icon={AlertTriangle} gradient="linear-gradient(135deg, #ef4444, #dc2626)" delay={240} />
      </div>

      {/* ── Filters ── */}
      <div className="rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm overflow-hidden">
        <div className="flex gap-3 flex-wrap items-center p-4">
          <div className="relative flex-1 min-w-52">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Поиск по имени..."
              className="pl-10 h-11 border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30 rounded-xl bg-gray-50/50 dark:bg-gray-900/30"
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

          <ToggleSwitch
            checked={overdueOnly}
            onChange={v => { setOverdueOnly(v); setPage(1) }}
            label="Только просроченные"
            icon={Flame}
            color="red"
          />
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
              label="Просроченные"
              active={overdueOnly}
              onClear={() => setOverdueOnly(false)}
            />
          </div>
        )}
      </div>

      {/* ── List ── */}
      <div className="space-y-2">
        {/* Column headers */}
        <div className="px-4 py-2 flex items-center gap-4 text-[11px] font-semibold text-gray-400 uppercase tracking-widest">
          <div className="w-10" />
          <div className="flex-1">Пользователь</div>
          <div className="w-36 text-center">Прогресс</div>
          <div className="w-[106px] text-center">Статус</div>
          <div className="w-28 text-right">Дедлайн</div>
          <div className="w-24" />
        </div>

        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => <EnrollmentSkeleton key={i} />)
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm py-20 flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30 flex items-center justify-center">
              <UserCheck className="h-8 w-8 text-emerald-400" />
            </div>
            <div className="text-center">
              <p className="text-gray-600 dark:text-gray-300 font-medium">Назначений не найдено</p>
              <p className="text-sm text-gray-400 mt-1">Создайте первое назначение для сотрудников</p>
            </div>
            <Button
              onClick={() => setBulkOpen(true)}
              className="mt-2 gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl h-10 px-5 shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.97]"
            >
              <Plus className="h-4 w-4" /> Создать назначение
            </Button>
          </div>
        ) : (
          items.map((e, i) => (
            <EnrollmentCard
              key={e.id}
              enrollment={e}
              index={i}
              onCancel={handleCancel}
              cancelling={cancelMutation.isPending}
            />
          ))
        )}
      </div>

      {/* ── Pagination ── */}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400">
            Показано {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} из {total}
          </p>
          <Pagination page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />
        </div>
      )}

      {/* ── Bulk Enroll Dialog ── */}
      <BulkEnrollDialog open={bulkOpen} onClose={() => setBulkOpen(false)} />
    </div>
  )
}
