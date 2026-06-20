'use client'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

type Tone = 'emerald' | 'amber' | 'sky' | 'violet' | 'rose' | 'slate'

const METRIC_TONES: Record<Tone, string> = {
  emerald: 'from-emerald-50 via-white to-green-100/80 dark:from-emerald-950/20 dark:via-gray-900 dark:to-green-900/10',
  amber: 'from-amber-50 via-white to-orange-100/80 dark:from-amber-950/20 dark:via-gray-900 dark:to-orange-900/10',
  sky: 'from-sky-50 via-white to-blue-100/80 dark:from-sky-950/20 dark:via-gray-900 dark:to-blue-900/10',
  violet: 'from-violet-50 via-white to-purple-100/80 dark:from-violet-950/20 dark:via-gray-900 dark:to-purple-900/10',
  rose: 'from-rose-50 via-white to-pink-100/80 dark:from-rose-950/20 dark:via-gray-900 dark:to-pink-900/10',
  slate: 'from-slate-50 via-white to-slate-100/90 dark:from-slate-900 dark:via-gray-900 dark:to-slate-800/80',
}

const ICON_TONES: Record<Tone, string> = {
  emerald: 'from-emerald-500 to-green-600',
  amber: 'from-amber-500 to-orange-600',
  sky: 'from-sky-500 to-blue-600',
  violet: 'from-violet-500 to-purple-600',
  rose: 'from-rose-500 to-pink-600',
  slate: 'from-slate-500 to-slate-700',
}

const STATUS_TONES: Record<Tone, string> = {
  emerald: 'border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300',
  amber: 'border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300',
  sky: 'border-sky-200/70 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/20 dark:text-sky-300',
  violet: 'border-violet-200/70 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/20 dark:text-violet-300',
  rose: 'border-rose-200/70 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-300',
  slate: 'border-slate-200/70 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300',
}

export function formatGradeDate(value: string | null, locale: string) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(locale)
}

export function scoreTone(score: number | null) {
  if (score === null) return STATUS_TONES.slate
  if (score >= 85) return STATUS_TONES.emerald
  if (score >= 70) return STATUS_TONES.sky
  if (score >= 50) return STATUS_TONES.amber
  return STATUS_TONES.rose
}

export function SurfaceCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[30px] border border-white/70 bg-white/90 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.18)] backdrop-blur dark:border-gray-800/80 dark:bg-gray-900/90',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  tone = 'emerald',
  description,
}: {
  label: string
  value: string | number
  icon: LucideIcon
  tone?: Tone
  description?: string
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[26px] border border-white/70 bg-gradient-to-br p-5 shadow-[0_18px_45px_-28px_rgba(15,23,42,0.35)] dark:border-white/10',
        METRIC_TONES[tone],
      )}
    >
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500/80 dark:text-white/70">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">{value}</p>
          {description ? <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{description}</p> : null}
        </div>
        <div className={cn('flex h-12 w-12 items-center justify-center rounded-[18px] bg-gradient-to-br text-white shadow-lg', ICON_TONES[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-gray-100 px-6 py-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 h-10 w-1.5 rounded-full bg-gradient-to-b from-emerald-500 to-teal-600" />
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
          {description ? <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p> : null}
        </div>
      </div>
      {action}
    </div>
  )
}

export function ScoreBadge({
  score,
  suffix = '%',
  className,
}: {
  score: number | null
  suffix?: string
  className?: string
}) {
  return (
    <Badge
      variant="outline"
      className={cn('rounded-full px-3 py-1 text-xs font-semibold', scoreTone(score), className)}
    >
      {score === null ? '—' : `${score}${suffix}`}
    </Badge>
  )
}

export function StatusBadge({
  label,
  tone = 'slate',
  className,
}: {
  label: string
  tone?: Tone
  className?: string
}) {
  return (
    <Badge
      variant="outline"
      className={cn('rounded-full px-3 py-1 text-xs font-medium', STATUS_TONES[tone], className)}
    >
      {label}
    </Badge>
  )
}

export function EmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-gray-200 bg-gradient-to-br from-slate-50 to-white px-6 py-14 text-center dark:border-gray-800 dark:from-slate-950/30 dark:to-gray-900">
      <div className="h-14 w-14 rounded-2xl bg-slate-100 dark:bg-slate-800" />
      <p className="mt-4 text-base font-semibold text-gray-900 dark:text-white">{title}</p>
      <p className="mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">{description}</p>
    </div>
  )
}
