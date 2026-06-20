'use client'

import { useState, useEffect, useRef } from 'react'
import { useDrafts, useCreateDraft, useDeleteDraft } from '@/lib/hooks/useCourseBuilder'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Hammer, Plus, Trash2, ArrowRight, FileText, Clock,
  CheckCircle, Circle, Layers, Sparkles, ChevronRight,
  BookOpen, Target, Users, Eye, Loader2, Rocket,
} from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/lib/stores/auth'
import Link from 'next/link'

/* ── Animated counter ── */
function useCountUp(target: number, duration = 1200) {
  const [val, setVal] = useState(0)
  const ref = useRef(0)
  useEffect(() => {
    const start = ref.current
    const diff = target - start
    if (diff === 0) return
    const startTime = performance.now()
    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(start + diff * eased)
      setVal(current)
      ref.current = current
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration])
  return val
}

/* ── Stagger fade-in ── */
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div className={cn(
      'transition-all duration-500',
      show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
      className,
    )}>
      {children}
    </div>
  )
}

const STEP_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  basic_info:  { label: 'Информация', icon: FileText,    color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
  structure:   { label: 'Структура',   icon: Layers,     color: 'text-violet-600 bg-violet-50 dark:bg-violet-900/20' },
  content:     { label: 'Контент',     icon: BookOpen,    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' },
  completion:  { label: 'Завершение',  icon: CheckCircle, color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20' },
  targeting:   { label: 'Таргетинг',   icon: Target,      color: 'text-rose-600 bg-rose-50 dark:bg-rose-900/20' },
  assignment:  { label: 'Назначение',  icon: Users,       color: 'text-sky-600 bg-sky-50 dark:bg-sky-900/20' },
  preview:     { label: 'Обзор',       icon: Eye,         color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
}

const STEP_ORDER = ['basic_info', 'structure', 'content', 'completion', 'targeting', 'assignment', 'preview']

/* ── Progress ring ── */
function ProgressRing({ progress, size = 44, strokeWidth = 3 }: { progress: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (progress / 100) * circumference

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={strokeWidth} className="text-gray-100 dark:text-gray-700" />
      <circle
        cx={size / 2} cy={size / 2} r={radius} fill="none"
        stroke="url(#grad)" strokeWidth={strokeWidth}
        strokeDasharray={circumference} strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-1000 ease-out"
      />
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/* ── Draft Card ── */
function DraftCard({ draft, onContinue, onDelete }: {
  draft: any
  onContinue: () => void
  onDelete: () => void
}) {
  const stepCfg = STEP_CONFIG[draft.current_step] ?? STEP_CONFIG.basic_info
  const StepIcon = stepCfg.icon
  const stepIdx = STEP_ORDER.indexOf(draft.current_step)
  const progress = Math.round(((stepIdx + 1) / STEP_ORDER.length) * 100)

  return (
    <Card className="group rounded-2xl border-0 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden cursor-pointer" onClick={onContinue}>
      <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500" />
      <CardContent className="p-5">
        <div className="flex items-center gap-4">
          {/* Progress ring */}
          <div className="relative flex-shrink-0">
            <ProgressRing progress={progress} />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-bold text-emerald-600">{progress}%</span>
            </div>
          </div>

          {/* Draft info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-sm group-hover:text-emerald-600 transition-colors">
                Черновик #{draft.draft_id}
              </h3>
              {draft.course_id && (
                <span className="text-xs text-gray-400">курс #{draft.course_id}</span>
              )}
              <ChevronRight className="h-4 w-4 text-gray-300 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-all group-hover:translate-x-0.5" />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className={cn('text-[11px] px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1', stepCfg.color)}>
                <StepIcon className="h-3 w-3" />
                {stepCfg.label}
              </span>
              <span className="text-xs text-gray-400">Шаг {stepIdx + 1} из {STEP_ORDER.length}</span>
            </div>

            {/* Step progress dots */}
            <div className="flex items-center gap-1 mt-2.5">
              {STEP_ORDER.map((s, i) => (
                <div
                  key={s}
                  className={cn(
                    'h-1 rounded-full transition-all duration-300',
                    i <= stepIdx
                      ? 'bg-emerald-500 flex-[2]'
                      : 'bg-gray-200 dark:bg-gray-700 flex-1',
                  )}
                />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => { e.stopPropagation(); onDelete() }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white rounded-xl h-8 px-4 text-xs shadow-lg shadow-emerald-500/20 opacity-0 group-hover:opacity-100 transition-all"
              onClick={(e) => { e.stopPropagation(); onContinue() }}
            >
              Продолжить <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function AdminCourseBuilderPage() {
  const { user } = useAuthStore()
  const canAccess = user?.system_role === 'sys_admin' || user?.system_role === 'ld_admin'

  if (!user) return null

  if (!canAccess) {
    return (
      <div className="max-w-2xl mx-auto animate-in fade-in duration-500">
        <div className="rounded-3xl border border-dashed border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-10 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center mx-auto mb-4">
            <Hammer className="h-8 w-8 text-amber-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Нет доступа к конструктору курсов</h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Эта страница доступна только для `sys_admin` и `ld_admin`. Для `hr_admin` backend возвращает `403`.
          </p>
          <div className="mt-6">
            <Link href="/admin/dashboard">
              <Button className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white">
                Вернуться в админ-панель
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <AdminCourseBuilderContent />
}

function AdminCourseBuilderContent() {
  const router = useRouter()
  const { data: drafts, isLoading } = useDrafts()
  const createMut = useCreateDraft()
  const deleteMut = useDeleteDraft()
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number } | null>(null)

  const draftList = Array.isArray(drafts) ? drafts : []
  const total = draftList.length
  const cTotal = useCountUp(total)

  const handleCreate = async () => {
    try {
      const draft = await createMut.mutateAsync(undefined)
      toast.success('Черновик создан')
      router.push(`/admin/course-builder/${draft.draft_id}`)
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка создания')
    }
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    try {
      await deleteMut.mutateAsync(deleteConfirm.id)
      toast.success('Черновик удалён')
      setDeleteConfirm(null)
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка удаления')
    }
  }

  return (
    <div className="space-y-6">
      {/* ── Hero Banner ── */}
      <FadeIn>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-green-600 to-teal-700 p-8 text-white">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/10 rounded-full blur-xl animate-pulse [animation-delay:1s]" />
          <div className="absolute top-1/2 right-1/4 w-20 h-20 bg-white/5 rounded-full blur-lg animate-pulse [animation-delay:0.5s]" />

          <div className="relative flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Hammer className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Конструктор курсов</h1>
                  <p className="text-white/70 text-sm">Пошаговый мастер создания курсов</p>
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-6">
              <div className="text-center">
                <p className="text-3xl font-bold">{cTotal}</p>
                <p className="text-white/60 text-xs">Черновиков</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold">7</p>
                <p className="text-white/60 text-xs">Шагов</p>
              </div>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* ── Toolbar ── */}
      <FadeIn delay={200}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg text-gray-800 dark:text-white">Черновики</h2>
            <p className="text-sm text-gray-400">{total} {total === 1 ? 'черновик' : total < 5 ? 'черновика' : 'черновиков'} в работе</p>
          </div>
          <Button
            onClick={handleCreate}
            disabled={createMut.isPending}
            className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 rounded-xl h-11 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all"
          >
            {createMut.isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Создание...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="h-4 w-4" /> Новый курс
              </span>
            )}
          </Button>
        </div>
      </FadeIn>

      {/* ── Drafts List ── */}
      {isLoading ? (
        <div className="space-y-4">
          {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : draftList.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-3xl border-0 shadow-sm">
            <CardContent className="py-20 text-center">
              <div className="w-24 h-24 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 flex items-center justify-center">
                <Rocket className="h-12 w-12 text-emerald-300" />
              </div>
              <p className="text-gray-500 font-semibold text-lg">Нет активных черновиков</p>
              <p className="text-gray-400 text-sm mt-1 max-w-sm mx-auto">Создайте новый курс — мастер из 7 шагов проведёт вас через весь процесс</p>
              <Button onClick={handleCreate} disabled={createMut.isPending}
                className="mt-6 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 rounded-xl shadow-lg shadow-emerald-500/20">
                <Plus className="h-4 w-4 mr-1.5" /> Создать первый курс
              </Button>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {draftList.map((draft: any, i: number) => (
            <FadeIn key={draft.draft_id} delay={300 + i * 60}>
              <DraftCard
                draft={draft}
                onContinue={() => router.push(`/admin/course-builder/${draft.draft_id}`)}
                onDelete={() => setDeleteConfirm({ id: draft.draft_id })}
              />
            </FadeIn>
          ))}
        </div>
      )}

      {/* ── Delete Dialog ── */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>
              Удалить черновик?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500">
            Черновик #{deleteConfirm?.id} и все связанные данные будут удалены безвозвратно.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="rounded-xl">Отмена</Button>
            <Button variant="destructive" disabled={deleteMut.isPending} onClick={handleDelete} className="rounded-xl">
              {deleteMut.isPending ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Удаление...
                </span>
              ) : 'Удалить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
