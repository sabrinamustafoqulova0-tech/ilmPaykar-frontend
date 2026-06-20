'use client'

import { memo, use, useCallback, useDeferredValue, useEffect, useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { coursesApi } from '@/lib/api/courses'
import { contentBankApi } from '@/lib/api/content-bank'
import { progressApi, CourseParticipant } from '@/lib/api/progress'
import { CourseUpdateData, ModuleCreateData, ModuleUpdateData, ModuleType, CourseModule } from '@/lib/types/course'
import { ContentBankListItem } from '@/lib/types/content-bank'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { BufferedInput, BufferedTextarea } from '@/components/ui/buffered-field'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, BookOpen, Clock, CheckCircle2, Archive,
  Copy, Plus, Trash2, ChevronUp, ChevronDown, History,
  FileText, Video, HelpCircle, ClipboardList, File, Link2,
  Pencil, RotateCcw, Upload, Image as ImageIcon, X, Award,
  Globe, Lock, CalendarDays, Package, Layers, Search, Sparkles, Check,
  Users, RotateCcw as ResetIcon, Minus, Star,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

// ── Constants ────────────────────────────────────────────────────────────────

const MODULE_TYPE_INFO: Record<string, { label: string; icon: React.ElementType; color: string; bg: string; gradient: string }> = {
  text:       { label: 'Текст',    icon: FileText,      color: 'text-blue-600',    bg: 'bg-blue-50 dark:bg-blue-900/20',     gradient: 'from-blue-500 to-indigo-500' },
  video:      { label: 'Видео',    icon: Video,         color: 'text-purple-600',  bg: 'bg-purple-50 dark:bg-purple-900/20', gradient: 'from-purple-500 to-violet-500' },
  scorm:      { label: 'SCORM',    icon: Package,       color: 'text-orange-600',  bg: 'bg-orange-50 dark:bg-orange-900/20', gradient: 'from-orange-500 to-amber-500' },
  h5p:        { label: 'H5P',      icon: Package,       color: 'text-pink-600',    bg: 'bg-pink-50 dark:bg-pink-900/20',     gradient: 'from-pink-500 to-rose-500' },
  quiz:       { label: 'Тест',     icon: HelpCircle,    color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20', gradient: 'from-green-500 to-emerald-500' },
  survey:     { label: 'Опрос',    icon: ClipboardList, color: 'text-violet-600',  bg: 'bg-violet-50 dark:bg-violet-900/20',  gradient: 'from-violet-500 to-purple-500' },
  assignment: { label: 'Задание',  icon: ClipboardList, color: 'text-amber-600',   bg: 'bg-amber-50 dark:bg-amber-900/20',   gradient: 'from-amber-500 to-yellow-500' },
  file:       { label: 'Файл',     icon: File,          color: 'text-gray-600',    bg: 'bg-gray-50 dark:bg-gray-800',        gradient: 'from-gray-500 to-slate-500' },
}

const STATUS_COLORS: Record<string, string> = {
  published: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  draft:     'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
  archived:  'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

const STATUS_LABELS: Record<string, string> = {
  published: 'Опубликован',
  draft:     'Черновик',
  archived:  'Архив',
}

const MODULE_ICONS: Record<string, React.ElementType> = {
  video:      Video,
  scorm:      Link2,
  h5p:        Link2,
  quiz:       HelpCircle,
  survey:     ClipboardList,
  assignment: ClipboardList,
  text:       FileText,
  file:       File,
}

const MODULE_TYPE_LABELS: Record<string, string> = {
  video:      'Видео',
  scorm:      'SCORM',
  h5p:        'H5P',
  quiz:       'Тест',
  survey:     'Опрос',
  assignment: 'Задание',
  text:       'Текст',
  file:       'Файл',
}

// Types that require file upload
const FILE_MODULE_TYPES: ModuleType[] = ['video', 'scorm', 'h5p', 'file']
// Types that require config with an ID
const CONFIG_MODULE_TYPES: ModuleType[] = ['quiz', 'survey', 'assignment']

const CONTENT_TYPE_MAP: Record<string, string> = {
  scorm: 'scorm_12',
  h5p:   'h5p',
  video: 'video',
  file:  'other',
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">{children}</p>
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[28px] bg-white/95 dark:bg-gray-800/95 border border-emerald-100/70 dark:border-gray-700 shadow-[0_20px_60px_-28px_rgba(16,185,129,0.32)] overflow-hidden backdrop-blur ${className}`}>
      {children}
    </div>
  )
}

function CardHeader({ title, extra }: { title: string; extra?: React.ReactNode }) {
  return (
    <div className="px-6 py-5 border-b border-emerald-100/70 dark:border-gray-700 flex items-center gap-3 bg-gradient-to-r from-emerald-50/90 via-white to-white dark:from-emerald-950/20 dark:via-gray-800 dark:to-gray-800">
      <div className="w-1.5 h-7 bg-gradient-to-b from-emerald-500 to-lime-500 rounded-full flex-shrink-0 shadow-sm shadow-emerald-500/30" />
      <h2 className="font-semibold text-gray-800 dark:text-white flex-1">{title}</h2>
      {extra}
    </div>
  )
}

function formatFileSize(bytes?: number | null) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`
}

function MetaPill({
  icon: Icon,
  children,
}: {
  icon: React.ElementType
  children: React.ReactNode
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm backdrop-blur dark:border-white/10 dark:bg-gray-800/80 dark:text-gray-200">
      <Icon className="h-3.5 w-3.5 text-emerald-500" />
      {children}
    </span>
  )
}

function StatTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ElementType
  label: string
  value: string
  tone: string
}) {
  return (
    <div className={`relative overflow-hidden rounded-[24px] border border-white/70 bg-gradient-to-br ${tone} p-4 shadow-[0_18px_45px_-28px_rgba(15,23,42,0.45)] dark:border-white/10`}>
      <div className="absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/25 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500/80 dark:text-white/70">{label}</p>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/80 shadow-sm dark:bg-white/10">
          <Icon className="h-5 w-5 text-gray-700 dark:text-white" />
        </div>
      </div>
    </div>
  )
}

const MODAL_TONE_STYLES = {
  emerald: {
    header: 'from-emerald-600 via-green-600 to-teal-700',
    orb: 'bg-emerald-200/25',
    badge: 'bg-white/12 text-white/90 border-white/15',
  },
  sky: {
    header: 'from-sky-600 via-blue-600 to-indigo-700',
    orb: 'bg-sky-200/25',
    badge: 'bg-white/12 text-white/90 border-white/15',
  },
  violet: {
    header: 'from-violet-600 via-purple-600 to-fuchsia-700',
    orb: 'bg-violet-200/25',
    badge: 'bg-white/12 text-white/90 border-white/15',
  },
} as const

function ModalHero({
  icon: Icon,
  title,
  description,
  onClose,
  tone = 'emerald',
  meta,
}: {
  icon: React.ElementType
  title: string
  description: string
  onClose: () => void
  tone?: keyof typeof MODAL_TONE_STYLES
  meta?: React.ReactNode
}) {
  const theme = MODAL_TONE_STYLES[tone]

  return (
    <div className={cn('relative shrink-0 overflow-hidden rounded-t-[28px] px-5 py-4 text-white', `bg-gradient-to-br ${theme.header}`)}>
      <div className={cn('absolute -top-10 -right-8 h-28 w-28 rounded-full blur-3xl', theme.orb)} />
      <div className={cn('absolute -bottom-10 left-10 h-24 w-24 rounded-full blur-3xl', theme.orb)} />

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/12 shadow-lg shadow-black/10">
            <Icon className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <DialogTitle className="text-lg font-semibold text-white sm:text-[1.25rem]">{title}</DialogTitle>
            <p className="max-w-2xl text-sm leading-6 text-white/75">{description}</p>
            {meta ? <div className="mt-3 flex flex-wrap gap-2">{meta}</div> : null}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white/80 transition-colors hover:bg-white/16 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

function ModalMetaBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/12 px-3 py-1.5 text-xs font-medium text-white/90">
      {children}
    </span>
  )
}

function ModalTabs({
  active,
  onChange,
  tabs,
}: {
  active: string
  onChange: (value: string) => void
  tabs: Array<{ value: string; label: string }>
}) {
  return (
    <div className="shrink-0 border-b border-slate-200/70 bg-white px-4 py-2.5 dark:border-white/10 dark:bg-slate-950">
      <div className="inline-flex w-full flex-wrap gap-1 rounded-2xl bg-slate-100/85 p-1 shadow-inner shadow-slate-200/60 dark:bg-slate-900/85 dark:shadow-black/30">
        {tabs.map(tab => (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={cn(
              'flex-1 rounded-[14px] px-4 py-2.5 text-sm font-medium transition-all',
              active === tab.value
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function ModalSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 space-y-1">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        {description ? <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}

function ModalFooterBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="shrink-0 flex items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-slate-950">
      {children}
    </div>
  )
}

// ── Edit Course Dialog ───────────────────────────────────────────────────────

function EditCourseDialog({
  courseId,
  initial,
  open,
  onClose,
}: {
  courseId: number
  initial: CourseUpdateData & { category_id?: number | null }
  open: boolean
  onClose: () => void
}) {
  const qc = useQueryClient()
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: coursesApi.categories,
    enabled: open,
  })
  const [form, setForm] = useState<CourseUpdateData>(initial)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const [coverUploading, setCoverUploading] = useState(false)
  const [coverPreview, setCoverPreview] = useState<string | null>(initial.cover_url ?? null)
  const coverPreviewUrlRef = useRef<string | null>(null)

  const set = <K extends keyof CourseUpdateData>(k: K, v: CourseUpdateData[K]) =>
    setForm(f => ({ ...f, [k]: v }))

  const resetCoverPreview = () => {
    if (coverPreviewUrlRef.current) {
      URL.revokeObjectURL(coverPreviewUrlRef.current)
      coverPreviewUrlRef.current = null
    }
  }

  useEffect(() => () => resetCoverPreview(), [])

  const updateMutation = useMutation({
    mutationFn: () => coursesApi.update(courseId, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['course', courseId] })
      toast.success('Курс обновлён')
      onClose()
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    // Show preview immediately
    resetCoverPreview()
    const objectUrl = URL.createObjectURL(file)
    coverPreviewUrlRef.current = objectUrl
    setCoverPreview(objectUrl)
    // Upload
    setCoverUploading(true)
    try {
      const res = await coursesApi.uploadCover(courseId, file)
      resetCoverPreview()
      set('cover_url', res.cover_url)
      setCoverPreview(res.cover_url)
      qc.invalidateQueries({ queryKey: ['course', courseId] })
      toast.success('Обложка загружена')
    } catch {
      toast.error('Ошибка загрузки обложки')
      resetCoverPreview()
      setCoverPreview(form.cover_url ?? null)
    } finally {
      setCoverUploading(false)
      if (coverInputRef.current) coverInputRef.current.value = ''
    }
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent showCloseButton={false} className="max-w-3xl w-[min(960px,calc(100vw-1.5rem))] max-h-[min(860px,calc(100vh-1.5rem))] flex flex-col p-0 gap-0 overflow-hidden">
        <ModalHero
          icon={FileText}
          title="Редактировать курс"
          description="Обновите карточку курса, базовые параметры и обложку в одном окне."
          tone="sky"
          onClose={onClose}
          meta={(
            <>
              <ModalMetaBadge><BookOpen className="h-3.5 w-3.5" /> Настройки курса</ModalMetaBadge>
              <ModalMetaBadge><Sparkles className="h-3.5 w-3.5" /> Быстрое редактирование</ModalMetaBadge>
            </>
          )}
        />

        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 space-y-4 dark:bg-slate-950">
          <ModalSection title="Основное" description="Названия и описания, которые увидит пользователь.">
            <div className="grid gap-3 md:grid-cols-2">
              <BufferedInput className="rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80" value={form.title_ru ?? ''} onValueChange={value => set('title_ru', value)} placeholder="Название курса (RU)" />
              <BufferedInput className="rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80" value={form.title_tj ?? ''} onValueChange={value => set('title_tj', value)} placeholder="Название курса (TJ)" />
            </div>
            <BufferedTextarea className="rounded-[24px] border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80" value={form.short_description_ru ?? ''} onValueChange={value => set('short_description_ru', value)} placeholder="Краткое описание" rows={3} />
            <BufferedTextarea className="rounded-[24px] border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80" value={form.description_ru ?? ''} onValueChange={value => set('description_ru', value)} placeholder="Полное описание" rows={5} />
          </ModalSection>

          <ModalSection title="Параметры" description="Длительность, категория, условия завершения и видимость курса.">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Длительность, мин</span>
                <Input className="rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80" type="number" min={0} value={form.estimated_minutes ?? 0} onChange={e => set('estimated_minutes', Number(e.target.value))} />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Категория</span>
                <select
                  value={form.category_id ? String(form.category_id) : 'none'}
                  onChange={e => set('category_id', e.target.value === 'none' ? null : Number(e.target.value) as any)}
                  className="h-11 w-full rounded-2xl border border-gray-200 bg-white/90 px-3 text-sm shadow-sm dark:border-gray-700 dark:bg-slate-900/80"
                >
                  <option value="none">Без категории</option>
                  {categories.map(c => (
                    <option key={c.id} value={String(c.id)}>{c.name_ru}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Порог завершения, %</span>
                <Input className="rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80" type="number" min={0} max={100} value={form.completion_threshold ?? 100} onChange={e => set('completion_threshold', Number(e.target.value))} />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Баллы за завершение</span>
                <Input className="rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80" type="number" min={0} value={form.completion_points ?? 100} onChange={e => set('completion_points', Number(e.target.value))} />
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3.5 py-2 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
                <input type="checkbox" checked={!!form.certificate_enabled} onChange={e => set('certificate_enabled', e.target.checked)} className="h-4 w-4" />
                <span>Выдавать сертификат</span>
              </label>
              <label className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3.5 py-2 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
                <input type="checkbox" checked={!!form.is_public} onChange={e => set('is_public', e.target.checked)} className="h-4 w-4" />
                <span>Публичный курс</span>
              </label>
            </div>
          </ModalSection>

          <ModalSection title="Обложка" description="Используйте изображение для карточки курса и предпросмотра в списках.">
            <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
            {coverPreview ? (
              <div className="space-y-2">
                <div className="relative">
                  <img src={coverPreview} alt="Preview" className="h-40 w-full rounded-[24px] object-cover" />
                  {coverUploading && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-[24px] bg-black/35">
                      <span className="h-5 w-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={() => coverInputRef.current?.click()}>Заменить</Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => {
                      resetCoverPreview()
                      setCoverPreview(null)
                      set('cover_url', null as any)
                      if (coverInputRef.current) coverInputRef.current.value = ''
                    }}
                  >
                    Убрать
                  </Button>
                </div>
              </div>
            ) : (
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => coverInputRef.current?.click()} disabled={coverUploading}>
                Выбрать обложку
              </Button>
            )}
          </ModalSection>
        </div>

        <ModalFooterBar>
          <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} className="flex-1 rounded-xl">
            {updateMutation.isPending ? 'Сохранение...' : 'Сохранить'}
          </Button>
          <Button variant="outline" className="rounded-xl" onClick={onClose}>Отмена</Button>
        </ModalFooterBar>
      </DialogContent>
    </Dialog>
  )
}

// ── Inline question types ─────────────────────────────────────────────────────

type InlineOption = { text_ru: string; text_tj: string; is_correct: boolean }
type InlineQuestion = {
  question_ru: string
  question_tj: string
  question_type: string
  is_required?: boolean
  points?: number
  correct_answer?: string
  options: InlineOption[]
}

const EMPTY_QUESTION: InlineQuestion = {
  question_ru: '',
  question_tj: '',
  question_type: 'single_choice',
  is_required: true,
  points: 1,
  correct_answer: '',
  options: [{ text_ru: '', text_tj: '', is_correct: true }, { text_ru: '', text_tj: '', is_correct: false }],
}

const QUIZ_QUESTION_TYPE_LABELS: Record<string, string> = {
  single_choice: 'Один ответ',
  multiple_choice: 'Несколько ответов',
  true_false: 'Да / Нет',
  text_input: 'Текстовый ответ',
}

const SURVEY_QUESTION_TYPE_LABELS: Record<string, string> = {
  single_choice: 'Один ответ',
  multiple_choice: 'Несколько ответов',
  true_false: 'Да / Нет',
  text_input: 'Короткий текст',
  text_area: 'Развёрнутый ответ',
  scale: 'Шкала',
  rating: 'Оценка',
}

const InlineQuestionEditor = memo(function InlineQuestionEditor({
  question,
  index,
  onChange,
  onRemove,
  isSurvey,
}: {
  question: InlineQuestion
  index: number
  onChange: (q: InlineQuestion) => void
  onRemove: () => void
  isSurvey?: boolean
}) {
  const hasOptions = ['single_choice', 'multiple_choice', 'true_false'].includes(question.question_type)
  const typeLabels = isSurvey ? SURVEY_QUESTION_TYPE_LABELS : QUIZ_QUESTION_TYPE_LABELS

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white">
            {index + 1}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Вопрос</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={question.question_type}
            onChange={event => {
              const v = event.target.value
              const q = { ...question, question_type: v }
              if (v === 'true_false') {
                q.options = [{ text_ru: 'Да', text_tj: 'Ҳа', is_correct: true }, { text_ru: 'Нет', text_tj: 'Не', is_correct: false }]
              } else if (['text_input', 'text_area', 'scale', 'rating'].includes(v)) {
                q.options = []
              } else if (question.options.length < 2) {
                q.options = [{ text_ru: '', text_tj: '', is_correct: true }, { text_ru: '', text_tj: '', is_correct: false }]
              }
              if (v !== 'text_input') q.correct_answer = ''
              onChange(q)
            }}
            className="h-9 rounded-md border border-gray-200 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-900"
          >
            {Object.entries(typeLabels).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={onRemove}
            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <BufferedInput
            className="h-10 rounded-md border-gray-200 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            placeholder="Введите текст вопроса..."
            value={question.question_ru}
            onValueChange={value => onChange({ ...question, question_ru: value })}
          />
        </div>

        {isSurvey && (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
            <input
              type="checkbox"
              checked={question.is_required !== false}
              onChange={event => onChange({ ...question, is_required: event.target.checked })}
              className="h-4 w-4 rounded border-gray-300"
            />
            <span>Обязательный вопрос</span>
          </label>
        )}

        {!isSurvey && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1.5 text-sm">
              <span className="text-xs text-gray-500">Баллы за вопрос</span>
              <Input
                type="number"
                min={1}
                max={100}
                value={question.points ?? 1}
                onChange={event => onChange({ ...question, points: Number(event.target.value) || 1 })}
                className="h-9 rounded-md border-gray-200 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
            {question.question_type === 'text_input' && (
              <div className="space-y-1.5 text-sm">
                <span className="text-xs text-gray-500">Правильный ответ</span>
                <Input
                  value={question.correct_answer ?? ''}
                  onChange={event => onChange({ ...question, correct_answer: event.target.value })}
                  placeholder="Введите правильный ответ"
                  className="h-9 rounded-md border-gray-200 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                />
              </div>
            )}
          </div>
        )}

        {hasOptions && (
          <div className="space-y-2">
            {question.options.map((opt, oi) => (
              <div key={oi} className="flex items-center gap-3">
                {isSurvey ? (
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 text-[11px] font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                    {oi + 1}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const newOpts = question.options.map((o, i) => ({
                        ...o,
                        is_correct: question.question_type === 'multiple_choice' ? (i === oi ? !o.is_correct : o.is_correct) : i === oi,
                      }))
                      onChange({ ...question, options: newOpts })
                    }}
                    className={cn(
                      'flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2',
                      opt.is_correct
                        ? 'border-emerald-500 bg-emerald-500'
                        : 'border-gray-300 dark:border-gray-600'
                    )}
                  >
                    {opt.is_correct && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
                  </button>
                )}
                <BufferedInput
                  className="h-9 flex-1 rounded-md border-gray-200 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                  placeholder={`Вариант ответа ${oi + 1}`}
                  value={opt.text_ru}
                  onValueChange={value => {
                    const newOpts = [...question.options]
                    newOpts[oi] = { ...newOpts[oi], text_ru: value, text_tj: value }
                    onChange({ ...question, options: newOpts })
                  }}
                />
                {question.options.length > 2 && question.question_type !== 'true_false' && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...question, options: question.options.filter((_, i) => i !== oi) })}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-gray-300 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}

            {question.question_type !== 'true_false' && (
              <button
                type="button"
                onClick={() => onChange({ ...question, options: [...question.options, { text_ru: '', text_tj: '', is_correct: false }] })}
                className="flex items-center gap-2 rounded-md border border-dashed border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                Добавить вариант
              </button>
            )}

            {!isSurvey && (
              <div className="flex items-center gap-1.5 pt-1">
                <Sparkles className="h-3 w-3 text-amber-500" />
                <p className="text-[10px] font-medium text-gray-400">Выберите один или несколько правильных ответов</p>
              </div>
            )}

            {isSurvey && (question.question_type === 'scale' || question.question_type === 'rating') && (
              <p className="text-[10px] font-medium text-gray-400">На learner-витрине пользователь увидит шкалу оценки от 1 до 5.</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}, (prev, next) => (
  prev.question === next.question &&
  prev.index === next.index &&
  prev.isSurvey === next.isSurvey
))

// ── Add Module Dialog ────────────────────────────────────────────────────────

function AddModuleDialog({
  courseId,
  open,
  onClose,
}: {
  courseId: number
  open: boolean
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [activePane, setActivePane] = useState<'main' | 'content'>('main')
  const [contentSource, setContentSource] = useState<'upload' | 'bank'>('upload')
  const [contentSearch, setContentSearch] = useState('')
  const [form, setForm] = useState<ModuleCreateData>({
    title_ru: '',
    title_tj: '',
    module_type: 'text',
    estimated_minutes: 0,
    is_required: true,
  })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const titleRuInputRef = useRef<HTMLInputElement>(null)
  const deferredContentSearch = useDeferredValue(contentSearch)

  // Quiz inline fields
  const [quizPassingScore, setQuizPassingScore] = useState(70)
  const [quizMaxAttempts, setQuizMaxAttempts] = useState(3)
  const [quizTimeLimit, setQuizTimeLimit] = useState<number | ''>('')
  const [quizInstructions, setQuizInstructions] = useState('')
  const [quizQuestions, setQuizQuestions] = useState<InlineQuestion[]>([{ ...EMPTY_QUESTION }])

  // Survey inline fields
  const [surveyAnonymous, setSurveyAnonymous] = useState(true)
  const [surveyDescription, setSurveyDescription] = useState('')
  const [surveyAllowMultiple, setSurveyAllowMultiple] = useState(false)
  const [surveyShowResults, setSurveyShowResults] = useState(false)
  const [surveyQuestions, setSurveyQuestions] = useState<InlineQuestion[]>([{ ...EMPTY_QUESTION, question_type: 'text_input', options: [] }])

  // Assignment inline fields
  const [assignMaxPoints, setAssignMaxPoints] = useState(100)
  const [assignPassingPoints, setAssignPassingPoints] = useState(60)
  const [assignInstructions, setAssignInstructions] = useState('')
  const [assignType, setAssignType] = useState('file_upload')

  const resetAll = () => {
    setActivePane('main')
    setForm({ title_ru: '', title_tj: '', module_type: 'text', estimated_minutes: 0, is_required: true })
    setContentSource('upload')
    setContentSearch('')
    setSelectedFile(null)
    setQuizPassingScore(70); setQuizMaxAttempts(3); setQuizTimeLimit(''); setQuizInstructions('')
    setQuizQuestions([{ ...EMPTY_QUESTION }])
    setSurveyAnonymous(true); setSurveyDescription(''); setSurveyAllowMultiple(false); setSurveyShowResults(false)
    setSurveyQuestions([{ ...EMPTY_QUESTION, question_type: 'text_input', options: [] }])
    setAssignMaxPoints(100); setAssignPassingPoints(60); setAssignInstructions(''); setAssignType('file_upload')
  }

  const closeDialog = () => {
    resetAll()
    onClose()
  }

  const isFileType = FILE_MODULE_TYPES.includes(form.module_type)
  const contentType = CONTENT_TYPE_MAP[form.module_type] || 'other'
  const { data: contentBankItems, isLoading: isContentBankLoading } = useQuery({
    queryKey: ['course-module-content-bank', form.module_type, deferredContentSearch],
    queryFn: () => contentBankApi.list({
      page: 1,
      page_size: 18,
      content_type: contentType,
      status: 'ready',
      search: deferredContentSearch || undefined,
    }),
    enabled: open && activePane === 'content' && isFileType && contentSource === 'bank',
    staleTime: 60_000,
  })

  const chooseContentBankItem = (item: ContentBankListItem) => {
    setSelectedFile(null)
    setForm(f => ({
      ...f,
      content_id: item.id,
      title_ru: f.title_ru || item.title_ru,
      title_tj: f.title_tj || item.title_tj || item.title_ru,
    }))
  }

  const submitModule = () => {
    if (!form.title_ru.trim()) {
      toast.error('Введите название модуля на русском')
      titleRuInputRef.current?.focus()
      return
    }
    addMutation.mutate()
  }

  const addMutation = useMutation({
    mutationFn: async () => {
      let contentId = form.content_id ?? null

      if (selectedFile && FILE_MODULE_TYPES.includes(form.module_type)) {
        setUploading(true)
        try {
          const res = await coursesApi.uploadModuleFile(
            selectedFile,
            form.title_ru || selectedFile.name,
            form.title_tj || form.title_ru || selectedFile.name,
            contentType,
          )
          contentId = res.id
        } finally {
          setUploading(false)
        }
      }

      if (!['quiz', 'survey', 'assignment'].includes(form.module_type)) {
        return coursesApi.addModule(courseId, {
          ...form,
          activity_key: form.module_type,
          content_id: contentId,
          config_json: form.config_json ?? null,
        })
      }

      const createdModule = await coursesApi.addModule(courseId, {
        ...form,
        activity_key: form.module_type,
        content_id: contentId,
        config_json: null,
      })

      try {
        if (form.module_type === 'quiz') {
          const validQs = quizQuestions.filter(q => q.question_ru.trim())
          const questionIds: number[] = []
          for (const q of validQs) {
            const created = await coursesApi.createQuizQuestion({
              question_ru: q.question_ru,
              question_tj: q.question_tj || q.question_ru,
              question_type: q.question_type,
              points: q.points ?? 1,
              correct_answer: q.question_type === 'text_input' ? (q.correct_answer || undefined) : undefined,
              options: q.options.filter(o => o.text_ru.trim()).map(o => ({ ...o, text_tj: o.text_tj || o.text_ru })),
            })
            questionIds.push(created.id)
          }
          const quiz = await coursesApi.createQuiz({
            course_module_id: createdModule.id,
            title_ru: form.title_ru,
            title_tj: form.title_tj || form.title_ru,
            passing_score: quizPassingScore,
            max_attempts: quizMaxAttempts,
            time_limit_minutes: quizTimeLimit || null,
            instructions_ru: quizInstructions || undefined,
            question_ids: questionIds.length > 0 ? questionIds : undefined,
          })
          await coursesApi.updateModule(courseId, createdModule.id, { config_json: { quiz_id: quiz.id } })
        }

        if (form.module_type === 'survey') {
          const validQs = surveyQuestions.filter(q => q.question_ru.trim())
          const survey = await coursesApi.createSurvey({
            course_id: courseId,
            title_ru: form.title_ru,
            title_tj: form.title_tj || form.title_ru,
            description_ru: surveyDescription || undefined,
            description_tj: surveyDescription || undefined,
            is_anonymous: surveyAnonymous,
            allow_multiple_submissions: surveyAllowMultiple,
            show_results: surveyShowResults,
            questions: validQs.map(q => ({
              question_ru: q.question_ru,
              question_tj: q.question_tj || q.question_ru,
              question_type: q.question_type,
              is_required: q.is_required !== false,
              options: q.options.filter(o => o.text_ru.trim()).map(o => ({ text_ru: o.text_ru, text_tj: o.text_tj || o.text_ru })),
            })),
          })
          await coursesApi.updateModule(courseId, createdModule.id, { config_json: { survey_id: survey.id } })
        }

        if (form.module_type === 'assignment') {
          const assignment = await coursesApi.createAssignment({
            course_module_id: createdModule.id,
            title_ru: form.title_ru,
            title_tj: form.title_tj || form.title_ru,
            max_points: assignMaxPoints,
            passing_points: assignPassingPoints,
            assignment_type: assignType,
            instructions_ru: assignInstructions || undefined,
          })
          await coursesApi.updateModule(courseId, createdModule.id, { config_json: { assignment_id: assignment.id } })
        }

        return createdModule
      } catch (error) {
        await coursesApi.deleteModule(courseId, createdModule.id).catch(() => null)
        throw error
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['course', courseId] })
      toast.success('Модуль добавлен')
      onClose()
      resetAll()
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const isTextType = form.module_type === 'text'
  const currentTypeInfo = MODULE_TYPE_INFO[form.module_type] || MODULE_TYPE_INFO.text
  const CurrentTypeIcon = currentTypeInfo.icon
  const modalTone: keyof typeof MODAL_TONE_STYLES = form.module_type === 'survey' ? 'violet' : form.module_type === 'text' ? 'sky' : 'emerald'
  const contentHint = isTextType
    ? 'Заполните текст модуля на нужных языках. Это содержимое сразу увидит пользователь.'
    : isFileType
      ? 'Загрузите новый файл или выберите готовый материал из контент-банка без перехода на другую страницу.'
      : form.module_type === 'quiz'
        ? 'Соберите полноценный тест: вопросы, проходной балл, ограничения и правила показа результатов.'
        : form.module_type === 'survey'
          ? 'Настройте анонимность, описание и типы вопросов. Опрос создаётся сразу как полноценный survey-модуль.'
          : 'Проверьте настройки и завершите создание модуля.'

  return (
    <Dialog open={open} onOpenChange={v => !v && closeDialog()}>
      <DialogContent showCloseButton={false} className="max-w-3xl w-[min(980px,calc(100vw-1.5rem))] max-h-[min(900px,calc(100vh-1.5rem))] flex flex-col p-0 gap-0 overflow-hidden">
        <ModalHero
          icon={currentTypeInfo.icon}
          title="Новый модуль"
          description="Соберите модуль без переключений между экранами: сначала базовые поля, затем содержимое."
          onClose={closeDialog}
          tone={modalTone}
          meta={(
            <>
              <ModalMetaBadge><CurrentTypeIcon className="h-3.5 w-3.5" /> {currentTypeInfo.label}</ModalMetaBadge>
              {form.is_required !== false ? <ModalMetaBadge><CheckCircle2 className="h-3.5 w-3.5" /> Обязательный</ModalMetaBadge> : null}
            </>
          )}
        />

        <ModalTabs
          active={activePane}
          onChange={value => setActivePane(value as 'main' | 'content')}
          tabs={[
            { value: 'main', label: 'Основное' },
            { value: 'content', label: 'Контент' },
          ]}
        />

        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 space-y-4 dark:bg-slate-950">
          {activePane === 'main' && (
            <div className="space-y-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-left-1 motion-safe:duration-150">
              <ModalSection title="Базовые настройки" description="Выберите тип модуля, задайте названия и определите, обязателен ли он для прохождения.">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Тип модуля</h3>
                <select
                  value={form.module_type}
                  onChange={e => {
                    const nextType = e.target.value as ModuleType
                    setForm(f => ({ ...f, module_type: nextType, content_id: null, config_json: null, text_content_ru: null, text_content_tj: null }))
                    setContentSource('upload')
                    setContentSearch('')
                    setSelectedFile(null)
                    setActivePane(nextType === 'text' ? 'main' : 'content')
                  }}
                  className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                >
                  {Object.entries(MODULE_TYPE_INFO).map(([key, info]) => (
                    <option key={key} value={key}>{info.label}</option>
                  ))}
                </select>
              </ModalSection>

              <ModalSection title="Поля модуля" description="Эти данные используются в карточке модуля и в структуре курса.">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_180px]">
                  <div className="space-y-4">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em]">Название модуля</p>
                    <div className="space-y-3">
                      <BufferedInput
                        ref={titleRuInputRef}
                        className="rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80"
                        value={form.title_ru}
                        onValueChange={value => setForm(f => ({ ...f, title_ru: value }))}
                        placeholder="Название модуля (RU)"
                      />
                      <BufferedInput
                        className="rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80"
                        value={form.title_tj}
                        onValueChange={value => setForm(f => ({ ...f, title_tj: value }))}
                        placeholder="Название модуля (TJ)"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em]">Длительность</p>
                    <Input
                      className="rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80"
                      type="number"
                      min={0}
                      value={form.estimated_minutes ?? 0}
                      onChange={e => setForm(f => ({ ...f, estimated_minutes: Number(e.target.value) }))}
                    />
                  </div>
                </div>

                <label className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3.5 py-2 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
                  <input
                    type="checkbox"
                    checked={form.is_required !== false}
                    onChange={e => setForm(f => ({ ...f, is_required: e.target.checked }))}
                    className="h-4 w-4"
                  />
                  <span>Обязательный модуль</span>
                </label>
              </ModalSection>
            </div>
          )}

          {activePane === 'content' && (
            <div className="space-y-4 pt-1 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-1 motion-safe:duration-150">
            <div className="rounded-[20px] border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              {contentHint}
            </div>
            {isTextType && (
              <div className="space-y-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-150">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Текстовое содержание</p>
                <div className="grid gap-4">
                  <BufferedTextarea
                    className="w-full rounded-[24px] border border-gray-200 bg-white p-4 text-sm shadow-sm transition-all focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none min-h-[180px] dark:border-gray-700 dark:bg-gray-800"
                    placeholder="Введите текст модуля на русском (поддерживается HTML)..."
                    value={form.text_content_ru ?? ''}
                    onValueChange={value => setForm(f => ({ ...f, text_content_ru: value }))}
                  />
                  <BufferedTextarea
                    className="w-full rounded-[24px] border border-gray-200 bg-white p-4 text-sm shadow-sm transition-all focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none min-h-[120px] dark:border-gray-700 dark:bg-gray-800"
                    placeholder="Матни модул ба тоҷикӣ..."
                    value={form.text_content_tj ?? ''}
                    onValueChange={value => setForm(f => ({ ...f, text_content_tj: value }))}
                  />
                </div>
              </div>
            )}

            {isFileType && (
              <div className="space-y-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-150">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Файл контента</p>
                <div className="flex flex-wrap gap-2 rounded-[24px] bg-white p-2 shadow-sm dark:bg-gray-800">
                  <button
                    type="button"
                    onClick={() => {
                      setContentSource('upload')
                      setForm(f => ({ ...f, content_id: null }))
                    }}
                    className={cn(
                      "flex-1 min-w-[180px] rounded-[18px] px-4 py-3 text-sm font-bold transition-all",
                      contentSource === 'upload'
                        ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/25"
                        : "text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700/60"
                    )}
                  >
                    Загрузить новый файл
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContentSource('bank')
                      setSelectedFile(null)
                    }}
                    className={cn(
                      "flex-1 min-w-[180px] rounded-[18px] px-4 py-3 text-sm font-bold transition-all",
                      contentSource === 'bank'
                        ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/25"
                        : "text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700/60"
                    )}
                  >
                    Выбрать из контент-банка
                  </button>
                </div>

                {contentSource === 'upload' ? (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      accept={
                        form.module_type === 'scorm' ? '.zip' :
                        form.module_type === 'h5p' ? '.h5p,.zip' :
                        form.module_type === 'video' ? 'video/*' :
                        '*'
                      }
                      onChange={e => {
                        setForm(f => ({ ...f, content_id: null }))
                        setSelectedFile(e.target.files?.[0] ?? null)
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "w-full flex flex-col items-center justify-center gap-4 rounded-[32px] border-2 border-dashed p-10 transition-colors duration-200",
                        selectedFile
                          ? "bg-emerald-50/50 border-emerald-300 dark:bg-emerald-950/20 dark:border-emerald-800"
                          : "bg-white border-gray-200 hover:border-emerald-400 hover:bg-emerald-50/30 dark:bg-gray-800 dark:border-gray-700"
                      )}
                    >
                      <div className={cn(
                        "w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500",
                        selectedFile ? "bg-emerald-500 text-white scale-110 shadow-lg shadow-emerald-500/30" : "bg-gray-100 text-gray-400 dark:bg-gray-700"
                      )}>
                        {selectedFile ? <Check className="h-8 w-8" strokeWidth={3} /> : <Upload className="h-8 w-8" />}
                      </div>
                      <div className="text-center">
                        <p className="font-bold text-gray-900 dark:text-white">
                          {selectedFile ? selectedFile.name : 'Выберите файл для загрузки'}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          {selectedFile ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB` : `Максимальный размер 500MB · Формат ${form.module_type === 'scorm' ? '.zip' : form.module_type === 'h5p' ? '.h5p' : 'любой'}`}
                        </p>
                      </div>
                    </button>
                  </>
                ) : (
                  <div className="space-y-4 rounded-[28px] border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <Input
                        value={contentSearch}
                        onChange={e => setContentSearch(e.target.value)}
                        placeholder="Поиск по контент-банку"
                        className="h-12 rounded-2xl border-gray-200 bg-gray-50 pl-11 dark:border-gray-700 dark:bg-gray-900"
                      />
                    </div>

                    {isContentBankLoading ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {Array.from({ length: 4 }).map((_, index) => (
                          <Skeleton key={index} className="h-28 rounded-[22px]" />
                        ))}
                      </div>
                    ) : contentBankItems?.items?.length ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {contentBankItems.items.map(item => {
                          const isSelected = form.content_id === item.id
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => chooseContentBankItem(item)}
                              className={cn(
                                "rounded-[22px] border p-4 text-left transition-all",
                                isSelected
                                  ? "border-emerald-500 bg-emerald-50 shadow-md shadow-emerald-500/10 dark:bg-emerald-950/20 dark:border-emerald-700"
                                  : "border-gray-200 bg-gray-50 hover:border-emerald-300 hover:bg-white dark:border-gray-700 dark:bg-gray-900/60 dark:hover:bg-gray-900"
                              )}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold text-gray-900 dark:text-white">{item.title_ru}</p>
                                  <p className="mt-1 truncate text-xs text-gray-500">{item.original_filename}</p>
                                </div>
                                {isSelected && (
                                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                                    <Check className="h-4 w-4" strokeWidth={3} />
                                  </span>
                                )}
                              </div>
                              <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                                <Badge variant="secondary" className="rounded-lg bg-white dark:bg-gray-800">
                                  ID {item.id}
                                </Badge>
                                <span>{formatFileSize(item.file_size)}</span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="rounded-[22px] border border-dashed border-gray-200 bg-gray-50 px-5 py-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900/50">
                        Подходящий контент не найден. Попробуйте изменить поиск или загрузить новый файл.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {form.module_type === 'quiz' && (
              <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-150">
                <div className="p-6 rounded-[28px] bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50">
                  <p className="text-[11px] font-bold text-emerald-600/70 uppercase tracking-[0.2em] mb-4">Настройки теста</p>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Проходной %</p>
                      <Input type="number" min={0} max={100} className="rounded-xl border-emerald-200 font-bold dark:border-emerald-900" value={quizPassingScore} onChange={e => setQuizPassingScore(Number(e.target.value))} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Попытки</p>
                      <Input type="number" min={1} className="rounded-xl border-emerald-200 font-bold dark:border-emerald-900" value={quizMaxAttempts} onChange={e => setQuizMaxAttempts(Number(e.target.value))} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Время (мин)</p>
                      <Input type="number" min={0} placeholder="∞" className="rounded-xl border-emerald-200 font-bold dark:border-emerald-900" value={quizTimeLimit} onChange={e => setQuizTimeLimit(e.target.value ? Number(e.target.value) : '')} />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em]">Вопросы теста</p>
                    <Badge variant="secondary" className="rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 font-bold">{quizQuestions.length}</Badge>
                  </div>
                  <div className="space-y-4">
                    {quizQuestions.map((q, i) => (
                      <InlineQuestionEditor
                        key={i}
                        question={q}
                        index={i}
                        onChange={nq => { const arr = [...quizQuestions]; arr[i] = nq; setQuizQuestions(arr) }}
                        onRemove={() => quizQuestions.length > 1 && setQuizQuestions(quizQuestions.filter((_, j) => j !== i))}
                      />
                    ))}
                  </div>
                  <Button
                    onClick={() => setQuizQuestions([...quizQuestions, { ...EMPTY_QUESTION }])}
                    className="w-full h-14 rounded-[22px] border-2 border-dashed border-emerald-300 bg-emerald-50/30 text-emerald-600 font-bold hover:bg-emerald-50 hover:border-emerald-400 transition-all dark:border-emerald-800 dark:bg-emerald-950/10"
                  >
                    <Plus className="h-5 w-5 mr-2" strokeWidth={3} /> Добавить вопрос
                  </Button>
                </div>
              </div>
            )}

            {/* ... other types follow the same pattern ... */}
            {form.module_type === 'survey' && (
              <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-150">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-6 rounded-[28px] bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/50 space-y-4">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div
                        onClick={() => setSurveyAnonymous(v => !v)}
                        className={cn(
                          "w-12 h-6.5 rounded-full transition-all duration-300 relative p-1",
                          surveyAnonymous ? "bg-violet-500" : "bg-gray-200 dark:bg-gray-700"
                        )}
                      >
                        <div className={cn(
                          "w-4.5 h-4.5 rounded-full bg-white shadow-md transition-transform duration-300",
                          surveyAnonymous ? "translate-x-5.5" : "translate-x-0"
                        )} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">Анонимный опрос</span>
                        <span className="text-xs text-gray-500">Ответы пользователей будут скрыты</span>
                      </div>
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input type="checkbox" checked={surveyAllowMultiple} onChange={e => setSurveyAllowMultiple(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
                      <span>Разрешить повторную отправку</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input type="checkbox" checked={surveyShowResults} onChange={e => setSurveyShowResults(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
                      <span>Показывать агрегированные результаты</span>
                    </label>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em]">Описание опроса</p>
                    <BufferedTextarea
                      className="w-full rounded-[24px] border border-gray-200 bg-white p-4 text-sm shadow-sm transition-all focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 focus:outline-none min-h-[160px] dark:border-gray-700 dark:bg-gray-800"
                      placeholder="Кратко объясните цель опроса и что вы ожидаете от участников..."
                      value={surveyDescription}
                      onValueChange={setSurveyDescription}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em]">Вопросы опроса</p>
                    <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300">{surveyQuestions.length}</Badge>
                  </div>
                  <div className="space-y-4">
                    {surveyQuestions.map((q, i) => (
                      <InlineQuestionEditor
                        key={i}
                        question={q}
                        index={i}
                        isSurvey
                        onChange={nq => { const arr = [...surveyQuestions]; arr[i] = nq; setSurveyQuestions(arr) }}
                        onRemove={() => surveyQuestions.length > 1 && setSurveyQuestions(surveyQuestions.filter((_, j) => j !== i))}
                      />
                    ))}
                  </div>
                  <Button
                    onClick={() => setSurveyQuestions([...surveyQuestions, { ...EMPTY_QUESTION, question_type: 'text_input', options: [] }])}
                    className="w-full h-14 rounded-[22px] border-2 border-dashed border-violet-300 bg-violet-50/30 text-violet-600 font-bold hover:bg-violet-50 transition-all dark:border-violet-800 dark:bg-violet-950/10"
                  >
                    <Plus className="h-5 w-5 mr-2" strokeWidth={3} /> Добавить вопрос
                  </Button>
                </div>
              </div>
            )}

            {form.module_type === 'assignment' && (
              <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-150">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-6 rounded-[28px] bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 space-y-4">
                    <p className="text-[11px] font-bold text-amber-600/70 uppercase tracking-[0.2em]">Баллы</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-gray-400 uppercase">Максимум</p>
                        <Input type="number" min={1} className="rounded-xl border-amber-200 font-bold" value={assignMaxPoints} onChange={e => setAssignMaxPoints(Number(e.target.value))} />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-gray-400 uppercase">Проходной</p>
                        <Input type="number" min={0} className="rounded-xl border-amber-200 font-bold" value={assignPassingPoints} onChange={e => setAssignPassingPoints(Number(e.target.value))} />
                      </div>
                    </div>
                  </div>
                  <div className="p-6 rounded-[28px] bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 space-y-4">
                    <p className="text-[11px] font-bold text-amber-600/70 uppercase tracking-[0.2em]">Формат ответа</p>
                    <select
                      value={assignType}
                      onChange={event => setAssignType(event.target.value)}
                      className="h-11 w-full rounded-xl border border-amber-200 bg-white px-3 text-sm font-medium dark:border-amber-900 dark:bg-gray-900"
                    >
                      <option value="file_upload">Загрузка файла</option>
                      <option value="text_response">Текстовый ответ</option>
                      <option value="link">Ссылка на работу</option>
                      <option value="mixed">Комбинированный</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-4">
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Инструкции к заданию</p>
                  <BufferedTextarea
                    className="w-full rounded-[24px] border border-gray-200 bg-white p-4 text-sm shadow-sm transition-all focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none min-h-[140px] dark:border-gray-700 dark:bg-gray-800"
                    placeholder="Опишите подробно что должен сделать сотрудник..."
                    value={assignInstructions}
                    onValueChange={setAssignInstructions}
                  />
                </div>
              </div>
            )}
          </div>
          )}
        </div>

        <ModalFooterBar>
          <Button variant="outline" className="rounded-xl" onClick={closeDialog}>Отмена</Button>
          {activePane === 'main' ? (
            <Button className="flex-1 rounded-xl" onClick={() => setActivePane('content')}>К настройке контента</Button>
          ) : (
            <Button className="flex-1 rounded-xl" onClick={submitModule} disabled={addMutation.isPending || uploading}>
              {uploading || addMutation.isPending ? 'Создание...' : 'Создать модуль'}
            </Button>
          )}
        </ModalFooterBar>
      </DialogContent>
    </Dialog>
  )
}

// ── Edit Module Dialog ────────────────────────────────────────────────────────

function EditModuleDialog({
  courseId,
  module,
  open,
  onClose,
}: {
  courseId: number
  module: CourseModule
  open: boolean
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [activePane, setActivePane] = useState<'main' | 'content'>('main')
  const [form, setForm] = useState<ModuleUpdateData>({
    title_ru: module.title_ru,
    title_tj: module.title_tj,
    description_ru: module.description_ru,
    estimated_minutes: module.estimated_minutes,
    is_required: module.is_required,
    text_content_ru: module.text_content_ru,
    text_content_tj: module.text_content_tj,
  })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isFileType = FILE_MODULE_TYPES.includes(module.module_type)
  const isTextType = module.module_type === 'text'
  const currentTypeInfo = MODULE_TYPE_INFO[module.module_type] || MODULE_TYPE_INFO.text
  const CurrentTypeIcon = currentTypeInfo.icon
  const modalTone: keyof typeof MODAL_TONE_STYLES = module.module_type === 'survey' ? 'violet' : module.module_type === 'text' ? 'sky' : 'emerald'
  const contentHint = isTextType
    ? 'Отредактируйте текст и перевод модуля. Изменения сразу повлияют на то, что видит learner.'
    : isFileType
      ? 'При необходимости замените файл модуля на новый. Старый контент останется, пока вы не сохраните изменения.'
      : 'Проверьте содержимое и сохраните изменения, когда будете готовы.'

  const updateMutation = useMutation({
    mutationFn: async () => {
      let contentId = form.content_id ?? undefined

      if (selectedFile && isFileType) {
        setUploading(true)
        try {
          const contentTypeStr = CONTENT_TYPE_MAP[module.module_type] || 'other'
          const res = await coursesApi.uploadModuleFile(
            selectedFile,
            form.title_ru || module.title_ru,
            form.title_tj || module.title_tj,
            contentTypeStr,
          )
          contentId = res.id
        } finally {
          setUploading(false)
        }
      }

      const data: ModuleUpdateData = { ...form, activity_key: form.module_type }
      if (contentId !== undefined) data.content_id = contentId

      return coursesApi.updateModule(courseId, module.id, data)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['course', courseId] })
      toast.success('Модуль обновлён')
      onClose()
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent showCloseButton={false} className="max-w-3xl w-[min(980px,calc(100vw-1.5rem))] max-h-[min(900px,calc(100vh-1.5rem))] flex flex-col p-0 gap-0 overflow-hidden">
        <ModalHero
          icon={Pencil}
          title="Редактировать модуль"
          description="Измените структуру, описание и содержимое модуля в одном компактном окне."
          onClose={onClose}
          tone={modalTone}
          meta={(
            <>
              <ModalMetaBadge><CurrentTypeIcon className="h-3.5 w-3.5" /> {currentTypeInfo.label}</ModalMetaBadge>
              {form.is_required !== false ? <ModalMetaBadge><CheckCircle2 className="h-3.5 w-3.5" /> Обязательный</ModalMetaBadge> : null}
            </>
          )}
        />

        <ModalTabs
          active={activePane}
          onChange={value => setActivePane(value as 'main' | 'content')}
          tabs={[
            { value: 'main', label: 'Основное' },
            { value: 'content', label: 'Контент' },
          ]}
        />

        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 space-y-4 dark:bg-slate-950">
          {activePane === 'main' && (
            <div className="space-y-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-left-1 motion-safe:duration-150">
              <ModalSection title="Поля модуля" description="Обновите названия, краткое описание и длительность прохождения.">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_180px]">
            <div className="space-y-4">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Название модуля</p>
              <div className="space-y-3">
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    <span className="text-[10px] font-black text-emerald-500/50 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded-md">RU</span>
                  </div>
                  <BufferedInput
                    className="pl-14 h-13 rounded-2xl border-gray-200 bg-white shadow-sm transition-all focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 dark:border-gray-700 dark:bg-gray-800"
                    placeholder="Название модуля"
                    value={form.title_ru ?? ''}
                    onValueChange={value => setForm(f => ({ ...f, title_ru: value }))}
                  />
                </div>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    <span className="text-[10px] font-black text-blue-500/50 bg-blue-50 dark:bg-blue-950 px-1.5 py-0.5 rounded-md">TJ</span>
                  </div>
                  <BufferedInput
                    className="pl-14 h-13 rounded-2xl border-gray-200 bg-white shadow-sm transition-all focus-visible:ring-blue-500/20 focus-visible:border-blue-500 dark:border-gray-700 dark:bg-gray-800"
                    placeholder="Унвони модул ба тоҷикӣ"
                    value={form.title_tj ?? ''}
                    onValueChange={value => setForm(f => ({ ...f, title_tj: value }))}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Длительность</p>
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-gray-400" />
                <Input
                  type="number" min={0}
                  className="pl-11 pr-12 h-13 rounded-2xl border-gray-200 bg-white shadow-sm text-center font-bold focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 dark:border-gray-700 dark:bg-gray-800"
                  value={form.estimated_minutes ?? 0}
                  onChange={e => setForm(f => ({ ...f, estimated_minutes: Number(e.target.value) }))}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">МИН</span>
              </div>
            </div>
          </div>

                <div className="space-y-4">
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Описание модуля</p>
                  <BufferedTextarea
                    className="w-full rounded-[24px] border border-gray-200 bg-white p-4 text-sm shadow-sm transition-all focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none min-h-[100px] dark:border-gray-700 dark:bg-gray-800"
                    placeholder="Краткое описание того, о чем этот модуль..."
                    value={form.description_ru ?? ''}
                    onValueChange={value => setForm(f => ({ ...f, description_ru: value }))}
                  />
                </div>

              <label className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3.5 py-2 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
                <input
                  type="checkbox"
                  checked={form.is_required !== false}
                  onChange={e => setForm(f => ({ ...f, is_required: e.target.checked }))}
                  className="h-4 w-4"
                />
                <span>Обязательный модуль</span>
              </label>
              </ModalSection>
            </div>
          )}

          {activePane === 'content' && (
            <div className="space-y-4 pt-1 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-1 motion-safe:duration-150">
            <div className="rounded-[20px] border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              {contentHint}
            </div>
            {isTextType && (
              <div className="space-y-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-150">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Текстовое содержание</p>
                <div className="grid gap-4">
                  <BufferedTextarea
                    className="w-full rounded-[24px] border border-gray-200 bg-white p-4 text-sm shadow-sm transition-all focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none min-h-[200px] dark:border-gray-700 dark:bg-gray-800"
                    placeholder="Введите текст модуля на русском (поддерживается HTML)..."
                    value={form.text_content_ru ?? ''}
                    onValueChange={value => setForm(f => ({ ...f, text_content_ru: value }))}
                  />
                  <BufferedTextarea
                    className="w-full rounded-[24px] border border-gray-200 bg-white p-4 text-sm shadow-sm transition-all focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none min-h-[140px] dark:border-gray-700 dark:bg-gray-800"
                    placeholder="Матни модул ба тоҷикӣ..."
                    value={form.text_content_tj ?? ''}
                    onValueChange={value => setForm(f => ({ ...f, text_content_tj: value }))}
                  />
                </div>
              </div>
            )}

            {isFileType && (
              <div className="space-y-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-150">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Файл модуля</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept={
                    module.module_type === 'scorm' ? '.zip' :
                    module.module_type === 'h5p' ? '.h5p,.zip' :
                    module.module_type === 'video' ? 'video/*' :
                    '*'
                  }
                  onChange={e => setSelectedFile(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "w-full flex flex-col items-center justify-center gap-4 p-10 rounded-[32px] border-2 border-dashed transition-all duration-300",
                    selectedFile || module.content_id
                      ? "bg-emerald-50/50 border-emerald-300 dark:bg-emerald-950/20 dark:border-emerald-800"
                      : "bg-white border-gray-200 hover:border-emerald-400 hover:bg-emerald-50/30 dark:bg-gray-800 dark:border-gray-700"
                  )}
                >
                  <div className={cn(
                    "w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500",
                    selectedFile || module.content_id ? "bg-emerald-500 text-white scale-110 shadow-lg shadow-emerald-500/30" : "bg-gray-100 text-gray-400 dark:bg-gray-700"
                  )}>
                    {selectedFile || module.content_id ? <Check className="h-8 w-8" strokeWidth={3} /> : <Upload className="h-8 w-8" />}
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-gray-900 dark:text-white">
                      {selectedFile ? selectedFile.name : module.content_id ? `Файл загружен (ID: ${module.content_id})` : 'Выберите файл для замены'}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      {selectedFile ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB` : 'Нажмите, чтобы выбрать новый файл'}
                    </p>
                  </div>
                </button>
              </div>
            )}
            </div>
          )}
        </div>

        <ModalFooterBar>
          <Button variant="outline" className="rounded-xl" onClick={onClose}>Отмена</Button>
          {activePane === 'main' ? (
            <Button className="flex-1 rounded-xl" onClick={() => setActivePane('content')}>К редактированию контента</Button>
          ) : (
            <Button className="flex-1 rounded-xl" onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending || uploading}>
              {uploading || updateMutation.isPending ? 'Сохранение...' : 'Сохранить модуль'}
            </Button>
          )}
        </ModalFooterBar>
      </DialogContent>
    </Dialog>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function AdminCourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const courseId = Number(id)
  const router   = useRouter()
  const qc       = useQueryClient()
  const { lang } = useLang()

  const [editOpen, setEditOpen]     = useState(false)
  const [addModOpen, setAddModOpen] = useState(false)
  const [showVersions, setShowVersions] = useState(false)
  const [editingModule, setEditingModule] = useState<CourseModule | null>(null)
  const [showParticipants, setShowParticipants] = useState(false)
  const [moduleSelectOpen, setModuleSelectOpen] = useState(false)
  const [moduleSelectUser, setModuleSelectUser] = useState<CourseParticipant | null>(null)

  const { data: course, isLoading } = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => coursesApi.get(courseId),
    enabled: !!courseId,
  })

  const { data: versionsResp } = useQuery({
    queryKey: ['courseVersions', courseId],
    queryFn: () => coursesApi.versions(courseId),
    enabled: showVersions && !!courseId,
  })

  const publishMutation = useMutation({
    mutationFn: () => coursesApi.publish(courseId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['course', courseId] }); toast.success('Курс опубликован') },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const archiveMutation = useMutation({
    mutationFn: () => coursesApi.archive(courseId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['course', courseId] }); toast.success('Курс архивирован') },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const cloneMutation = useMutation({
    mutationFn: () => coursesApi.clone(courseId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['courses'] })
      toast.success('Курс клонирован')
      router.push(`/admin/courses/${res.new_course_id}`)
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const deleteModMutation = useMutation({
    mutationFn: (moduleId: number) => coursesApi.deleteModule(courseId, moduleId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['course', courseId] }); toast.success('Модуль удалён') },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const reorderMutation = useMutation({
    mutationFn: (ids: number[]) => coursesApi.reorderModules(courseId, ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['course', courseId] }),
    onError: () => toast.error('Ошибка при перестановке'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => coursesApi.deleteCourse(courseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['courses'] })
      qc.removeQueries({ queryKey: ['course', courseId] })
      toast.success('Курс удалён')
      router.push('/admin/courses')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка удаления'),
  })

  const rollbackMutation = useMutation({
    mutationFn: (version: number) => coursesApi.rollback(courseId, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['course', courseId] })
      qc.invalidateQueries({ queryKey: ['courseVersions', courseId] })
      toast.success('Откат выполнен')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
  })

  const { data: participants } = useQuery({
    queryKey: ['course-participants', courseId],
    queryFn: () => progressApi.getCourseParticipants(courseId),
    enabled: showParticipants && !!courseId,
  })

  const resetProgressMutation = useMutation({
    mutationFn: (userId: number) => progressApi.resetUserProgress(courseId, userId),
    onSuccess: (data) => {
      toast.success(`Прогресс сброшен. Списано ${data.points_deducted ?? 0} баллов`)
      qc.invalidateQueries({ queryKey: ['course-participants', courseId] })
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка сброса прогресса'),
  })

  const forceCompleteCourseMutation = useMutation({
    mutationFn: (userId: number) => progressApi.forceCompleteCourse(courseId, userId),
    onSuccess: (data) => {
      toast.success(`Курс завершён. Начислено ${data.points_awarded ?? 0} баллов`)
      qc.invalidateQueries({ queryKey: ['course-participants', courseId] })
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка завершения курса'),
  })

  const forceCompleteModuleMutation = useMutation({
    mutationFn: ({ moduleId, userId }: { moduleId: number; userId: number }) =>
      progressApi.forceCompleteModule(courseId, moduleId, userId),
    onSuccess: (data) => {
      toast.success(`Модуль завершён. Начислено ${data.points_awarded ?? 0} баллов`)
      qc.invalidateQueries({ queryKey: ['course-participants', courseId] })
      setModuleSelectOpen(false)
      setModuleSelectUser(null)
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка завершения модуля'),
  })

  function moveModule(idx: number, dir: -1 | 1) {
    if (!course?.modules) return
    const ids = [...course.modules].sort((a, b) => a.sort_order - b.sort_order).map(m => m.id)
    const newIdx = idx + dir
    if (newIdx < 0 || newIdx >= ids.length) return
    ;[ids[idx], ids[newIdx]] = [ids[newIdx], ids[idx]]
    reorderMutation.mutate(ids)
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-6 max-w-6xl">
        <Skeleton className="h-52 w-full rounded-[32px]" />
        <div className="grid md:grid-cols-5 gap-4">
          {[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-[28px]" />)}
        </div>
        <Skeleton className="h-40 rounded-[28px]" />
        <Skeleton className="h-64 rounded-[28px]" />
      </div>
    )
  }

  if (!course) {
    return (
      <div className="flex items-center gap-3 text-gray-400 py-8">
        <BookOpen className="h-5 w-5" /> Курс не найден
      </div>
    )
  }

  const title    = t({ ru: course.title_ru, tj: course.title_tj }, lang)
  const modules  = [...(course.modules ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const publishedLabel = course.published_at
    ? new Date(course.published_at).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' })
    : 'Не опубликован'
  const updatedLabel = new Date(course.updated_at).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' })
  const visibilityLabel = course.is_public ? 'Публичный доступ' : 'Ограниченный доступ'

  return (
    <div className="space-y-6 max-w-6xl pb-10">

      <section className="relative overflow-hidden rounded-[32px] border border-emerald-100 bg-gradient-to-br from-[#f7fff8] via-white to-[#eefbf5] p-6 shadow-[0_32px_80px_-40px_rgba(16,185,129,0.45)] dark:border-emerald-900/40 dark:from-[#0b1b18] dark:via-[#111827] dark:to-[#13221d]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.18),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.12),transparent_24%)]" />
        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.back()}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/80 bg-white/85 text-gray-500 shadow-sm transition hover:-translate-x-0.5 hover:text-emerald-600 dark:border-white/10 dark:bg-gray-800/80 dark:text-gray-300"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs px-3 py-1.5 rounded-full font-semibold ${STATUS_COLORS[course.status] ?? ''}`}>
                  {STATUS_LABELS[course.status] ?? course.status}
                </span>
                <span className="rounded-full bg-gray-900 px-3 py-1.5 text-xs font-mono font-medium text-white dark:bg-white dark:text-gray-900">
                  v{course.version}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="text-3xl font-bold tracking-tight text-gray-950 dark:text-white md:text-4xl">{title}</h1>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600 dark:text-gray-300">
                    {course.short_description_ru || course.description_ru || 'Курс настроен и готов к управлению. Здесь можно менять структуру, публикацию и параметры завершения.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <MetaPill icon={course.is_public ? Globe : Lock}>{visibilityLabel}</MetaPill>
                <MetaPill icon={CalendarDays}>Обновлён {updatedLabel}</MetaPill>
                <MetaPill icon={Award}>{course.completion_points ?? 100} баллов за завершение</MetaPill>
                <MetaPill icon={CheckCircle2}>Порог {course.completion_threshold ?? 100}%</MetaPill>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                className="h-11 rounded-2xl bg-gray-950 px-4 text-white shadow-lg shadow-gray-900/10 hover:bg-black dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="mr-2 h-4 w-4" /> Редактировать курс
              </Button>

              {course.status === 'draft' && (
                <Button
                  className="h-11 rounded-2xl bg-emerald-500 px-4 text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-600"
                  onClick={() => publishMutation.mutate()}
                  disabled={publishMutation.isPending}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Опубликовать
                </Button>
              )}

              {course.status === 'published' && (
                <Button
                  variant="outline"
                  className="h-11 rounded-2xl border-amber-300 bg-white/80 px-4 text-amber-700 hover:bg-amber-50 dark:border-amber-600 dark:bg-transparent dark:text-amber-400 dark:hover:bg-amber-900/20"
                  onClick={() => archiveMutation.mutate()}
                  disabled={archiveMutation.isPending}
                >
                  <Archive className="mr-2 h-4 w-4" /> Архивировать
                </Button>
              )}

              {course.status === 'archived' && (
                <Button
                  className="h-11 rounded-2xl bg-emerald-500 px-4 text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-600"
                  onClick={() => publishMutation.mutate()}
                  disabled={publishMutation.isPending}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Опубликовать
                </Button>
              )}

              <Button
                variant="outline"
                className="h-11 rounded-2xl border-white/80 bg-white/80 px-4 hover:bg-white dark:border-white/10 dark:bg-gray-800/70 dark:hover:bg-gray-800"
                onClick={() => cloneMutation.mutate()}
                disabled={cloneMutation.isPending}
              >
                <Copy className="mr-2 h-4 w-4" /> Клонировать
              </Button>

              <Button
                variant="outline"
                className="h-11 rounded-2xl border-white/80 bg-white/80 px-4 hover:bg-white dark:border-white/10 dark:bg-gray-800/70 dark:hover:bg-gray-800"
                onClick={() => setShowVersions(v => !v)}
              >
                <History className="mr-2 h-4 w-4" /> {showVersions ? 'Скрыть версии' : 'История версий'}
              </Button>

              <Button
                variant="outline"
                className="h-11 rounded-2xl border-red-300 bg-white/80 px-4 text-red-600 hover:bg-red-50 dark:border-red-600 dark:bg-transparent dark:text-red-400 dark:hover:bg-red-900/20"
                onClick={() => {
                  if (confirm('Вы уверены? Курс и все модули будут удалены безвозвратно.')) {
                    deleteMutation.mutate()
                  }
                }}
                disabled={deleteMutation.isPending}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Удалить
              </Button>
            </div>
          </div>

          <div className="grid gap-3 self-start sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-[28px] border border-white/70 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-gray-800/85">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Публикация</p>
              <p className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">{publishedLabel}</p>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                {course.creator_name ? `Автор: ${course.creator_name}` : 'Автор не указан'}
              </p>
            </div>

            <div className="rounded-[28px] border border-white/70 bg-gray-950 p-5 text-white shadow-[0_22px_50px_-30px_rgba(15,23,42,0.65)] dark:border-white/10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">Состав</p>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-3xl font-bold">{modules.length}</p>
                  <p className="text-sm text-white/60">модулей в курсе</p>
                </div>
                <BookOpen className="h-8 w-8 text-emerald-300" />
              </div>
              <div className="mt-4 h-2 rounded-full bg-white/10">
                <div
                  className="h-2 rounded-full bg-gradient-to-r from-emerald-400 via-lime-300 to-cyan-300"
                  style={{ width: `${Math.min(100, Math.max(18, modules.length * 16))}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatTile icon={BookOpen} label="Модулей" value={String(course.modules_count ?? 0)} tone="from-sky-50 via-white to-blue-50 dark:from-sky-950/30 dark:via-gray-800 dark:to-blue-950/20" />
        <StatTile icon={Clock} label="Длительность" value={`${course.estimated_minutes ?? 0} мин`} tone="from-violet-50 via-white to-fuchsia-50 dark:from-violet-950/30 dark:via-gray-800 dark:to-fuchsia-950/20" />
        <StatTile icon={CheckCircle2} label="Порог" value={`${course.completion_threshold ?? 100}%`} tone="from-emerald-50 via-white to-lime-50 dark:from-emerald-950/30 dark:via-gray-800 dark:to-lime-950/20" />
        <StatTile icon={Award} label="Баллы" value={String(course.completion_points ?? 100)} tone="from-amber-50 via-white to-orange-50 dark:from-amber-950/30 dark:via-gray-800 dark:to-orange-950/20" />
        <StatTile icon={FileText} label="Категория" value={course.category_name ?? 'Без категории'} tone="from-cyan-50 via-white to-sky-50 dark:from-cyan-950/30 dark:via-gray-800 dark:to-sky-950/20" />
      </div>

      {/* ── Cover image ── */}
      {course.cover_url && (
        <Card>
          <CardHeader title="Обложка" />
          <div className="px-6 py-4">
            <img src={course.cover_url} alt="Обложка курса" className="w-full max-h-48 object-cover rounded-xl" />
          </div>
        </Card>
      )}

      {/* ── Description ── */}
      {(course.description_ru || course.short_description_ru) && (
        <Card>
          <CardHeader title="Описание" />
          <div className="px-6 py-5 space-y-3">
            {course.short_description_ru && (
              <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
                {course.short_description_ru}
              </p>
            )}
            {course.description_ru && (
              <p className="max-w-3xl text-sm leading-7 text-gray-600 dark:text-gray-300">
                {course.description_ru}
              </p>
            )}
          </div>
        </Card>
      )}

      {/* ── Modules ── */}
      <Card>
        <CardHeader
          title="Модули"
          extra={
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
                {modules.length}
              </span>
              <Button
                size="sm"
                className="h-7 gap-1 text-xs px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white"
                onClick={() => setAddModOpen(true)}
              >
                <Plus className="h-3 w-3" /> Добавить
              </Button>
            </div>
          }
        />

        {modules.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 text-gray-400">
            <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-emerald-50 dark:bg-emerald-950/20">
              <FileText className="h-8 w-8 opacity-40" />
            </div>
            <p className="text-sm font-medium">Нет модулей</p>
            <button
              onClick={() => setAddModOpen(true)}
              className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-600 transition hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300"
            >
              + Добавить первый модуль
            </button>
          </div>
        ) : (
          <div className="grid gap-3 p-3">
            {modules.map((m, idx) => {
              const Icon = MODULE_ICONS[m.module_type] ?? FileText
              return (
                <div key={m.id} className="group rounded-[24px] border border-emerald-100/80 bg-gradient-to-r from-white via-white to-emerald-50/40 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-36px_rgba(16,185,129,0.45)] dark:border-gray-700 dark:from-gray-800 dark:via-gray-800 dark:to-emerald-950/10">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-lime-400 text-sm font-bold text-white shadow-lg shadow-emerald-500/20">
                        {idx + 1}
                      </span>

                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-700 flex-shrink-0">
                        <Icon className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-base font-semibold text-gray-900 dark:text-white">
                            {t({ ru: m.title_ru, tj: m.title_tj }, lang)}
                          </p>
                          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                            {MODULE_TYPE_LABELS[m.module_type] ?? m.module_type}
                          </span>
                          {m.is_required && (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                              Обязательный
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500 dark:text-gray-400">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 shadow-sm dark:bg-gray-700/70">
                            <Clock className="h-3 w-3" />
                            {m.estimated_minutes > 0 ? `${m.estimated_minutes} мин` : 'Без времени'}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 shadow-sm dark:bg-gray-700/70">
                            ID {m.id}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 self-end lg:self-center">
                      <button
                        onClick={() => setEditingModule(m)}
                        title="Редактировать"
                        className="rounded-xl border border-blue-100 bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => moveModule(idx, -1)}
                        disabled={idx === 0 || reorderMutation.isPending}
                        className="rounded-xl border border-gray-200 bg-white p-2 text-gray-500 transition hover:bg-gray-50 disabled:opacity-30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => moveModule(idx, 1)}
                        disabled={idx === modules.length - 1 || reorderMutation.isPending}
                        className="rounded-xl border border-gray-200 bg-white p-2 text-gray-500 transition hover:bg-gray-50 disabled:opacity-30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Удалить модуль «${m.title_ru}»?`)) {
                            deleteModMutation.mutate(m.id)
                          }
                        }}
                        disabled={deleteModMutation.isPending}
                        className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* ── Version History ── */}
      {showVersions && (
        <Card>
          <CardHeader title="История версий" />
          {!versionsResp ? (
            <div className="px-6 py-6">
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : versionsResp.versions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-gray-400">
              <History className="h-7 w-7 opacity-30" />
              <p className="text-sm">Нет сохранённых версий</p>
            </div>
          ) : (
            <div className="space-y-3 p-3">
              {versionsResp.versions.map(v => (
                <div key={v.id} className="group rounded-[24px] border border-emerald-100/70 bg-gradient-to-r from-white via-white to-gray-50 p-4 transition hover:border-emerald-200 hover:shadow-[0_22px_45px_-34px_rgba(16,185,129,0.4)] dark:border-gray-700 dark:from-gray-800 dark:via-gray-800 dark:to-gray-800">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center">
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-lime-400 text-sm font-mono font-bold text-white shadow-lg shadow-emerald-500/20">
                        v{v.version}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{v.title_ru}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                          <span>{new Date(v.changed_at).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                          <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                          <span>{v.modules_count} модулей</span>
                          {v.change_summary && (
                            <>
                              <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                              <span className="truncate">{v.change_summary}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {v.version !== versionsResp.current_version && (
                      <button
                        onClick={() => {
                          if (confirm(`Откатить курс к версии v${v.version}?`)) {
                            rollbackMutation.mutate(v.version)
                          }
                        }}
                        disabled={rollbackMutation.isPending}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 transition hover:bg-amber-100 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Откатить
                      </button>
                    )}
                    {v.version === versionsResp.current_version && (
                      <span className="inline-flex items-center justify-center rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                        Текущая версия
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ── Participants ── */}
      <Card>
        <CardHeader
          title="Участники курса"
          extra={
            <button
              onClick={() => setShowParticipants(o => !o)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
            >
              <Users className="h-3.5 w-3.5" />
              {showParticipants ? 'Скрыть' : 'Показать'}
            </button>
          }
        />
        {showParticipants && (
          <div className="p-6">
            {!participants ? (
              <div className="space-y-3">
                {[0, 1, 2].map(i => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
              </div>
            ) : participants.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-gray-400">
                <Users className="h-7 w-7 opacity-30" />
                <p className="text-sm">Нет участников с прогрессом</p>
              </div>
            ) : (
              <div className="space-y-3">
                {participants.map(p => (
                  <div key={p.user_id} className="flex items-center gap-4 rounded-2xl border border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30 p-4 hover:border-emerald-200 dark:hover:border-emerald-800/40 transition-colors">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {p.user_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">{p.user_name}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className={cn(
                            'inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium',
                            p.status === 'completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                            p.status === 'in_progress' ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400' :
                            'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                          )}>
                            {p.status === 'completed' ? 'Завершён' : p.status === 'in_progress' ? 'В процессе' : 'Не начат'}
                          </span>
                          <span className="text-xs text-gray-400">{p.progress_percent}%</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          if (confirm(`Сбросить прогресс пользователя "${p.user_name}"?`)) {
                            resetProgressMutation.mutate(p.user_id)
                          }
                        }}
                        disabled={resetProgressMutation.isPending}
                        className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-500 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-900/30"
                        title="Сбросить прогресс"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Завершить курс за пользователя "${p.user_name}"?`)) {
                            forceCompleteCourseMutation.mutate(p.user_id)
                          }
                        }}
                        disabled={forceCompleteCourseMutation.isPending}
                        className="rounded-xl border border-emerald-100 bg-emerald-50 p-2 text-emerald-600 transition hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                        title="Завершить курс"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => { setModuleSelectUser(p); setModuleSelectOpen(true) }}
                        className="rounded-xl border border-amber-100 bg-amber-50 p-2 text-amber-600 transition hover:bg-amber-100 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-400 dark:hover:bg-amber-900/30"
                        title="Завершить модуль"
                      >
                        <Layers className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* ── Module Select Dialog ── */}
      <Dialog open={moduleSelectOpen} onOpenChange={setModuleSelectOpen}>
        <DialogContent className="max-w-md p-0 gap-0 overflow-hidden rounded-2xl">
          <div className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500 to-orange-600 opacity-5" />
            <div className="relative px-6 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800">
              <DialogTitle className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
                  <Layers className="h-5 w-5 text-white" />
                </div>
                <div>
                  <span className="text-base font-bold">Завершить модуль</span>
                  <p className="text-xs text-gray-400 font-normal mt-0.5">
                    {moduleSelectUser?.user_name ?? ''}
                  </p>
                </div>
              </DialogTitle>
            </div>
          </div>

          <div className="p-6">
            {course?.modules && course.modules.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Выберите модуль для завершения:</p>
                {course.modules.map(m => {
                  const modType = MODULE_TYPE_INFO[m.module_type] ?? MODULE_TYPE_INFO.text
                  const Icon = modType.icon
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        if (moduleSelectUser) {
                          forceCompleteModuleMutation.mutate({ moduleId: m.id, userId: moduleSelectUser.user_id })
                        }
                      }}
                      disabled={forceCompleteModuleMutation.isPending}
                      className="w-full flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 text-left hover:border-emerald-300 hover:bg-emerald-50 dark:hover:border-emerald-700 dark:hover:bg-emerald-900/20 transition-all"
                    >
                      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', modType.bg)}>
                        <Icon className={cn('h-4 w-4', modType.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{m.title_ru}</p>
                        <p className="text-xs text-gray-400">{modType.label}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">Нет модулей в курсе</p>
            )}
          </div>

          <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex justify-end">
            <button
              onClick={() => { setModuleSelectOpen(false); setModuleSelectUser(null) }}
              className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            >
              Отмена
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Sheets ── */}
      {editOpen && (
        <EditCourseDialog
          courseId={courseId}
          initial={{
            title_ru:              course.title_ru,
            title_tj:              course.title_tj,
            short_description_ru:  course.short_description_ru ?? '',
            description_ru:        course.description_ru ?? '',
            cover_url:             course.cover_url,
            estimated_minutes:     course.estimated_minutes,
            category_id:           course.category_id,
            completion_threshold:  course.completion_threshold,
            completion_points:     course.completion_points,
            certificate_enabled:   course.certificate_enabled,
            is_public:             course.is_public,
          }}
          open={editOpen}
          onClose={() => setEditOpen(false)}
        />
      )}

      {addModOpen && (
        <AddModuleDialog
          courseId={courseId}
          open={addModOpen}
          onClose={() => setAddModOpen(false)}
        />
      )}

      {editingModule && (
        <EditModuleDialog
          courseId={courseId}
          module={editingModule}
          open={!!editingModule}
          onClose={() => setEditingModule(null)}
        />
      )}
    </div>
  )
}
