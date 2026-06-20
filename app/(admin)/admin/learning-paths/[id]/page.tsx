'use client'

import { use, useState } from 'react'
import { useLearningPath, useUpdateLearningPath, usePublishLearningPath, useUpdatePathItems } from '@/lib/hooks/useLearningPaths'
import { useEnrollments, useAssignEnrollment, useBulkEnroll, useCancelEnrollment } from '@/lib/hooks/useEnrollments'
import { useCourses } from '@/lib/hooks/useCourses'
import { LearningPathItemCreate } from '@/lib/types/learning-path'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Route, CheckCircle2, Plus, Trash2,
  ChevronUp, ChevronDown, Pencil, BookOpen, Clock,
  Shield, X, Settings, GripVertical, Users,
  UserPlus, AlertTriangle, XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

// ── Constants ────────────────────────────────────────────────────────────────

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

const ENROLLMENT_STATUS_LABELS: Record<string, string> = {
  assigned: 'Назначено', in_progress: 'В процессе', completed: 'Завершено', overdue: 'Просрочено', cancelled: 'Отменено',
}
const ENROLLMENT_STATUS_COLORS: Record<string, string> = {
  assigned: 'bg-blue-100 text-blue-700', in_progress: 'bg-amber-100 text-amber-700',
  completed: 'bg-green-100 text-green-700', overdue: 'bg-red-100 text-red-700', cancelled: 'bg-gray-100 text-gray-500',
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 shadow-sm overflow-hidden ${className}`}>
      {children}
    </div>
  )
}

function CardHeader({ title, extra }: { title: string; extra?: React.ReactNode }) {
  return (
    <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
      <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full flex-shrink-0" />
      <h2 className="font-semibold text-gray-800 dark:text-white flex-1">{title}</h2>
      {extra}
    </div>
  )
}

// ── Edit Dialog ──────────────────────────────────────────────────────────────

function EditPathDialog({
  pathId,
  initial,
  open,
  onClose,
}: {
  pathId: number
  initial: { title_ru: string; title_tj: string; description_ru: string | null; description_tj: string | null; is_sequential: boolean; is_mandatory: boolean; estimated_days: number; certificate_enabled: boolean }
  open: boolean
  onClose: () => void
}) {
  const [form, setForm] = useState(initial)
  const updateMutation = useUpdateLearningPath()

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    updateMutation.mutate({ id: pathId, data: form }, {
      onSuccess: () => { toast.success('Траектория обновлена'); onClose() },
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
    })
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-xl w-full p-0 gap-0 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-md">
              <Pencil className="h-4 w-4 text-white" />
            </div>
            <DialogTitle className="text-base font-semibold text-gray-900 dark:text-white">
              Редактировать траекторию
            </DialogTitle>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 overflow-y-auto max-h-[70vh]">
          {/* Titles */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Название</p>
            <div className="space-y-2">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-400 select-none">RU</span>
                <Input className="pl-9 rounded-xl border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30" value={form.title_ru} onChange={e => set('title_ru', e.target.value)} />
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-400 select-none">TJ</span>
                <Input className="pl-9 rounded-xl border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30" value={form.title_tj} onChange={e => set('title_tj', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Descriptions */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Описание</p>
            <textarea className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 px-3 py-2.5 min-h-[72px] resize-none focus:outline-none focus:ring-2 focus:ring-emerald-400/30 placeholder:text-gray-400" placeholder="Описание (RU)" value={form.description_ru ?? ''} onChange={e => set('description_ru', e.target.value)} />
            <textarea className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 px-3 py-2.5 min-h-[72px] resize-none focus:outline-none focus:ring-2 focus:ring-emerald-400/30 placeholder:text-gray-400" placeholder="Тавсифот (TJ)" value={form.description_tj ?? ''} onChange={e => set('description_tj', e.target.value)} />
          </div>

          {/* Estimated days */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Срок (дней)</p>
            <div className="relative max-w-48">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <Input type="number" min={1} className="pl-9 rounded-xl border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30" value={form.estimated_days} onChange={e => set('estimated_days', Number(e.target.value))} />
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Настройки</p>
            <div className="flex flex-col gap-2.5">
              {([
                { key: 'is_sequential' as const, label: 'Последовательное прохождение' },
                { key: 'is_mandatory' as const, label: 'Обязательная траектория' },
                { key: 'certificate_enabled' as const, label: 'Сертификат по завершению' },
              ] as const).map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2.5 cursor-pointer">
                  <div
                    onClick={() => set(key, !form[key])}
                    className={`w-9 h-5 rounded-full transition-colors flex-shrink-0 cursor-pointer ${form[key] ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-gray-600'}`}
                  >
                    <div className={`w-4 h-4 rounded-full bg-white shadow-sm mt-0.5 transition-transform ${form[key] ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-700 flex items-center gap-3 bg-gray-50/50 dark:bg-gray-800/50">
          <Button className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl h-10 font-medium shadow-sm shadow-emerald-500/20" onClick={handleSave} disabled={!form.title_ru.trim() || updateMutation.isPending}>
            {updateMutation.isPending ? (
              <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Сохранение...</span>
            ) : 'Сохранить'}
          </Button>
          <Button variant="outline" className="rounded-xl h-10 px-5" onClick={onClose}>Отмена</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Add Course Dialog ────────────────────────────────────────────────────────

function AddCourseDialog({
  open,
  onClose,
  existingCourseIds,
  onAdd,
}: {
  open: boolean
  onClose: () => void
  existingCourseIds: number[]
  onAdd: (courseId: number) => void
}) {
  const [search, setSearch] = useState('')
  const { data } = useCourses({ page_size: 50, search: search || undefined })

  const available = (data?.items ?? []).filter(c => !existingCourseIds.includes(c.id))

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md w-full p-0 gap-0 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <DialogTitle className="text-base font-semibold text-gray-900 dark:text-white">Добавить курс</DialogTitle>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">
          <Input placeholder="Поиск курсов..." className="rounded-xl border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30 mb-3" value={search} onChange={e => setSearch(e.target.value)} />
          <div className="max-h-60 overflow-y-auto space-y-1">
            {available.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">Нет доступных курсов</p>
            ) : available.map(c => (
              <button key={c.id} onClick={() => { onAdd(c.id); onClose() }} className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors flex items-center gap-3">
                <BookOpen className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{c.title_ru}</p>
                  <p className="text-xs text-gray-400">{c.estimated_minutes ?? 0} мин</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Assign User Dialog ───────────────────────────────────────────────────────

function AssignDialog({
  open,
  onClose,
  pathId,
}: {
  open: boolean
  onClose: () => void
  pathId: number
}) {
  const [userId, setUserId] = useState('')
  const [deadlineDays, setDeadlineDays] = useState('')
  const assignMut = useAssignEnrollment()
  const bulkMut = useBulkEnroll()
  const [mode, setMode] = useState<'single' | 'bulk'>('single')
  const [roleId, setRoleId] = useState('')
  const [storeId, setStoreId] = useState('')

  const handleAssignSingle = async () => {
    if (!userId) return toast.error('Укажите ID пользователя')
    const deadlineAt = deadlineDays ? new Date(Date.now() + Number(deadlineDays) * 86400000).toISOString() : undefined
    try {
      await assignMut.mutateAsync({ user_id: Number(userId), learning_path_id: pathId, deadline_at: deadlineAt })
      toast.success('Пользователь назначен')
      setUserId('')
      onClose()
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleBulkAssign = async () => {
    try {
      const result = await bulkMut.mutateAsync({
        learning_path_id: pathId,
        role_id: roleId ? Number(roleId) : undefined,
        store_id: storeId ? Number(storeId) : undefined,
        deadline_days: deadlineDays ? Number(deadlineDays) : undefined,
        send_notification: true,
      })
      toast.success(result.message)
      onClose()
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-emerald-500" /> Назначить на траекторию
        </DialogTitle>
        <div className="space-y-4">
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <button onClick={() => setMode('single')} className={`flex-1 text-sm py-1.5 rounded-md transition-colors ${mode === 'single' ? 'bg-white dark:bg-gray-700 font-medium shadow-sm' : 'text-gray-500'}`}>Один пользователь</button>
            <button onClick={() => setMode('bulk')} className={`flex-1 text-sm py-1.5 rounded-md transition-colors ${mode === 'bulk' ? 'bg-white dark:bg-gray-700 font-medium shadow-sm' : 'text-gray-500'}`}>Массовое</button>
          </div>

          {mode === 'single' ? (
            <div>
              <label className="text-sm font-medium">ID пользователя *</label>
              <Input type="number" value={userId} onChange={e => setUserId(e.target.value)} placeholder="Например: 9" />
            </div>
          ) : (
            <>
              <div>
                <label className="text-sm font-medium">ID роли (необязательно)</label>
                <Input type="number" value={roleId} onChange={e => setRoleId(e.target.value)} placeholder="Назначить всем с ролью" />
              </div>
              <div>
                <label className="text-sm font-medium">ID магазина (необязательно)</label>
                <Input type="number" value={storeId} onChange={e => setStoreId(e.target.value)} placeholder="Назначить всем из магазина" />
              </div>
            </>
          )}

          <div>
            <label className="text-sm font-medium">Срок (дней)</label>
            <Input type="number" value={deadlineDays} onChange={e => setDeadlineDays(e.target.value)} placeholder="Без ограничений" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Отмена</Button>
          <Button
            className="bg-emerald-500 hover:bg-emerald-600"
            onClick={mode === 'single' ? handleAssignSingle : handleBulkAssign}
            disabled={assignMut.isPending || bulkMut.isPending}
          >
            {(assignMut.isPending || bulkMut.isPending) ? 'Назначение...' : 'Назначить'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function AdminLearningPathDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const pathId = Number(id)
  const router = useRouter()
  const { lang } = useLang()

  const { data: path, isLoading } = useLearningPath(pathId)

  const [activeTab, setActiveTab] = useState<'courses' | 'enrollments' | 'settings'>('courses')
  const [editOpen, setEditOpen]   = useState(false)
  const [addOpen, setAddOpen]     = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [enrollStatusFilter, setEnrollStatusFilter] = useState<string>('all')
  const [enrollPage, setEnrollPage] = useState(1)

  const publishMutation    = usePublishLearningPath()
  const updateItemsMutation = useUpdatePathItems()
  const cancelEnrollMut = useCancelEnrollment()

  const { data: enrollmentsData, isLoading: enrollmentsLoading } = useEnrollments({
    learning_path_id: pathId,
    status_filter: enrollStatusFilter !== 'all' ? enrollStatusFilter : undefined,
    page: enrollPage,
    page_size: 20,
  })

  const handlePublish = () => {
    publishMutation.mutate(pathId, {
      onSuccess: () => toast.success('Траектория опубликована'),
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
    })
  }

  const handleAddCourse = (courseId: number) => {
    const currentItems: LearningPathItemCreate[] = (path?.items ?? []).map(it => ({
      course_id: it.course_id,
      is_required: it.is_required,
      unlock_after_days: it.unlock_after_days,
    }))
    const newItems = [...currentItems, { course_id: courseId, is_required: true, unlock_after_days: 0 }]
    updateItemsMutation.mutate({ id: pathId, items: newItems }, {
      onSuccess: () => toast.success('Курс добавлен'),
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
    })
  }

  const handleRemoveCourse = (courseId: number) => {
    const newItems: LearningPathItemCreate[] = (path?.items ?? [])
      .filter(it => it.course_id !== courseId)
      .map(it => ({ course_id: it.course_id, is_required: it.is_required, unlock_after_days: it.unlock_after_days }))
    updateItemsMutation.mutate({ id: pathId, items: newItems }, {
      onSuccess: () => toast.success('Курс удалён'),
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
    })
  }

  const handleToggleRequired = (courseId: number) => {
    const newItems: LearningPathItemCreate[] = (path?.items ?? []).map(it => ({
      course_id: it.course_id,
      is_required: it.course_id === courseId ? !it.is_required : it.is_required,
      unlock_after_days: it.unlock_after_days,
    }))
    updateItemsMutation.mutate({ id: pathId, items: newItems }, {
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
    })
  }

  const handleReorder = (index: number, direction: 'up' | 'down') => {
    const items = [...(path?.items ?? [])]
    const swapIdx = direction === 'up' ? index - 1 : index + 1
    if (swapIdx < 0 || swapIdx >= items.length) return
    ;[items[index], items[swapIdx]] = [items[swapIdx], items[index]]
    const newItems: LearningPathItemCreate[] = items.map(it => ({
      course_id: it.course_id,
      is_required: it.is_required,
      unlock_after_days: it.unlock_after_days,
    }))
    updateItemsMutation.mutate({ id: pathId, items: newItems }, {
      onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка'),
    })
  }

  const handleCancelEnrollment = async (enrollmentId: number) => {
    try {
      await cancelEnrollMut.mutateAsync(enrollmentId)
      toast.success('Назначение отменено')
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  // ── Loading state ──
  if (isLoading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (!path) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Route className="h-12 w-12 text-gray-300" />
        <p className="text-gray-400">Траектория не найдена</p>
        <Button variant="outline" className="rounded-xl" onClick={() => router.push('/admin/learning-paths')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Назад к списку
        </Button>
      </div>
    )
  }

  const enrollments = enrollmentsData?.items ?? []
  const enrollTotal = enrollmentsData?.total ?? 0

  const tabs = [
    { id: 'courses' as const, label: `Курсы (${path.items.length})`, icon: BookOpen },
    { id: 'enrollments' as const, label: `Назначения (${enrollTotal})`, icon: Users },
    { id: 'settings' as const, label: 'Настройки', icon: Settings },
  ]

  return (
    <div className="space-y-6 max-w-5xl">

      {/* ── Back + Header ── */}
      <button onClick={() => router.push('/admin/learning-paths')} className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-emerald-600 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Все траектории
      </button>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-500/20 flex-shrink-0">
            <Route className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t({ ru: path.title_ru, tj: path.title_tj }, lang)}</h1>
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[path.status] ?? ''}`}>
                {STATUS_LABELS[path.status] ?? path.status}
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-0.5">{path.courses_count} курсов &middot; {path.estimated_days} дней</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {path.status === 'draft' && (
            <Button onClick={handlePublish} disabled={publishMutation.isPending} className="gap-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-md shadow-emerald-500/20 h-10">
              <CheckCircle2 className="h-4 w-4" /> Опубликовать
            </Button>
          )}
          <Button variant="outline" className="rounded-xl h-10 gap-2" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" /> Редактировать
          </Button>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-white dark:bg-gray-700 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
            <tab.icon className="h-4 w-4" /> {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Courses ── */}
      {activeTab === 'courses' && (
        <Card>
          <CardHeader title={`Курсы в траектории (${path.items.length})`} extra={
            <Button size="sm" className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-sm shadow-emerald-500/20" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Добавить курс
            </Button>
          } />
          <div className="divide-y divide-gray-50 dark:divide-gray-800">
            {path.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <BookOpen className="h-10 w-10 text-gray-300" />
                <p className="text-sm text-gray-400">Курсы ещё не добавлены</p>
              </div>
            ) : path.items.map((item, idx) => (
              <div key={item.id} className="flex items-center gap-3 px-6 py-3 hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors">
                <div className="flex flex-col gap-0.5">
                  <button onClick={() => handleReorder(idx, 'up')} disabled={idx === 0 || updateItemsMutation.isPending} className="p-0.5 text-gray-400 hover:text-emerald-600 disabled:opacity-30">
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <GripVertical className="h-3.5 w-3.5 text-gray-300" />
                  <button onClick={() => handleReorder(idx, 'down')} disabled={idx === path.items.length - 1 || updateItemsMutation.isPending} className="p-0.5 text-gray-400 hover:text-emerald-600 disabled:opacity-30">
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="text-xs font-bold text-gray-400 w-6 text-center">{idx + 1}</span>
                <BookOpen className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.course_title_ru ?? `Курс #${item.course_id}`}</p>
                  <p className="text-xs text-gray-400">{item.course_estimated_minutes} мин</p>
                </div>
                <button
                  onClick={() => handleToggleRequired(item.course_id)}
                  disabled={updateItemsMutation.isPending}
                  className={`text-xs px-2 py-0.5 rounded-full font-medium cursor-pointer transition-colors ${item.is_required ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400' : 'bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400'}`}
                >
                  {item.is_required ? 'Обязательный' : 'Необязательный'}
                </button>
                <button onClick={() => handleRemoveCourse(item.course_id)} disabled={updateItemsMutation.isPending} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Tab: Enrollments ── */}
      {activeTab === 'enrollments' && (
        <Card>
          <CardHeader title={`Назначения (${enrollTotal})`} extra={
            <Button size="sm" className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-sm shadow-emerald-500/20" onClick={() => setAssignOpen(true)}>
              <UserPlus className="h-3.5 w-3.5" /> Назначить
            </Button>
          } />

          <div className="px-6 py-3 border-b border-gray-100 dark:border-gray-700">
            <Select value={enrollStatusFilter} onValueChange={v => { setEnrollStatusFilter(v); setEnrollPage(1) }}>
              <SelectTrigger className="w-[200px] h-8 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все статусы</SelectItem>
                <SelectItem value="assigned">Назначено</SelectItem>
                <SelectItem value="in_progress">В процессе</SelectItem>
                <SelectItem value="completed">Завершено</SelectItem>
                <SelectItem value="overdue">Просрочено</SelectItem>
                <SelectItem value="cancelled">Отменено</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="divide-y divide-gray-50 dark:divide-gray-800">
            {enrollmentsLoading ? (
              <div className="p-6 space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
            ) : enrollments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <Users className="h-10 w-10 text-gray-300" />
                <p className="text-sm text-gray-400">Нет назначений</p>
              </div>
            ) : (
              <>
                {enrollments.map(enrollment => (
                  <div key={enrollment.id} className="flex items-center gap-4 px-6 py-3 hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      enrollment.status === 'completed' ? 'bg-green-100 dark:bg-green-900/30' :
                      enrollment.is_overdue ? 'bg-red-100 dark:bg-red-900/30' :
                      'bg-blue-100 dark:bg-blue-900/30'
                    }`}>
                      {enrollment.status === 'completed' ? <CheckCircle2 className="h-4 w-4 text-green-600" /> :
                       enrollment.is_overdue ? <AlertTriangle className="h-4 w-4 text-red-500" /> :
                       <Users className="h-4 w-4 text-blue-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{enrollment.user_name ?? `ID: ${enrollment.user_id}`}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <Badge className={`text-[10px] ${ENROLLMENT_STATUS_COLORS[enrollment.status] ?? ''}`}>
                          {ENROLLMENT_STATUS_LABELS[enrollment.status] ?? enrollment.status}
                        </Badge>
                        <div className="flex items-center gap-1.5 flex-1 max-w-32">
                          <Progress value={enrollment.progress_percent} className="h-1.5 flex-1" />
                          <span className="text-[10px] text-gray-400">{enrollment.progress_percent}%</span>
                        </div>
                        <span className="text-[10px] text-gray-400">{enrollment.completed_courses}/{enrollment.total_courses} курсов</span>
                        {enrollment.days_remaining !== null && enrollment.days_remaining > 0 && enrollment.status !== 'completed' && (
                          <span className="text-[10px] text-gray-400"><Clock className="h-3 w-3 inline mr-0.5" />{enrollment.days_remaining} дн.</span>
                        )}
                      </div>
                    </div>
                    {enrollment.status !== 'cancelled' && enrollment.status !== 'completed' && (
                      <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleCancelEnrollment(enrollment.id)} disabled={cancelEnrollMut.isPending}>
                        <XCircle className="h-3.5 w-3.5 mr-1" /> Отменить
                      </Button>
                    )}
                  </div>
                ))}

                {/* Pagination */}
                {(enrollmentsData?.pages ?? 0) > 1 && (
                  <div className="px-6 py-3 flex items-center justify-between">
                    <span className="text-xs text-gray-400">Стр. {enrollPage} из {enrollmentsData?.pages}</span>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" disabled={enrollPage <= 1} onClick={() => setEnrollPage(p => p - 1)}>Назад</Button>
                      <Button size="sm" variant="outline" disabled={enrollPage >= (enrollmentsData?.pages ?? 1)} onClick={() => setEnrollPage(p => p + 1)}>Вперёд</Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
      )}

      {/* ── Tab: Settings ── */}
      {activeTab === 'settings' && (
        <Card>
          <CardHeader title="Параметры траектории" />
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Название (RU)</p><p className="text-sm text-gray-900 dark:text-white">{path.title_ru}</p></div>
              <div><p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Название (TJ)</p><p className="text-sm text-gray-900 dark:text-white">{path.title_tj || '—'}</p></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Описание (RU)</p><p className="text-sm text-gray-600 dark:text-gray-300">{path.description_ru || '—'}</p></div>
              <div><p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Описание (TJ)</p><p className="text-sm text-gray-600 dark:text-gray-300">{path.description_tj || '—'}</p></div>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gray-400" />
                <div><p className="text-xs text-gray-400">Срок</p><p className="text-sm font-medium text-gray-900 dark:text-white">{path.estimated_days} дней</p></div>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-gray-400" />
                <div><p className="text-xs text-gray-400">Обязательная</p><p className="text-sm font-medium text-gray-900 dark:text-white">{path.is_mandatory ? 'Да' : 'Нет'}</p></div>
              </div>
              <div className="flex items-center gap-2">
                <Route className="h-4 w-4 text-gray-400" />
                <div><p className="text-xs text-gray-400">Последовательная</p><p className="text-sm font-medium text-gray-900 dark:text-white">{path.is_sequential ? 'Да' : 'Нет'}</p></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-gray-400" />
                <div><p className="text-xs text-gray-400">Сертификат</p><p className="text-sm font-medium text-gray-900 dark:text-white">{path.certificate_enabled ? 'Включён' : 'Выключен'}</p></div>
              </div>
              {path.target_role_name && (
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-gray-400" />
                  <div><p className="text-xs text-gray-400">Целевая роль</p><p className="text-sm font-medium text-gray-900 dark:text-white">{path.target_role_name}</p></div>
                </div>
              )}
            </div>
            <div className="pt-3">
              <Button variant="outline" className="rounded-xl gap-2" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" /> Редактировать параметры
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ── Dialogs ── */}
      {editOpen && (
        <EditPathDialog
          pathId={pathId}
          initial={{
            title_ru: path.title_ru,
            title_tj: path.title_tj,
            description_ru: path.description_ru,
            description_tj: path.description_tj,
            is_sequential: path.is_sequential,
            is_mandatory: path.is_mandatory,
            estimated_days: path.estimated_days,
            certificate_enabled: path.certificate_enabled,
          }}
          open={editOpen}
          onClose={() => setEditOpen(false)}
        />
      )}

      <AddCourseDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        existingCourseIds={path.items.map(it => it.course_id)}
        onAdd={handleAddCourse}
      />

      <AssignDialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        pathId={pathId}
      />
    </div>
  )
}
