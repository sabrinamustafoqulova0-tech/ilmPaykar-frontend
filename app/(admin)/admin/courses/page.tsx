'use client'

import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { coursesApi } from '@/lib/api/courses'
import { CourseListItem, CourseCreateData } from '@/lib/types/course'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { BufferedInput, BufferedTextarea } from '@/components/ui/buffered-field'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useRouter } from 'next/navigation'
import {
  Search, BookOpen, Plus, CheckCircle2, Archive,
  Copy, Clock, FolderOpen, Tag, X, Image as ImageIcon, Check, Users, Store,
  Layers, Eye, Pencil, ArrowRight, Sparkles, Award, ChevronLeft, ChevronRight,
  SlidersHorizontal, Video, Package, FileText,
} from 'lucide-react'
import { toast } from 'sonner'
import { useRoles } from '@/lib/hooks/useRoles'
import { useStores } from '@/lib/hooks/useStores'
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

const TYPE_LABELS: Record<string, string> = {
  standard: 'Стандарт',
  scorm:    'SCORM',
  video:    'Видео',
}

const TYPE_ICONS: Record<string, React.ElementType> = {
  standard: FileText,
  scorm:    Package,
  video:    Video,
}

const TYPE_COLORS: Record<string, string> = {
  standard: 'bg-blue-50 text-blue-600 ring-1 ring-blue-200/50 dark:bg-blue-900/20 dark:text-blue-400 dark:ring-blue-800',
  scorm:    'bg-violet-50 text-violet-600 ring-1 ring-violet-200/50 dark:bg-violet-900/20 dark:text-violet-400 dark:ring-violet-800',
  video:    'bg-rose-50 text-rose-600 ring-1 ring-rose-200/50 dark:bg-rose-900/20 dark:text-rose-400 dark:ring-rose-800',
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

// ── Course card (grid mode) ─────────────────────────────────────────────────

function CourseCard({ course, onPublish, onArchive, onClone, onClick, delay }: {
  course: CourseListItem
  onPublish: () => void
  onArchive: () => void
  onClone: () => void
  onClick: () => void
  delay: number
}) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])
  const TypeIcon = TYPE_ICONS[course.course_type] ?? FileText

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative bg-white dark:bg-gray-800/80 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm overflow-hidden cursor-pointer transition-all duration-500',
        'hover:shadow-xl hover:shadow-emerald-500/5 hover:border-emerald-200 dark:hover:border-emerald-800/60 hover:-translate-y-1',
        vis ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6',
      )}
    >
      {/* Cover */}
      <div className="relative h-36 bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900 overflow-hidden">
        {course.cover_url ? (
          <img src={course.cover_url} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="h-12 w-12 text-gray-200 dark:text-gray-700 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3" />
          </div>
        )}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Status badge */}
        <div className="absolute top-3 left-3">
          <span className={cn(
            'inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg font-semibold backdrop-blur-sm',
            STATUS_COLORS[course.status],
          )}>
            <span className={cn('w-1.5 h-1.5 rounded-full', STATUS_DOT[course.status])} />
            {STATUS_LABELS[course.status] ?? course.status}
          </span>
        </div>

        {/* Type badge */}
        <div className="absolute top-3 right-3">
          <span className={cn(
            'inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg font-semibold backdrop-blur-sm',
            TYPE_COLORS[course.course_type],
          )}>
            <TypeIcon className="h-3 w-3" />
            {TYPE_LABELS[course.course_type] ?? course.course_type}
          </span>
        </div>

        {/* Quick actions overlay */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300" onClick={e => e.stopPropagation()}>
          {course.status === 'draft' && (
            <button
              onClick={onPublish}
              className="p-2 rounded-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm text-emerald-600 hover:bg-emerald-50 shadow-lg shadow-black/5 transition-all duration-200 hover:scale-110 active:scale-95"
              title="Опубликовать"
            >
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}
          {course.status === 'published' && (
            <button
              onClick={onArchive}
              className="p-2 rounded-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm text-amber-600 hover:bg-amber-50 shadow-lg shadow-black/5 transition-all duration-200 hover:scale-110 active:scale-95"
              title="Архивировать"
            >
              <Archive className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={onClone}
            className="p-2 rounded-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm text-blue-600 hover:bg-blue-50 shadow-lg shadow-black/5 transition-all duration-200 hover:scale-110 active:scale-95"
            title="Клонировать"
          >
            <Copy className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-[14px] text-gray-900 dark:text-white truncate leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-200">
            {course.title_ru}
          </h3>
          {course.short_description_ru && (
            <p className="text-[12px] text-gray-400 mt-1 line-clamp-2 leading-relaxed">{course.short_description_ru}</p>
          )}
        </div>

        {/* Meta */}
        <div className="flex items-center gap-3 pt-1">
          <span className="flex items-center gap-1 text-[11px] text-gray-400">
            <Layers className="h-3 w-3" />
            {course.modules_count ?? 0} мод.
          </span>
          <span className="flex items-center gap-1 text-[11px] text-gray-400">
            <Clock className="h-3 w-3" />
            {course.estimated_minutes ?? 0} мин
          </span>
          <span className="ml-auto text-[10px] text-gray-300 dark:text-gray-600 font-mono tabular-nums">
            #{course.id}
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

function CourseCardSkeleton() {
  return (
    <div className="rounded-2xl border border-gray-100 dark:border-gray-700/60 bg-white dark:bg-gray-800/80 overflow-hidden">
      <Skeleton className="h-36 w-full rounded-none" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-5 w-3/4 rounded-lg" />
        <Skeleton className="h-3 w-full rounded-lg" />
        <div className="flex gap-3 pt-1">
          <Skeleton className="h-3 w-16 rounded-lg" />
          <Skeleton className="h-3 w-16 rounded-lg" />
        </div>
      </div>
    </div>
  )
}

// ── Targeting section ────────────────────────────────────────────────────────

function TargetingSection({
  roles, stores, targetRoles, targetStores, onChangeRoles, onChangeStores,
}: {
  roles: any[] | undefined; stores: any[] | undefined
  targetRoles: number[] | null | undefined; targetStores: number[] | null | undefined
  onChangeRoles: (v: number[] | null) => void; onChangeStores: (v: number[] | null) => void
}) {
  const selectedRoles: number[] = Array.isArray(targetRoles) ? targetRoles : []
  const selectedStores: number[] = Array.isArray(targetStores) ? targetStores : []
  const toggleRole = (id: number) => { const next = selectedRoles.includes(id) ? selectedRoles.filter(r => r !== id) : [...selectedRoles, id]; onChangeRoles(next.length > 0 ? next : null) }
  const toggleStore = (id: number) => { const next = selectedStores.includes(id) ? selectedStores.filter(s => s !== id) : [...selectedStores, id]; onChangeStores(next.length > 0 ? next : null) }

  return (
    <div className="space-y-3">
      <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
        <Users className="h-3 w-3" /> Целевая аудитория
      </p>
      <div className="space-y-1.5">
        <p className="text-xs text-gray-500">Роли</p>
        <div className="flex flex-wrap gap-1.5">
          {roles?.map((role: any) => (
            <button key={role.id} type="button" onClick={() => toggleRole(role.id)}
              className={cn('px-2.5 py-1 rounded-lg text-xs border transition-all duration-200 active:scale-95',
                selectedRoles.includes(role.id)
                  ? 'bg-blue-50 border-blue-300 text-blue-700 ring-1 ring-blue-200/50 dark:bg-blue-900/30 dark:border-blue-600 dark:text-blue-300'
                  : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-400'
              )}>
              {selectedRoles.includes(role.id) && <Check className="inline w-3 h-3 mr-0.5" />}
              {role.name_ru}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="text-xs text-gray-500">Магазины</p>
        <div className="flex flex-wrap gap-1.5">
          {stores?.map((store: any) => (
            <button key={store.id} type="button" onClick={() => toggleStore(store.id)}
              className={cn('px-2.5 py-1 rounded-lg text-xs border transition-all duration-200 active:scale-95',
                selectedStores.includes(store.id)
                  ? 'bg-green-50 border-green-300 text-green-700 ring-1 ring-green-200/50 dark:bg-green-900/30 dark:border-green-600 dark:text-green-300'
                  : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-400'
              )}>
              {selectedStores.includes(store.id) && <Check className="inline w-3 h-3 mr-0.5" />}
              {store.name_ru}
            </button>
          ))}
        </div>
      </div>
      {selectedRoles.length === 0 && selectedStores.length === 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Выберите хотя бы одну роль или магазин, иначе курс не будет виден никому.
        </p>
      )}
    </div>
  )
}

// ── Create course dialog ─────────────────────────────────────────────────────

const EMPTY_FORM: CourseCreateData = {
  title_ru: '', title_tj: '', short_description_ru: '',
  course_type: 'standard', estimated_minutes: 0, category_id: null,
  is_public: false, completion_threshold: 100, completion_points: 100, certificate_enabled: false,
  target_roles: null, target_stores: null,
}

function CreateCourseDialog({ open, onClose, onCreated }: {
  open: boolean; onClose: () => void; onCreated: (id: number) => void
}) {
  const qc = useQueryClient()
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: coursesApi.categories,
    enabled: open,
  })
  const { data: roles } = useRoles(undefined, { enabled: open })
  const { data: stores } = useStores(undefined, { enabled: open })

  const [form, setForm] = useState<CourseCreateData>(EMPTY_FORM)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const coverPreviewUrlRef = useRef<string | null>(null)

  const set = <K extends keyof CourseCreateData>(k: K, v: CourseCreateData[K]) =>
    setForm(f => ({ ...f, [k]: v }))

  const resetCoverPreview = () => {
    if (coverPreviewUrlRef.current) {
      URL.revokeObjectURL(coverPreviewUrlRef.current)
      coverPreviewUrlRef.current = null
    }
  }

  useEffect(() => () => resetCoverPreview(), [])

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    resetCoverPreview()
    setCoverFile(file)
    const objectUrl = URL.createObjectURL(file)
    coverPreviewUrlRef.current = objectUrl
    setCoverPreview(objectUrl)
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      const course = await coursesApi.create(form)
      if (coverFile) {
        try { await coursesApi.uploadCover(course.id, coverFile) }
        catch { toast.error('Курс создан, но обложка не загрузилась') }
      }
      return course
    },
    onSuccess: (course) => {
      qc.invalidateQueries({ queryKey: ['courses'] })
      toast.success('Курс создан')
      onCreated(course.id)
      onClose()
      resetCoverPreview()
      setForm(EMPTY_FORM)
      setCoverFile(null)
      setCoverPreview(null)
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка создания'),
  })

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent showCloseButton={false} className="max-w-2xl w-full p-0 gap-0 overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <DialogTitle className="text-base font-semibold">Новый курс</DialogTitle>
            <p className="text-xs text-gray-500">Облегчённая форма создания без тяжёлой верстки</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[78vh] overflow-y-auto p-5 space-y-5">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Основное</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <BufferedInput
                value={form.title_ru}
                onValueChange={value => set('title_ru', value)}
                placeholder="Название курса (RU) *"
              />
              <BufferedInput
                value={form.title_tj}
                onValueChange={value => set('title_tj', value)}
                placeholder="Название курса (TJ)"
              />
            </div>
            <BufferedTextarea
              value={form.short_description_ru ?? ''}
              onValueChange={value => set('short_description_ru', value)}
              placeholder="Краткое описание"
              rows={4}
            />
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Параметры</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Тип курса</span>
                <select
                  value={form.course_type ?? 'standard'}
                  onChange={e => set('course_type', e.target.value as CourseCreateData['course_type'])}
                  className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                >
                  <option value="standard">Стандартный</option>
                  <option value="scorm">SCORM</option>
                  <option value="video">Видео-курс</option>
                </select>
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Длительность, мин</span>
                <Input type="number" min={0} value={form.estimated_minutes ?? 0} onChange={e => set('estimated_minutes', Number(e.target.value))} />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Порог завершения, %</span>
                <Input type="number" min={0} max={100} value={form.completion_threshold ?? 100} onChange={e => set('completion_threshold', Number(e.target.value))} />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Баллы за завершение</span>
                <Input type="number" min={0} value={form.completion_points ?? 100} onChange={e => set('completion_points', Number(e.target.value))} />
              </label>
              {categories.length > 0 && (
                <label className="space-y-1.5 text-sm md:col-span-2">
                  <span className="text-xs text-gray-500">Категория</span>
                  <select
                    value={form.category_id ? String(form.category_id) : 'none'}
                    onChange={e => set('category_id', e.target.value === 'none' ? null : Number(e.target.value))}
                    className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                  >
                    <option value="none">Без категории</option>
                    {categories.map(c => (
                      <option key={c.id} value={String(c.id)}>{c.name_ru}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Доступ и обложка</h3>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!form.certificate_enabled} onChange={e => set('certificate_enabled', e.target.checked)} className="h-4 w-4" />
                <span>Выдавать сертификат</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!form.is_public} onChange={e => set('is_public', e.target.checked)} className="h-4 w-4" />
                <span>Публичный курс</span>
              </label>
            </div>

            <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverSelect} />
            {coverPreview ? (
              <div className="space-y-2">
                <img src={coverPreview} alt="Preview" className="h-36 w-full rounded-lg object-cover" />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => coverInputRef.current?.click()}>Заменить обложку</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetCoverPreview()
                      setCoverFile(null)
                      setCoverPreview(null)
                      if (coverInputRef.current) coverInputRef.current.value = ''
                    }}
                  >
                    Убрать
                  </Button>
                </div>
              </div>
            ) : (
              <Button type="button" variant="outline" onClick={() => coverInputRef.current?.click()}>
                Выбрать обложку
              </Button>
            )}

            {!form.is_public && (
              <TargetingSection
                roles={roles}
                stores={stores}
                targetRoles={form.target_roles}
                targetStores={form.target_stores}
                onChangeRoles={v => set('target_roles', v)}
                onChangeStores={v => set('target_stores', v)}
              />
            )}
          </section>
        </div>

        <div className="flex items-center gap-2 border-t bg-gray-50 px-5 py-4 dark:bg-gray-900">
          <Button onClick={() => createMutation.mutate()} disabled={!form.title_ru.trim() || createMutation.isPending} className="flex-1">
            {createMutation.isPending ? 'Создание...' : 'Создать курс'}
          </Button>
          <Button variant="outline" onClick={onClose}>Отмена</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Toggle switch ────────────────────────────────────────────────────────────

function ToggleSwitch({ checked, onChange, label, icon: Icon }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; icon?: React.ElementType
}) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer group">
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-10 items-center rounded-full transition-all duration-300 flex-shrink-0 shadow-inner',
          checked ? 'bg-gradient-to-r from-emerald-400 to-green-500' : 'bg-gray-200 dark:bg-gray-600',
        )}
      >
        <span className={cn(
          'inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-all duration-300',
          checked ? 'translate-x-5' : 'translate-x-1',
        )} />
      </button>
      <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 text-gray-400" />}
        {label}
      </span>
    </label>
  )
}

