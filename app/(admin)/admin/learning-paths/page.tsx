'use client'

import { useState, useEffect, useRef } from 'react'
import { useLearningPaths, useCreateLearningPath, usePublishLearningPath } from '@/lib/hooks/useLearningPaths'
import { LearningPathCreate, LearningPathListItem } from '@/lib/types/learning-path'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useRouter } from 'next/navigation'
import {
  Search, Route, Plus, CheckCircle2,
  Clock, Shield, X, BookOpen, FolderOpen,
  ArrowRight, Sparkles, Eye, ListOrdered, AlertTriangle,
  Award, Calendar, ChevronLeft, ChevronRight, Layers,
  FileText,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

// ── Constants ────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60 dark:bg-emerald-900/30 dark:text-emerald-400 dark:ring-emerald-800',
  draft:     'bg-slate-50 text-slate-500 ring-1 ring-slate-200/60 dark:bg-slate-800/60 dark:text-slate-400 dark:ring-slate-700',
  archived:  'bg-amber-50 text-amber-600 ring-1 ring-amber-200/60 dark:bg-amber-900/30 dark:text-amber-400 dark:ring-amber-800',
}
const STATUS_DOT: Record<string, string> = {
  published: 'bg-emerald-500',
  draft:     'bg-slate-400',
  archived:  'bg-amber-500',
}
const STATUS_LABELS: Record<string, string> = {
  published: 'Опубликован',
  draft:     'Черновик',
  archived:  'Архив',
}

// ── Animated number ─────────────────────────────────────────────────────────

function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0)
  const prev = useRef(0)
  useEffect(() => {
    const from = prev.current, to = value
    if (from === to) { setDisplay(to); return }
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

// ── Stat card ───────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, gradient, delay }: {
  label: string; value: number; icon: React.ElementType; gradient: string; delay: number
}) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div className={cn(
      'relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700/60 shadow-sm p-5 transition-all duration-700',
      vis ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
    )}>
      <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full opacity-[0.06]" style={{ background: gradient }} />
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

// ── Path card ───────────────────────────────────────────────────────────────