// ── Filter chip ──────────────────────────────────────────────────────────────

function FilterChip({ label, onRemove, color }: { label: string; onRemove: () => void; color: string }) {
  const colors: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
    amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
    blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
  }
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg border font-medium animate-in fade-in zoom-in-90 duration-200', colors[color] ?? colors.blue)}>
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
      <p className="text-sm text-gray-400">
        <span className="font-medium text-gray-600 dark:text-gray-300">{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}</span> из <span className="font-medium text-gray-600 dark:text-gray-300">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(page - 1)} disabled={page === 1} className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-all duration-200', page === 1 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600')}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        {getPages().map((p, i) => p === '...' ? (
          <span key={`d${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-sm">···</span>
        ) : (
          <button key={p} onClick={() => onChange(p as number)} className={cn('w-8 h-8 rounded-lg text-sm font-medium transition-all duration-200', p === page ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600')}>
            {p}
          </button>
        ))}
        <button onClick={() => onChange(page + 1)} disabled={page >= totalPages} className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-all duration-200', page >= totalPages ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500 hover:bg-emerald-50 hover:text-emerald-600')}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function AdminCoursesPage() {
  const router = useRouter()
  const qc     = useQueryClient()

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const [search, setSearch]         = useState('')
  const [status, setStatus]         = useState<string>('all')
  const [categoryId, setCategoryId] = useState<string>('all')
  const [page, setPage]             = useState(1)
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['courses', { search: search || undefined, status_filter: status !== 'all' ? status : undefined, category_id: categoryId !== 'all' ? Number(categoryId) : undefined, page }],
    queryFn: () => coursesApi.list({
      search:        search || undefined,
      status_filter: status !== 'all' ? status : undefined,
      category_id:   categoryId !== 'all' ? Number(categoryId) : undefined,
      page,
      page_size: 20,
    }),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: coursesApi.categories,
  })

  const publishMutation = useMutation({
    mutationFn: (id: number) => coursesApi.publish(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['courses'] }); toast.success('Курс опубликован') },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const archiveMutation = useMutation({
    mutationFn: (id: number) => coursesApi.archive(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['courses'] }); toast.success('Курс архивирован') },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const cloneMutation = useMutation({
    mutationFn: (id: number) => coursesApi.clone(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['courses'] })
      toast.success('Курс клонирован')
      router.push(`/admin/courses/${res.new_course_id}`)
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка клонирования'),
  })

  const total     = data?.total ?? 0
  const published = data?.items?.filter(c => c.status === 'published').length ?? 0
  const drafts    = data?.items?.filter(c => c.status === 'draft').length ?? 0

  const hasFilters = status !== 'all' || categoryId !== 'all'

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
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-white dark:border-gray-900 flex items-center justify-center">
              <Sparkles className="h-2.5 w-2.5 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 dark:from-white dark:via-gray-200 dark:to-white bg-clip-text text-transparent">
              Курсы
            </h1>
            <p className="text-gray-400 text-sm mt-0.5 flex items-center gap-1.5">
              <AnimatedNumber value={total} className="font-semibold text-gray-500 dark:text-gray-300" /> курсов на платформе
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCreateOpen(true)}
            className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-600 hover:to-green-700 active:scale-[0.97] transition-all duration-200"
          >
            <Plus className="h-4 w-4 group-hover:rotate-90 transition-transform duration-300" />
            Быстрое создание
          </button>
          <button
            onClick={() => router.push('/admin/course-builder')}
            className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-semibold shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:from-blue-600 hover:to-indigo-700 active:scale-[0.97] transition-all duration-200"
          >
            <Pencil className="h-4 w-4 group-hover:rotate-12 transition-transform duration-300" />
            Детальное создание
          </button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Всего" value={total} icon={BookOpen} gradient="linear-gradient(135deg, #64748b, #475569)" delay={100} />
        <StatCard label="Опубликовано" value={published} icon={CheckCircle2} gradient="linear-gradient(135deg, #34d399, #059669)" delay={200} />
        <StatCard label="Черновики" value={drafts} icon={FolderOpen} gradient="linear-gradient(135deg, #fbbf24, #d97706)" delay={300} />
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
              placeholder="Поиск курсов..."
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

          {categories.length > 0 && (
            <Select value={categoryId} onValueChange={v => { setCategoryId(v); setPage(1) }}>
              <SelectTrigger className="w-48 h-11 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 rounded-xl shadow-sm">
                <div className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-gray-400" />
                  <SelectValue placeholder="Категория" />
                </div>
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="all">Все категории</SelectItem>
                {categories.map(c => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name_ru}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="flex items-center gap-2 flex-wrap">
            {status !== 'all' && (
              <FilterChip label={`Статус: ${STATUS_LABELS[status]}`} onRemove={() => { setStatus('all'); setPage(1) }} color="emerald" />
            )}
            {categoryId !== 'all' && (
              <FilterChip label={`Категория: ${categories.find(c => String(c.id) === categoryId)?.name_ru ?? categoryId}`} onRemove={() => { setCategoryId('all'); setPage(1) }} color="blue" />
            )}
            <button onClick={() => { setStatus('all'); setCategoryId('all'); setPage(1) }} className="text-[11px] text-gray-400 hover:text-red-500 transition-colors px-2 py-1">
              Сбросить все
            </button>
          </div>
        )}
      </div>

      {/* ── Course grid ── */}
      <div className={cn(
        'transition-all duration-500 delay-300',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
      )}>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array(8).fill(0).map((_, i) => <CourseCardSkeleton key={i} />)}
          </div>
        ) : !data?.items?.length ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-20 h-20 rounded-3xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <BookOpen className="h-10 w-10 text-gray-300 dark:text-gray-600" />
            </div>
            <div className="text-center">
              <p className="text-gray-500 dark:text-gray-400 font-medium">Курсы не найдены</p>
              <p className="text-xs text-gray-400 mt-1">Попробуйте изменить фильтры или создайте новый курс</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-100 text-sm font-medium transition-colors"
              >
                <Plus className="h-4 w-4" /> Быстрое создание
              </button>
              <button
                onClick={() => router.push('/admin/course-builder')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 text-sm font-medium transition-colors"
              >
                <Pencil className="h-4 w-4" /> Детальное создание
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {data.items.map((course, i) => (
              <CourseCard
                key={course.id}
                course={course}
                onPublish={() => publishMutation.mutate(course.id)}
                onArchive={() => archiveMutation.mutate(course.id)}
                onClone={() => cloneMutation.mutate(course.id)}
                onClick={() => router.push(`/admin/courses/${course.id}`)}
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
      {createOpen && (
        <CreateCourseDialog
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onCreated={id => router.push(`/admin/courses/${id}`)}
        />
      )}
    </div>
  )
}