function PathCard({ path, onPublish, onClick, delay }: {
  path: LearningPathListItem; onPublish: () => void; onClick: () => void; delay: number
}) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])

  const colors = [
    'from-emerald-400 via-green-500 to-teal-600',
    'from-sky-400 via-blue-500 to-indigo-600',
    'from-violet-400 via-purple-500 to-fuchsia-600',
    'from-amber-400 via-orange-500 to-red-500',
    'from-rose-400 via-pink-500 to-fuchsia-500',
    'from-cyan-400 via-teal-500 to-emerald-600',
  ]
  const gradient = colors[path.id % colors.length]

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative bg-white dark:bg-gray-800/80 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm overflow-hidden cursor-pointer transition-all duration-500',
        'hover:shadow-xl hover:shadow-emerald-500/5 hover:border-emerald-200 dark:hover:border-emerald-800/60 hover:-translate-y-1',
        vis ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6',
      )}
    >
      {/* Cover / gradient header */}
      <div className="relative h-32 overflow-hidden">
        {path.cover_url ? (
          <img src={path.cover_url} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${gradient} transition-all duration-500`}>
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
              <Route className="h-20 w-20 text-white transition-transform duration-700 group-hover:scale-110 group-hover:rotate-6" />
            </div>
            {/* Decorative circles */}
            <div className="absolute top-4 right-6 w-16 h-16 rounded-full bg-white/10" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 rounded-full bg-white/5" />
          </div>
        )}
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Status */}
        <div className="absolute top-3 left-3">
          <span className={cn('inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg font-semibold backdrop-blur-sm', STATUS_COLORS[path.status])}>
            <span className={cn('w-1.5 h-1.5 rounded-full', STATUS_DOT[path.status])} />
            {STATUS_LABELS[path.status] ?? path.status}
          </span>
        </div>

        {/* Type badge */}
        <div className="absolute top-3 right-3">
          <span className={cn(
            'inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg font-semibold backdrop-blur-sm',
            path.is_mandatory
              ? 'bg-rose-50/90 text-rose-600 ring-1 ring-rose-200/60'
              : 'bg-sky-50/90 text-sky-600 ring-1 ring-sky-200/60'
          )}>
            {path.is_mandatory ? <><Shield className="h-3 w-3" /> Обяз.</> : <><BookOpen className="h-3 w-3" /> Реком.</>}
          </span>
        </div>

        {/* Publish button overlay */}
        {path.status === 'draft' && (
          <div className="absolute bottom-3 right-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300" onClick={e => e.stopPropagation()}>
            <button
              onClick={onPublish}
              className="p-2 rounded-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm text-emerald-600 hover:bg-emerald-50 shadow-lg shadow-black/5 transition-all duration-200 hover:scale-110 active:scale-95"
              title="Опубликовать"
            >
              <CheckCircle2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-[14px] text-gray-900 dark:text-white truncate leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-200">
            {path.title_ru}
          </h3>
          {path.title_tj && (
            <p className="text-[11px] text-gray-400 mt-1 truncate">{path.title_tj}</p>
          )}
        </div>

        {/* Meta */}
        <div className="flex items-center gap-3 pt-1 border-t border-gray-50 dark:border-gray-700/40">
          <span className="flex items-center gap-1 text-[11px] text-gray-400">
            <Layers className="h-3 w-3" />
            {path.courses_count} курс.
          </span>
          <span className="flex items-center gap-1 text-[11px] text-gray-400">
            <Calendar className="h-3 w-3" />
            {path.estimated_days} дн.
          </span>
          <span className="ml-auto text-[10px] text-gray-300 dark:text-gray-600 font-mono tabular-nums">
            #{path.id}
          </span>
        </div>
      </div>

      {/* Hover arrow */}
      <div className="absolute bottom-4 right-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
        <ArrowRight className="h-4 w-4 text-emerald-500" />
      </div>
    </div>
  )
}

// ── Skeleton card ────────────────────────────────────────────────────────────

function PathCardSkeleton() {
  return (
    <div className="rounded-2xl border border-gray-100 dark:border-gray-700/60 bg-white dark:bg-gray-800/80 overflow-hidden">
      <Skeleton className="h-32 w-full rounded-none" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-5 w-3/4 rounded-lg" />
        <Skeleton className="h-3 w-1/2 rounded-lg" />
        <div className="flex gap-3 pt-2 border-t border-gray-50 dark:border-gray-700/40">
          <Skeleton className="h-3 w-16 rounded-lg" />
          <Skeleton className="h-3 w-16 rounded-lg" />
        </div>
      </div>
    </div>
  )
}

// ── Toggle switch ────────────────────────────────────────────────────────────

function ToggleSwitch({ checked, onChange, label, icon: Icon, description }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; icon?: React.ElementType; description?: string
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      className={cn(
        'flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all duration-300 active:scale-[0.98]',
        checked
          ? 'bg-emerald-50/50 border-emerald-200/60 dark:bg-emerald-900/10 dark:border-emerald-800/40'
          : 'bg-white border-gray-200 dark:bg-gray-800/80 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600',
      )}
    >
      {Icon && (
        <div className={cn(
          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors duration-300',
          checked ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-gray-100 dark:bg-gray-700/60',
        )}>
          <Icon className={cn('h-4 w-4 transition-colors duration-300', checked ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400')} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</p>
        {description && <p className="text-[11px] text-gray-400 mt-0.5">{description}</p>}
      </div>
      <div className={cn(
        'relative inline-flex h-6 w-10 items-center rounded-full transition-all duration-300 flex-shrink-0 shadow-inner',
        checked ? 'bg-gradient-to-r from-emerald-400 to-green-500' : 'bg-gray-200 dark:bg-gray-600',
      )}>
        <span className={cn(
          'inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-all duration-300',
          checked ? 'translate-x-5' : 'translate-x-1',
        )} />
      </div>
    </div>
  )
}

// ── Filter chip ──────────────────────────────────────────────────────────────

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg border font-medium bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800 animate-in fade-in zoom-in-90 duration-200">
      {label}
      <button onClick={onRemove} className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition-colors"><X className="h-3 w-3" /></button>
    </span>
  )
}

// ── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (p: number) => void }) {
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null
  const getPages = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
    const pages: (number | '...')[] = []
    if (page <= 4) pages.push(1, 2, 3, 4, 5, '...', totalPages)
    else if (page >= totalPages - 3) pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
    else pages.push(1, '...', page - 1, page, page + 1, '...', totalPages)
    return pages
  }
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-sm text-gray-400"><span className="font-medium text-gray-600 dark:text-gray-300">{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}</span> из <span className="font-medium text-gray-600 dark:text-gray-300">{total}</span></p>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(page - 1)} disabled={page === 1} className={cn('w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200', page === 1 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600')}><ChevronLeft className="h-4 w-4" /></button>
        {getPages().map((p, i) => p === '...' ? (<span key={`d${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-sm">···</span>) : (
          <button key={p} onClick={() => onChange(p as number)} className={cn('w-8 h-8 rounded-lg text-sm font-medium transition-all duration-200', p === page ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600')}>{p}</button>
        ))}
        <button onClick={() => onChange(page + 1)} disabled={page >= totalPages} className={cn('w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200', page >= totalPages ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600')}><ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  )
}

// ── Create dialog ────────────────────────────────────────────────────────────

const EMPTY_FORM: LearningPathCreate = {
  title_ru: '', title_tj: '', description_ru: '', description_tj: '',
  is_sequential: false, is_mandatory: false, estimated_days: 30,
}

function CreatePathDialog({ open, onClose, onCreated }: {
  open: boolean; onClose: () => void; onCreated: (id: number) => void
}) {
  const [form, setForm] = useState<LearningPathCreate>(EMPTY_FORM)
  const set = <K extends keyof LearningPathCreate>(k: K, v: LearningPathCreate[K]) => setForm(f => ({ ...f, [k]: v }))
  const createMutation = useCreateLearningPath()

  const handleCreate = () => {
    createMutation.mutate(form, {
      onSuccess: (path) => { toast.success('Траектория создана'); onCreated(path.id); onClose(); setForm(EMPTY_FORM) },
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка создания'),
    })
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-xl w-full p-0 gap-0 overflow-hidden rounded-2xl">

        {/* Header */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 to-teal-600 opacity-5" />
          <div className="relative flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25">
                <Route className="h-5 w-5 text-white" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-gray-900 dark:text-white">Новая траектория</DialogTitle>
                <p className="text-xs text-gray-400 mt-0.5">Будет создана как черновик</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-200 hover:rotate-90">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5 overflow-y-auto max-h-[70vh]">

          {/* Названия */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-1.5"><FileText className="h-3 w-3" /> Название</p>
            <div className="space-y-2">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-500/70 select-none">RU</span>
                <Input className="pl-9 h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm" placeholder="Название траектории на русском *" value={form.title_ru} onChange={e => set('title_ru', e.target.value)} />
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-blue-500/70 select-none">TJ</span>
                <Input className="pl-9 h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm" placeholder="Унвони масир ба тоҷикӣ" value={form.title_tj} onChange={e => set('title_tj', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Описания */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Описание</p>
            <div className="space-y-2">
              <textarea className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 text-sm text-gray-900 dark:text-gray-100 px-3.5 py-3 min-h-[72px] resize-none focus:outline-none focus:ring-2 focus:ring-emerald-400/30 placeholder:text-gray-400 shadow-sm" placeholder="Описание на русском (необязательно)..." value={form.description_ru ?? ''} onChange={e => set('description_ru', e.target.value)} />
              <textarea className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 text-sm text-gray-900 dark:text-gray-100 px-3.5 py-3 min-h-[72px] resize-none focus:outline-none focus:ring-2 focus:ring-emerald-400/30 placeholder:text-gray-400 shadow-sm" placeholder="Тавсифот ба тоҷикӣ (ихтиёрӣ)..." value={form.description_tj ?? ''} onChange={e => set('description_tj', e.target.value)} />
            </div>
          </div>

          {/* Estimated days */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Срок (дней)</p>
            <div className="relative max-w-48">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <Input type="number" min={1} className="pl-9 h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm" value={form.estimated_days ?? 30} onChange={e => set('estimated_days', Number(e.target.value))} />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">дней</span>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Настройки</p>
            <div className="space-y-2">
              <ToggleSwitch
                checked={form.is_sequential ?? false}
                onChange={v => set('is_sequential', v)}
                label="Последовательное прохождение"
                description="Курсы открываются по порядку"
                icon={ListOrdered}
              />
              <ToggleSwitch
                checked={form.is_mandatory ?? false}
                onChange={v => set('is_mandatory', v)}
                label="Обязательная траектория"
                description="Назначается сотрудникам автоматически"
                icon={AlertTriangle}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center gap-3 bg-gray-50/50 dark:bg-gray-800/30">
          <button
            onClick={handleCreate}
            disabled={!form.title_ru.trim() || createMutation.isPending}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-600 hover:to-green-700 disabled:opacity-60 active:scale-[0.97] transition-all duration-200"
          >
            {createMutation.isPending ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Создание...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Plus className="h-4 w-4" /> Создать траекторию
              </span>
            )}
          </button>
          <button onClick={onClose} className="px-6 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 active:scale-[0.97] transition-all duration-200">
            Отмена
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function AdminLearningPathsPage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const [search, setSearch]   = useState('')
  const [status, setStatus]   = useState<string>('all')
  const [page, setPage]       = useState(1)
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading } = useLearningPaths({
    search: search || undefined,
    status_filter: status !== 'all' ? status : undefined,
    page,
    page_size: 20,
  })

  const publishMutation = usePublishLearningPath()

  const handlePublish = (id: number) => {
    publishMutation.mutate(id, {
      onSuccess: () => toast.success('Траектория опубликована'),
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
    })
  }

  const total     = data?.total ?? 0
  const items     = data?.items ?? []
  const published = items.filter(p => p.status === 'published').length
  const drafts    = items.filter(p => p.status === 'draft').length
  const mandatory = items.filter(p => p.is_mandatory).length

  const hasFilters = status !== 'all'

  return (
    <div className="space-y-6 max-w-7xl">

      {/* ── Header ── */}
      <div className={cn(
        'flex items-center justify-between gap-4 transition-all duration-700',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4',
      )}>
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 flex items-center justify-center shadow-xl shadow-emerald-500/25 flex-shrink-0">
              <Route className="h-6 w-6 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-teal-400 border-2 border-white dark:border-gray-900 flex items-center justify-center">
              <Sparkles className="h-2.5 w-2.5 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 dark:from-white dark:via-gray-200 dark:to-white bg-clip-text text-transparent">
              Траектории обучения
            </h1>
            <p className="text-gray-400 text-sm mt-0.5 flex items-center gap-1.5">
              <AnimatedNumber value={total} className="font-semibold text-gray-500 dark:text-gray-300" /> траекторий на платформе
            </p>
          </div>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-600 hover:to-green-700 active:scale-[0.97] transition-all duration-200"
        >
          <Plus className="h-4 w-4 group-hover:rotate-90 transition-transform duration-300" />
          Создать
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Всего" value={total} icon={Route} gradient="linear-gradient(135deg, #64748b, #475569)" delay={100} />
        <StatCard label="Опубликовано" value={published} icon={CheckCircle2} gradient="linear-gradient(135deg, #34d399, #059669)" delay={200} />
        <StatCard label="Черновики" value={drafts} icon={FolderOpen} gradient="linear-gradient(135deg, #fbbf24, #d97706)" delay={300} />
        <StatCard label="Обязательные" value={mandatory} icon={Shield} gradient="linear-gradient(135deg, #f87171, #dc2626)" delay={400} />
      </div>

      {/* ── Filters ── */}
      <div className={cn(
        'space-y-3 transition-all duration-500 delay-200',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
      )}>
        <div className="flex gap-2.5 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <Input
              placeholder="Поиск траекторий..."
              className="pl-11 h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm hover:shadow-md transition-shadow duration-200"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
            />
            {search && (
              <button onClick={() => { setSearch(''); setPage(1) }} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select value={status} onValueChange={v => { setStatus(v); setPage(1) }}>
            <SelectTrigger className="w-44 h-11 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 rounded-xl shadow-sm">
              <div className="flex items-center gap-2">
                <Eye className="h-3.5 w-3.5 text-gray-400" />
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">Все статусы</SelectItem>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  <span className="flex items-center gap-2">
                    <span className={cn('w-2 h-2 rounded-full', STATUS_DOT[v])} />
                    {l}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasFilters && (
          <div className="flex items-center gap-2 flex-wrap">
            <FilterChip label={`Статус: ${STATUS_LABELS[status]}`} onRemove={() => { setStatus('all'); setPage(1) }} />
            <button onClick={() => { setStatus('all'); setPage(1) }} className="text-[11px] text-gray-400 hover:text-red-500 transition-colors px-2 py-1">Сбросить</button>
          </div>
        )}
      </div>

      {/* ── Grid ── */}
      <div className={cn(
        'transition-all duration-500 delay-300',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
      )}>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array(8).fill(0).map((_, i) => <PathCardSkeleton key={i} />)}
          </div>
        ) : !items.length ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-20 h-20 rounded-3xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <Route className="h-10 w-10 text-gray-300 dark:text-gray-600" />
            </div>
            <div className="text-center">
              <p className="text-gray-500 dark:text-gray-400 font-medium">Траектории не найдены</p>
              <p className="text-xs text-gray-400 mt-1">Попробуйте изменить фильтры или создайте новую</p>
            </div>
            <button onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-100 text-sm font-medium transition-colors">
              <Plus className="h-4 w-4" /> Создать траекторию
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {items.map((path, i) => (
              <PathCard
                key={path.id}
                path={path}
                onPublish={() => handlePublish(path.id)}
                onClick={() => router.push(`/admin/learning-paths/${path.id}`)}
                delay={50 + i * 40}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Pagination ── */}
      {(data?.total ?? 0) > 20 && (
        <Pagination page={page} total={data?.total ?? 0} pageSize={20} onChange={setPage} />
      )}

      {/* ── Create dialog ── */}
      <CreatePathDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={id => router.push(`/admin/learning-paths/${id}`)}
      />
    </div>
  )
}
