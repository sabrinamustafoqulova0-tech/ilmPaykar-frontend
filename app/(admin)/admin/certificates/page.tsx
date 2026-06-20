'use client'

import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  useBadges, useCertificateStats, useCreateBadge, useAwardBadge,
  useCertificates, useIssueCertificate, useRevokeCertificate, useDeleteCertificate,
  useTemplates, useCreateTemplate, useDeleteTemplate,
} from '@/lib/hooks/useCertificates'
import { certificatesApi } from '@/lib/api/certificates'
import { coursesApi } from '@/lib/api/courses'
import { learningPathsApi } from '@/lib/api/learning-paths'
import { usersApi } from '@/lib/api/users'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Award, Plus, Search, Shield, Clock, Users, FileText, Layout,
  CheckCircle, XCircle, Download, Gift, Ban, Eye, Loader2, Check,
  Star, Sparkles, Hash, Calendar, Zap, Trophy, Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils/format'
import { cn } from '@/lib/utils'
import type { CertificateResponse, BadgeResponse as BadgeResponseType, CertificateTemplateResponse } from '@/lib/types/certificate'
import type { CourseListItem } from '@/lib/types/course'
import type { LearningPathListItem } from '@/lib/types/learning-path'
import type { User } from '@/lib/types/user'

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

const LEVEL_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  bronze:   { label: 'Бронза',  color: 'text-amber-700',  bg: 'bg-amber-50 dark:bg-amber-900/20' },
  silver:   { label: 'Серебро', color: 'text-gray-600',   bg: 'bg-gray-100 dark:bg-gray-800' },
  gold:     { label: 'Золото',  color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
  platinum: { label: 'Платина', color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' },
}

const CERT_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  course:        { label: 'Курс',       color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
  learning_path: { label: 'Траектория', color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20' },
}

const TEMPLATE_TYPE_LABELS: Record<string, string> = {
  default: 'По умолчанию', course: 'Курс', custom: 'Пользовательский',
}

const DEFAULT_ISSUE_FORM = {
  user_id: '', certificate_type: 'course', reference_type: 'course',
  reference_id: '', title_ru: '', title_tj: '', valid_until: '', generate_pdf: true,
}

const DEFAULT_AWARD_FORM = {
  user_id: '', reason: '',
}

type ReferenceSelection = {
  entity_id: number
  reference_id: number
  title: string
  subtitle: string
}

type ReferenceOption = {
  entityId: number
  title: string
  subtitle: string
}

function getUserDisplayName(user: User) {
  return user.full_name_ru ?? user.full_name ?? user.phone
}

function getUserInitials(user: User) {
  const initials = getUserDisplayName(user)
    .split(/\s+/)
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return initials || 'U'
}

function UserPicker({
  value,
  onSelect,
  placeholder = 'Выберите пользователя',
}: {
  value: User | null
  onSelect: (user: User) => void
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search.trim())

  const { data, isLoading } = useQuery({
    queryKey: ['certificate-user-picker', deferredSearch],
    queryFn: () => usersApi.list({
      search: deferredSearch || undefined,
      status: 'active',
      sort_by: 'full_name',
      sort_order: 'asc',
      page_size: 12,
    }),
    enabled: open,
    staleTime: 60_000,
  })

  const users = data?.items ?? []

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) setSearch('')
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            'mt-1 h-auto min-h-11 w-full justify-between rounded-xl px-3 py-2 text-left font-normal',
            !value && 'text-gray-400',
          )}
        >
          {value ? (
            <div className="flex min-w-0 items-center gap-3">
              <Avatar size="sm">
                <AvatarImage src={value.avatar_url ?? undefined} alt={getUserDisplayName(value)} />
                <AvatarFallback className="bg-amber-100 text-amber-700">
                  {getUserInitials(value)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                  {getUserDisplayName(value)}
                </p>
                <p className="truncate text-xs text-gray-400">
                  ID {value.id} • {value.phone}
                </p>
              </div>
            </div>
          ) : (
            <span>{placeholder}</span>
          )}
          <Search className="h-4 w-4 shrink-0 text-gray-400" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] rounded-2xl p-0" align="start">
        <div className="border-b border-gray-100 p-3 dark:border-gray-800">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Поиск по имени или телефону"
              className="rounded-xl pl-9"
            />
          </div>
        </div>
        <div className="max-h-72 space-y-1 overflow-y-auto p-2">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="rounded-xl px-2 py-2.5">
                <Skeleton className="h-10 rounded-xl" />
              </div>
            ))
          ) : users.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-gray-400">
              Пользователи не найдены
            </div>
          ) : (
            users.map(user => {
              const isSelected = value?.id === user.id

              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => {
                    onSelect(user)
                    setOpen(false)
                    setSearch('')
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                    isSelected
                      ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-900/20 dark:text-amber-100 dark:ring-amber-800'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800/70',
                  )}
                >
                  <Avatar size="sm">
                    <AvatarImage src={user.avatar_url ?? undefined} alt={getUserDisplayName(user)} />
                    <AvatarFallback className="bg-amber-100 text-amber-700">
                      {getUserInitials(user)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{getUserDisplayName(user)}</p>
                    <p className="truncate text-xs text-gray-400">
                      {user.phone}
                      {user.store_name ? ` • ${user.store_name}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                      ID {user.id}
                    </span>
                    {isSelected && <Check className="h-4 w-4 text-amber-600" />}
                  </div>
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function ReferencePicker({
  user,
  referenceType,
  value,
  onSelect,
}: {
  user: User | null
  referenceType: string
  value: ReferenceSelection | null
  onSelect: (selection: ReferenceSelection) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search.trim())

  const isCourseReference = referenceType === 'course'
  const isPathReference = referenceType === 'learning_path'
  const disabled = !user || (!isCourseReference && !isPathReference)

  const { data: options = [], isLoading } = useQuery<ReferenceOption[]>({
    queryKey: ['certificate-reference-picker', referenceType, deferredSearch],
    queryFn: async () => {
      if (isCourseReference) {
        const response = await coursesApi.list({
          search: deferredSearch || undefined,
          page_size: 12,
        })

        return response.items.map((course: CourseListItem) => ({
          entityId: course.id,
          title: course.title_ru,
          subtitle: `Курс #${course.id}`,
        }))
      }

      if (isPathReference) {
        const response = await learningPathsApi.list({
          search: deferredSearch || undefined,
          page_size: 12,
        })

        return response.items.map((path: LearningPathListItem) => ({
          entityId: path.id,
          title: path.title_ru,
          subtitle: `Траектория #${path.id}`,
        }))
      }

      return []
    },
    enabled: open && (isCourseReference || isPathReference),
    staleTime: 60_000,
  })

  const handleSelect = (option: ReferenceOption) => {
    onSelect({
      entity_id: option.entityId,
      reference_id: option.entityId,
      title: option.title,
      subtitle: option.subtitle,
    })

    setOpen(false)
    setSearch('')
  }

  const placeholder = !user
    ? 'Сначала выберите пользователя'
    : isCourseReference
      ? 'Выберите курс'
      : isPathReference
        ? 'Выберите траекторию'
        : 'Выберите элемент'

  const searchPlaceholder = isCourseReference ? 'Поиск курса' : 'Поиск траектории'
  const emptyText = isCourseReference ? 'Курсы не найдены' : 'Траектории не найдены'
  const selectedEntityId = value?.entity_id

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (disabled) return
        setOpen(nextOpen)
        if (!nextOpen) setSearch('')
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            'mt-1 h-auto min-h-11 w-full justify-between rounded-xl px-3 py-2 text-left font-normal',
            !value && 'text-gray-400',
          )}
        >
          {value ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                {value.title}
              </p>
              <p className="truncate text-xs text-gray-400">
                {value.subtitle}
              </p>
            </div>
          ) : (
            <span>{placeholder}</span>
          )}
          <Search className="h-4 w-4 shrink-0 text-gray-400" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] rounded-2xl p-0" align="start">
        <div className="border-b border-gray-100 p-3 dark:border-gray-800">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="rounded-xl pl-9"
            />
          </div>
        </div>
        <div className="max-h-72 space-y-1 overflow-y-auto p-2">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="rounded-xl px-2 py-2.5">
                <Skeleton className="h-10 rounded-xl" />
              </div>
            ))
          ) : options.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-gray-400">
              {emptyText}
            </div>
          ) : (
            options.map(option => {
              const isSelected = selectedEntityId === option.entityId

              return (
                <button
                  key={option.entityId}
                  type="button"
                  onClick={() => handleSelect(option)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                    isSelected
                      ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-900/20 dark:text-amber-100 dark:ring-amber-800'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800/70',
                  )}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-900/20">
                    {isCourseReference ? <FileText className="h-4 w-4" /> : <Layout className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{option.title}</p>
                    <p className="truncate text-xs text-gray-400">{option.subtitle}</p>
                  </div>
                  {isSelected ? <Check className="h-4 w-4 text-amber-600" /> : null}
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ── Status Filter Pill ── */
function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
        active
          ? 'bg-amber-600 text-white shadow-lg shadow-amber-500/20'
          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700',
      )}
    >
      {label}
    </button>
  )
}

function CertificateDeleteDialog({
  certificate,
  isPending,
  onClose,
  onConfirm,
}: {
  certificate: CertificateResponse | null
  isPending: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={!!certificate} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden">
        <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-5">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <Trash2 className="h-5 w-5" />
              </div>
              Удалить сертификат
            </DialogTitle>
          </DialogHeader>
        </div>
        <div className="px-6 py-5 space-y-3">
          <p className="text-sm text-gray-500">
            Сертификат <strong className="text-gray-700">#{certificate?.certificate_number}</strong> будет удалён безвозвратно.
          </p>
          <p className="text-sm text-red-500">
            Будут также удалены связанные записи показа, sharing и служебные зависимости сертификата.
          </p>
        </div>
        <DialogFooter className="px-6 pb-5">
          <Button variant="outline" onClick={onClose} className="rounded-xl">Отмена</Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isPending} className="rounded-xl">
            {isPending ? (
              <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Удаление...</span>
            ) : 'Удалить'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ============ Certificates Tab ============

function CertificatesTab() {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [validFilter, setValidFilter] = useState<string>('all')
  const [showIssue, setShowIssue] = useState(false)
  const [showRevoke, setShowRevoke] = useState<CertificateResponse | null>(null)
  const [showDelete, setShowDelete] = useState<CertificateResponse | null>(null)
  const [revokeReason, setRevokeReason] = useState('')
  const [issueForm, setIssueForm] = useState(DEFAULT_ISSUE_FORM)
  const [selectedIssueUser, setSelectedIssueUser] = useState<User | null>(null)
  const [selectedIssueReference, setSelectedIssueReference] = useState<ReferenceSelection | null>(null)

  const { data, isLoading } = useCertificates({
    certificate_type: typeFilter !== 'all' ? typeFilter : undefined,
    is_valid: validFilter === 'all' ? undefined : validFilter === 'valid',
    search: search || undefined,
    limit: 100,
  })
  const issueMut = useIssueCertificate()
  const revokeMut = useRevokeCertificate()
  const deleteMut = useDeleteCertificate()

  const certificates = data?.items ?? []

  useEffect(() => {
    setSelectedIssueReference(null)
    setIssueForm(current => current.reference_id ? { ...current, reference_id: '' } : current)
  }, [selectedIssueUser?.id, issueForm.reference_type])

  const handleIssue = async () => {
    if (!issueForm.user_id || !issueForm.title_ru || !issueForm.reference_id) {
      return toast.error('Заполните обязательные поля')
    }
    try {
      await issueMut.mutateAsync({
        user_id: Number(issueForm.user_id),
        certificate_type: issueForm.certificate_type,
        reference_type: issueForm.reference_type,
        reference_id: Number(issueForm.reference_id),
        title_ru: issueForm.title_ru,
        title_tj: issueForm.title_tj || issueForm.title_ru,
        valid_until: issueForm.valid_until || undefined,
        generate_pdf: issueForm.generate_pdf,
      })
      toast.success('Сертификат выдан')
      setShowIssue(false)
      setIssueForm(DEFAULT_ISSUE_FORM)
      setSelectedIssueUser(null)
      setSelectedIssueReference(null)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка выдачи сертификата') }
  }

  const handleRevoke = async () => {
    if (!showRevoke) return
    try {
      await revokeMut.mutateAsync({ id: showRevoke.id, reason: revokeReason || undefined })
      toast.success('Сертификат отозван')
      setShowRevoke(null)
      setRevokeReason('')
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleDelete = async () => {
    if (!showDelete) return
    try {
      await deleteMut.mutateAsync(showDelete.id)
      toast.success('Сертификат удалён')
      setShowDelete(null)
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка удаления')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Поиск сертификатов..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl h-10" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <FilterPill label="Все типы" active={typeFilter === 'all'} onClick={() => setTypeFilter('all')} />
          <FilterPill label="Курс" active={typeFilter === 'course'} onClick={() => setTypeFilter('course')} />
          <FilterPill label="Траектория" active={typeFilter === 'learning_path'} onClick={() => setTypeFilter('learning_path')} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <FilterPill label="Все" active={validFilter === 'all'} onClick={() => setValidFilter('all')} />
        <FilterPill label="Действующие" active={validFilter === 'valid'} onClick={() => setValidFilter('valid')} />
        <FilterPill label="Недействующие" active={validFilter === 'invalid'} onClick={() => setValidFilter('invalid')} />
        <div className="flex-1" />
        <Button onClick={() => setShowIssue(true)} className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 rounded-xl h-10 shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-all">
          <Plus className="h-4 w-4 mr-1.5" /> Выдать сертификат
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
      ) : certificates.length === 0 ? (
        <Card className="rounded-3xl border-0 shadow-sm">
          <CardContent className="py-20 text-center">
            <div className="w-24 h-24 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 flex items-center justify-center">
              <FileText className="h-12 w-12 text-amber-300" />
            </div>
            <p className="text-gray-500 font-semibold text-lg">Сертификаты не найдены</p>
            <p className="text-gray-400 text-sm mt-1">Измените фильтры или выдайте новый сертификат</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {certificates.map((cert, i) => {
            const typeCfg = CERT_TYPE_CONFIG[cert.certificate_type]
            return (
              <FadeIn key={cert.id} delay={50 + i * 30}>
                <Card className="group rounded-2xl border-0 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
                  <div className={cn('h-1 bg-gradient-to-r', cert.is_valid ? 'from-amber-500 via-yellow-500 to-orange-500' : 'from-gray-300 to-gray-400')} />
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={cn(
                      'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0',
                      cert.is_valid ? 'bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20' : 'bg-gray-50 dark:bg-gray-800'
                    )}>
                      {cert.is_valid
                        ? <CheckCircle className="h-5 w-5 text-amber-500" />
                        : <XCircle className="h-5 w-5 text-gray-400" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate group-hover:text-amber-600 transition-colors">{cert.title_ru}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-[11px] text-gray-400 flex items-center gap-1"><Hash className="h-3 w-3" />{cert.certificate_number}</span>
                        {typeCfg && (
                          <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-medium', typeCfg.color)}>
                            {typeCfg.label}
                          </span>
                        )}
                        <span className="text-[11px] text-gray-400 flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(cert.issued_at)}</span>
                        {cert.valid_until && (
                          <span className="text-[11px] text-gray-400 flex items-center gap-1"><Clock className="h-3 w-3" />до {formatDate(cert.valid_until)}</span>
                        )}
                        {!cert.is_valid && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-500 dark:bg-red-900/20 font-medium">Недействителен</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      {cert.pdf_url && (
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20" title="Скачать PDF"
                          onClick={() => window.open(cert.pdf_url!, '_blank')}>
                          <Download className="h-4 w-4" />
                        </Button>
                      )}
                      {cert.is_valid && (
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                          title="Отозвать" onClick={() => setShowRevoke(cert)}>
                          <Ban className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Удалить"
                        onClick={() => setShowDelete(cert)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </FadeIn>
            )
          })}
          {data && data.total > certificates.length && (
            <p className="text-center text-xs text-gray-400 pt-2">
              Показано {certificates.length} из {data.total}
            </p>
          )}
        </div>
      )}

      {/* Issue Certificate Dialog */}
      <Dialog open={showIssue} onOpenChange={setShowIssue}>
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Award className="h-5 w-5" />
                </div>
                Выдать сертификат
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="px-6 py-5 space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Пользователь *</label>
              <UserPicker
                value={selectedIssueUser}
                onSelect={(user) => {
                  setSelectedIssueUser(user)
                  setIssueForm(f => ({ ...f, user_id: String(user.id) }))
                }}
                placeholder="Выберите пользователя"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Название (RU) *</label>
              <Input value={issueForm.title_ru} onChange={e => setIssueForm(f => ({ ...f, title_ru: e.target.value }))} className="rounded-xl mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Название (TJ)</label>
              <Input value={issueForm.title_tj} onChange={e => setIssueForm(f => ({ ...f, title_tj: e.target.value }))} className="rounded-xl mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Тип сертификата</label>
                <Select value={issueForm.certificate_type} onValueChange={v => setIssueForm(f => ({ ...f, certificate_type: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="course">Курс</SelectItem>
                    <SelectItem value="learning_path">Траектория</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Тип ссылки</label>
                <Select value={issueForm.reference_type} onValueChange={v => setIssueForm(f => ({ ...f, reference_type: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="course">Курс</SelectItem>
                    <SelectItem value="learning_path">Траектория</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  {issueForm.reference_type === 'course' ? 'Курс *' : 'Траектория *'}
                </label>
                <ReferencePicker
                  user={selectedIssueUser}
                  referenceType={issueForm.reference_type}
                  value={selectedIssueReference}
                  onSelect={(selection) => {
                    setSelectedIssueReference(selection)
                    setIssueForm(f => ({ ...f, reference_id: String(selection.reference_id) }))
                  }}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Действует до</label>
                <Input type="date" value={issueForm.valid_until} onChange={e => setIssueForm(f => ({ ...f, valid_until: e.target.value }))} className="rounded-xl mt-1" />
              </div>
            </div>
          </div>
          <DialogFooter className="px-6 pb-5">
            <Button variant="outline" onClick={() => setShowIssue(false)} className="rounded-xl">Отмена</Button>
            <Button onClick={handleIssue} disabled={issueMut.isPending} className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 rounded-xl shadow-lg shadow-amber-500/20">
              {issueMut.isPending ? (
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Выдача...</span>
              ) : 'Выдать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Dialog */}
      <Dialog open={!!showRevoke} onOpenChange={() => { setShowRevoke(null); setRevokeReason('') }}>
        <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-red-500 to-rose-600 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Ban className="h-5 w-5" />
                </div>
                Отозвать сертификат
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="px-6 py-5 space-y-4">
            <p className="text-sm text-gray-500">
              Сертификат <strong className="text-gray-700">#{showRevoke?.certificate_number}</strong> будет отозван.
            </p>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Причина</label>
              <Input value={revokeReason} onChange={e => setRevokeReason(e.target.value)} placeholder="Необязательно" className="rounded-xl mt-1" />
            </div>
          </div>
          <DialogFooter className="px-6 pb-5">
            <Button variant="outline" onClick={() => { setShowRevoke(null); setRevokeReason('') }} className="rounded-xl">Отмена</Button>
            <Button variant="destructive" onClick={handleRevoke} disabled={revokeMut.isPending} className="rounded-xl">
              {revokeMut.isPending ? (
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Отзыв...</span>
              ) : 'Отозвать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CertificateDeleteDialog
        certificate={showDelete}
        isPending={deleteMut.isPending}
        onClose={() => setShowDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}

// ============ Badges Tab ============

function BadgesTab() {
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [showAward, setShowAward] = useState<BadgeResponseType | null>(null)
  const [awardForm, setAwardForm] = useState(DEFAULT_AWARD_FORM)
  const [selectedAwardUser, setSelectedAwardUser] = useState<User | null>(null)
  const [form, setForm] = useState({
    name_ru: '', name_tj: '', description_ru: '', description_tj: '',
    category: 'achievement', level: 'bronze', color: '#4299e1', points_value: 0, is_auto_award: true,
  })

  const { data: badgesData, isLoading } = useBadges({ limit: 100 })
  const createMut = useCreateBadge()
  const awardMut = useAwardBadge()

  const badges = badgesData?.items ?? []
  const filtered = badges.filter(b => !search || b.name_ru.toLowerCase().includes(search.toLowerCase()))

  const handleCreate = async () => {
    if (!form.name_ru) return toast.error('Укажите название')
    try {
      await createMut.mutateAsync({ ...form, points_value: Number(form.points_value) })
      toast.success('Бейдж создан')
      setShowCreate(false)
      setForm({ name_ru: '', name_tj: '', description_ru: '', description_tj: '', category: 'achievement', level: 'bronze', color: '#4299e1', points_value: 0, is_auto_award: true })
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleAward = async () => {
    if (!showAward || !awardForm.user_id) return toast.error('Укажите ID пользователя')
    try {
      await awardMut.mutateAsync({ userId: Number(awardForm.user_id), badgeId: showAward.id, reason: awardForm.reason || undefined })
      toast.success('Бейдж вручён!')
      setShowAward(null)
      setAwardForm(DEFAULT_AWARD_FORM)
      setSelectedAwardUser(null)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка вручения') }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Поиск бейджей..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl h-10" />
        </div>
        <Button onClick={() => setShowCreate(true)} className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 rounded-xl h-10 shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-all">
          <Plus className="h-4 w-4 mr-1.5" /> Создать бейдж
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}</div>
      ) : filtered.length === 0 ? (
        <Card className="rounded-3xl border-0 shadow-sm">
          <CardContent className="py-20 text-center">
            <div className="w-24 h-24 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 flex items-center justify-center">
              <Trophy className="h-12 w-12 text-amber-300" />
            </div>
            <p className="text-gray-500 font-semibold text-lg">Бейджи не найдены</p>
            <p className="text-gray-400 text-sm mt-1">Создайте первый бейдж для вручения сотрудникам</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {filtered.map((badge, i) => {
            const levelCfg = LEVEL_CONFIG[badge.level] ?? LEVEL_CONFIG.bronze
            return (
              <FadeIn key={badge.id} delay={50 + i * 30}>
                <Card className="group rounded-2xl border-0 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500" />
                  <CardContent className="p-5 text-center relative">
                    <Button variant="ghost" size="sm"
                      className="absolute top-3 right-3 h-8 w-8 p-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                      title="Вручить пользователю"
                      onClick={() => setShowAward(badge)}
                    >
                      <Gift className="h-4 w-4" />
                    </Button>
                    <div
                      className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                      style={{ backgroundColor: badge.color + '15' }}
                    >
                      <Award className="h-8 w-8" style={{ color: badge.color }} />
                    </div>
                    <p className="text-sm font-semibold group-hover:text-amber-600 transition-colors">{badge.name_ru}</p>
                    <div className="flex justify-center gap-1.5 mt-2">
                      <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-medium', levelCfg.bg, levelCfg.color)}>
                        {levelCfg.label}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 font-medium">{badge.category}</span>
                    </div>
                    <div className="mt-3 space-y-1">
                      <p className="text-xs text-gray-400 flex items-center justify-center gap-1">
                        <Users className="h-3 w-3" /> {badge.current_recipients} получателей
                      </p>
                      {badge.points_value > 0 && (
                        <p className="text-xs text-amber-500 flex items-center justify-center gap-1">
                          <Star className="h-3 w-3" /> {badge.points_value} баллов
                        </p>
                      )}
                      {badge.is_auto_award && (
                        <p className="text-[10px] text-blue-500 flex items-center justify-center gap-1">
                          <Zap className="h-3 w-3" /> Авто-выдача
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </FadeIn>
            )
          })}
        </div>
      )}

      {/* Create Badge Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-yellow-600 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Trophy className="h-5 w-5" />
                </div>
                Новый бейдж
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="px-6 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Название (RU) *</label>
                <Input value={form.name_ru} onChange={e => setForm(f => ({ ...f, name_ru: e.target.value }))} className="rounded-xl mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Название (TJ)</label>
                <Input value={form.name_tj} onChange={e => setForm(f => ({ ...f, name_tj: e.target.value }))} className="rounded-xl mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Описание (RU)</label>
                <Input value={form.description_ru} onChange={e => setForm(f => ({ ...f, description_ru: e.target.value }))} className="rounded-xl mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Описание (TJ)</label>
                <Input value={form.description_tj} onChange={e => setForm(f => ({ ...f, description_tj: e.target.value }))} className="rounded-xl mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Уровень</label>
                <Select value={form.level} onValueChange={v => setForm(f => ({ ...f, level: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bronze">Бронза</SelectItem>
                    <SelectItem value="silver">Серебро</SelectItem>
                    <SelectItem value="gold">Золото</SelectItem>
                    <SelectItem value="platinum">Платина</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Категория</label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="course">Курс</SelectItem>
                    <SelectItem value="skill">Навык</SelectItem>
                    <SelectItem value="achievement">Достижение</SelectItem>
                    <SelectItem value="special">Особый</SelectItem>
                    <SelectItem value="compliance">Комплаенс</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Цвет</label>
                <Input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="rounded-xl mt-1 h-10" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Баллы</label>
                <Input type="number" value={form.points_value} onChange={e => setForm(f => ({ ...f, points_value: Number(e.target.value) }))} className="rounded-xl mt-1" />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.is_auto_award} onChange={e => setForm(f => ({ ...f, is_auto_award: e.target.checked }))} className="rounded" />
                  <Zap className="h-4 w-4 text-blue-500" /> Авто
                </label>
              </div>
            </div>
          </div>
          <DialogFooter className="px-6 pb-5">
            <Button variant="outline" onClick={() => setShowCreate(false)} className="rounded-xl">Отмена</Button>
            <Button onClick={handleCreate} disabled={createMut.isPending} className="bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 rounded-xl shadow-lg shadow-amber-500/20">
              {createMut.isPending ? (
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Создание...</span>
              ) : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Award Badge Dialog */}
      <Dialog
        open={!!showAward}
        onOpenChange={() => {
          setShowAward(null)
          setAwardForm(DEFAULT_AWARD_FORM)
          setSelectedAwardUser(null)
        }}
      >
        <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Gift className="h-5 w-5" />
                </div>
                Вручить бейдж
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="px-6 py-5 space-y-4">
            {showAward && (
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: showAward.color + '15' }}>
                  <Award className="h-6 w-6" style={{ color: showAward.color }} />
                </div>
                <div>
                  <p className="text-sm font-semibold">{showAward.name_ru}</p>
                  <p className="text-xs text-gray-400">{LEVEL_CONFIG[showAward.level]?.label ?? showAward.level} / {showAward.category}</p>
                </div>
              </div>
            )}
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Пользователь *</label>
              <UserPicker
                value={selectedAwardUser}
                onSelect={(user) => {
                  setSelectedAwardUser(user)
                  setAwardForm(f => ({ ...f, user_id: String(user.id) }))
                }}
                placeholder="Выберите пользователя"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Причина</label>
              <Input value={awardForm.reason} onChange={e => setAwardForm(f => ({ ...f, reason: e.target.value }))} placeholder="За что вручён (необязательно)" className="rounded-xl mt-1" />
            </div>
          </div>
          <DialogFooter className="px-6 pb-5">
            <Button
              variant="outline"
              onClick={() => {
                setShowAward(null)
                setAwardForm(DEFAULT_AWARD_FORM)
                setSelectedAwardUser(null)
              }}
              className="rounded-xl"
            >
              Отмена
            </Button>
            <Button onClick={handleAward} disabled={awardMut.isPending} className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 rounded-xl shadow-lg shadow-amber-500/20">
              {awardMut.isPending ? (
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Вручение...</span>
              ) : 'Вручить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ============ Management Tab ============

function CertificateManagementTab() {
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [search, setSearch] = useState('')
  const [showDelete, setShowDelete] = useState<CertificateResponse | null>(null)
  const deleteMut = useDeleteCertificate()

  const { data, isLoading } = useQuery({
    queryKey: ['certificates', { scope: 'management', user_id: selectedUser?.id }],
    queryFn: () => certificatesApi.listAll({ user_id: selectedUser!.id, limit: 100 }),
    enabled: !!selectedUser,
    staleTime: 2 * 60 * 1000,
  })

  const certificates = (data?.items ?? []).filter(cert => {
    if (!search) return true
    const normalized = search.toLowerCase()
    return (
      cert.title_ru.toLowerCase().includes(normalized) ||
      cert.title_tj.toLowerCase().includes(normalized) ||
      cert.certificate_number.toLowerCase().includes(normalized)
    )
  })

  const handleDelete = async () => {
    if (!showDelete) return
    try {
      await deleteMut.mutateAsync(showDelete.id)
      toast.success('Сертификат удалён')
      setShowDelete(null)
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка удаления')
    }
  }

  return (
    <div className="space-y-4">
      <Card className="rounded-3xl border-0 shadow-sm overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500" />
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-end">
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Управление сертификатами</p>
              <p className="text-sm text-gray-400 mt-1">Найдите пользователя, посмотрите его сертификаты и удалите лишние записи.</p>
            </div>
            {selectedUser && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-right">
                <p className="text-xs uppercase tracking-wide text-amber-600">Сертификатов</p>
                <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{data?.total ?? 0}</p>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Пользователь</label>
            <UserPicker
              value={selectedUser}
              onSelect={setSelectedUser}
              placeholder="Найдите пользователя"
            />
          </div>
        </CardContent>
      </Card>

      {!selectedUser ? (
        <Card className="rounded-3xl border-0 shadow-sm">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 flex items-center justify-center">
              <Users className="h-10 w-10 text-amber-300" />
            </div>
            <p className="text-gray-500 font-semibold text-lg">Выберите пользователя</p>
            <p className="text-gray-400 text-sm mt-1">После выбора появится список его сертификатов с возможностью удаления.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder={`Поиск сертификатов пользователя ${getUserDisplayName(selectedUser)}...`}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 rounded-xl h-10"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">{Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
          ) : certificates.length === 0 ? (
            <Card className="rounded-3xl border-0 shadow-sm">
              <CardContent className="py-16 text-center">
                <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-800 dark:to-gray-900 flex items-center justify-center">
                  <FileText className="h-10 w-10 text-gray-300" />
                </div>
                <p className="text-gray-500 font-semibold text-lg">Сертификаты не найдены</p>
                <p className="text-gray-400 text-sm mt-1">У выбранного пользователя нет сертификатов или ничего не найдено по фильтру.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {certificates.map((cert, i) => {
                const typeCfg = CERT_TYPE_CONFIG[cert.certificate_type]

                return (
                  <FadeIn key={cert.id} delay={40 + i * 25}>
                    <Card className="group rounded-2xl border-0 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
                      <div className={cn('h-1 bg-gradient-to-r', cert.is_valid ? 'from-amber-500 via-yellow-500 to-orange-500' : 'from-gray-300 to-gray-400')} />
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className={cn(
                          'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0',
                          cert.is_valid ? 'bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20' : 'bg-gray-50 dark:bg-gray-800',
                        )}>
                          {cert.is_valid
                            ? <CheckCircle className="h-5 w-5 text-amber-500" />
                            : <XCircle className="h-5 w-5 text-gray-400" />
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate group-hover:text-amber-600 transition-colors">{cert.title_ru}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-[11px] text-gray-400 flex items-center gap-1"><Hash className="h-3 w-3" />{cert.certificate_number}</span>
                            {typeCfg && (
                              <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-medium', typeCfg.color)}>
                                {typeCfg.label}
                              </span>
                            )}
                            <span className="text-[11px] text-gray-400 flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(cert.issued_at)}</span>
                            {cert.valid_until && (
                              <span className="text-[11px] text-gray-400 flex items-center gap-1"><Clock className="h-3 w-3" />до {formatDate(cert.valid_until)}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          {cert.pdf_url && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                              title="Скачать PDF"
                              onClick={() => window.open(cert.pdf_url!, '_blank')}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                            title="Удалить"
                            onClick={() => setShowDelete(cert)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </FadeIn>
                )
              })}
            </div>
          )}
        </>
      )}

      <CertificateDeleteDialog
        certificate={showDelete}
        isPending={deleteMut.isPending}
        onClose={() => setShowDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}

// ============ Templates Tab ============

function TemplatesTab() {
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    name_ru: '', name_tj: '', description_ru: '', description_tj: '',
    template_type: 'custom', orientation: 'landscape', is_default: false,
  })

  const { data, isLoading } = useTemplates({ limit: 100 })
  const createMut = useCreateTemplate()
  const deleteMut = useDeleteTemplate()

  const templates = data?.items ?? []

  const handleCreate = async () => {
    if (!form.name_ru) return toast.error('Укажите название')
    try {
      await createMut.mutateAsync({
        name_ru: form.name_ru,
        name_tj: form.name_tj || form.name_ru,
        description_ru: form.description_ru || undefined,
        description_tj: form.description_tj || undefined,
        template_type: form.template_type,
        orientation: form.orientation,
        is_default: form.is_default,
      })
      toast.success('Шаблон создан')
      setShowCreate(false)
      setForm({ name_ru: '', name_tj: '', description_ru: '', description_tj: '', template_type: 'custom', orientation: 'landscape', is_default: false })
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleDelete = async (t: CertificateTemplateResponse) => {
    if (!confirm(`Деактивировать шаблон "${t.name_ru}"?`)) return
    try {
      await deleteMut.mutateAsync(t.id)
      toast.success('Шаблон деактивирован')
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-400">Шаблоны определяют дизайн PDF сертификатов</p>
        <Button onClick={() => setShowCreate(true)} className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 rounded-xl h-10 shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-all">
          <Plus className="h-4 w-4 mr-1.5" /> Новый шаблон
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
      ) : templates.length === 0 ? (
        <Card className="rounded-3xl border-0 shadow-sm">
          <CardContent className="py-20 text-center">
            <div className="w-24 h-24 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 flex items-center justify-center">
              <Layout className="h-12 w-12 text-amber-300" />
            </div>
            <p className="text-gray-500 font-semibold text-lg">Шаблоны не найдены</p>
            <p className="text-gray-400 text-sm mt-1">Создайте шаблон для оформления сертификатов</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {templates.map((t, i) => (
            <FadeIn key={t.id} delay={50 + i * 40}>
              <Card className="group rounded-2xl border-0 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
                <div className="h-1 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500" />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 flex items-center justify-center flex-shrink-0">
                        <Layout className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold group-hover:text-amber-600 transition-colors">{t.name_ru}</p>
                        {t.description_ru && <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{t.description_ru}</p>}
                      </div>
                    </div>
                    {t.is_default && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/20 font-medium flex items-center gap-1">
                        <Star className="h-3 w-3" /> По умолч.
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 font-medium">
                      {TEMPLATE_TYPE_LABELS[t.template_type] ?? t.template_type}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 font-medium">
                      {t.orientation === 'landscape' ? 'Альбомный' : 'Портретный'}
                    </span>
                    <span className="text-[10px] text-gray-400">{t.width_mm}x{t.height_mm}mm</span>
                  </div>
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                    {t.background_url && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 px-2" onClick={() => window.open(t.background_url!, '_blank')}>
                        <Eye className="h-3 w-3 mr-1" /> Фон
                      </Button>
                    )}
                    <span className={cn(
                      'text-[10px] px-2 py-0.5 rounded-full font-medium',
                      t.is_active ? 'bg-green-50 text-green-600 dark:bg-green-900/20' : 'bg-red-50 text-red-500 dark:bg-red-900/20'
                    )}>
                      {t.is_active ? 'Активен' : 'Неактивен'}
                    </span>
                    <div className="flex-1" />
                    {t.is_active && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg px-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleDelete(t)} disabled={deleteMut.isPending}>
                        {deleteMut.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Ban className="h-3 w-3 mr-1" />} Деактивировать
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          ))}
        </div>
      )}

      {/* Create Template Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Layout className="h-5 w-5" />
                </div>
                Новый шаблон
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="px-6 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Название (RU) *</label>
                <Input value={form.name_ru} onChange={e => setForm(f => ({ ...f, name_ru: e.target.value }))} className="rounded-xl mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Название (TJ)</label>
                <Input value={form.name_tj} onChange={e => setForm(f => ({ ...f, name_tj: e.target.value }))} className="rounded-xl mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Описание (RU)</label>
                <Input value={form.description_ru} onChange={e => setForm(f => ({ ...f, description_ru: e.target.value }))} className="rounded-xl mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Описание (TJ)</label>
                <Input value={form.description_tj} onChange={e => setForm(f => ({ ...f, description_tj: e.target.value }))} className="rounded-xl mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Тип шаблона</label>
                <Select value={form.template_type} onValueChange={v => setForm(f => ({ ...f, template_type: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">По умолчанию</SelectItem>
                    <SelectItem value="course">Курс</SelectItem>
                    <SelectItem value="custom">Пользовательский</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Ориентация</label>
                <Select value={form.orientation} onValueChange={v => setForm(f => ({ ...f, orientation: v }))}>
                  <SelectTrigger className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="landscape">Альбомная</SelectItem>
                    <SelectItem value="portrait">Портретная</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_default} onChange={e => setForm(f => ({ ...f, is_default: e.target.checked }))} className="rounded" />
              <Star className="h-4 w-4 text-blue-500" /> Шаблон по умолчанию
            </label>
          </div>
          <DialogFooter className="px-6 pb-5">
            <Button variant="outline" onClick={() => setShowCreate(false)} className="rounded-xl">Отмена</Button>
            <Button onClick={handleCreate} disabled={createMut.isPending} className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 rounded-xl shadow-lg shadow-amber-500/20">
              {createMut.isPending ? (
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Создание...</span>
              ) : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ============ Main Page ============

export default function AdminCertificatesPage() {
  const { data: stats } = useCertificateStats()

  const cBadges = useCountUp(stats?.badges.total_badges ?? 0)
  const cAwarded = useCountUp(stats?.badges.total_awarded ?? 0)
  const cShares = useCountUp(stats?.sharing.total_shares ?? 0)
  const cExpiring = useCountUp(stats?.expiring_soon ?? 0)
  const cRenewals = useCountUp(stats?.pending_renewals ?? 0)

  return (
    <div className="space-y-6">
      {/* ── Hero Banner ── */}
      <FadeIn>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-yellow-500 via-amber-600 to-orange-600 p-8 text-white">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/10 rounded-full blur-xl animate-pulse [animation-delay:1s]" />
          <div className="absolute top-1/2 right-1/4 w-20 h-20 bg-white/5 rounded-full blur-lg animate-pulse [animation-delay:0.5s]" />

          <div className="relative flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Award className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Сертификаты и бейджи</h1>
                  <p className="text-white/70 text-sm">Управление сертификатами, бейджами и шаблонами</p>
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-6">
              <div className="text-center">
                <p className="text-3xl font-bold">{cBadges}</p>
                <p className="text-white/60 text-xs">Бейджей</p>
              </div>
              <div className="w-px h-10 bg-white/20" />
              <div className="text-center">
                <p className="text-3xl font-bold">{cAwarded}</p>
                <p className="text-white/60 text-xs">Вручено</p>
              </div>
              <div className="w-px h-10 bg-white/20" />
              <div className="text-center">
                <p className="text-3xl font-bold">{cShares}</p>
                <p className="text-white/60 text-xs">Шарингов</p>
              </div>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* ── KPI Cards ── */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Бейджей', value: cBadges, icon: Trophy, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', stripe: 'from-amber-500 to-yellow-400' },
            { label: 'Вручено', value: cAwarded, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', stripe: 'from-blue-500 to-indigo-400' },
            { label: 'Шарингов', value: cShares, icon: Shield, color: 'text-violet-500', bg: 'bg-violet-50 dark:bg-violet-900/20', stripe: 'from-violet-500 to-purple-400' },
            { label: 'Истекающих', value: cExpiring, icon: Clock, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20', stripe: 'from-orange-500 to-red-400' },
            { label: 'Обновлений', value: cRenewals, icon: FileText, color: 'text-teal-500', bg: 'bg-teal-50 dark:bg-teal-900/20', stripe: 'from-teal-500 to-emerald-400' },
          ].map((s, i) => (
            <FadeIn key={s.label} delay={100 + i * 60}>
              <Card className="rounded-2xl border-0 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 overflow-hidden">
                <div className={cn('h-1 bg-gradient-to-r', s.stripe)} />
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', s.bg)}>
                    <s.icon className={cn('h-5 w-5', s.color)} />
                  </div>
                  <div>
                    <p className="text-xl font-bold">{s.value}</p>
                    <p className="text-[10px] text-gray-400">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          ))}
        </div>
      )}

      {/* ── Tabs ── */}
      <FadeIn delay={300}>
        <Tabs defaultValue="certificates" className="w-full">
          <TabsList className="rounded-xl bg-gray-100 dark:bg-gray-800 p-1">
            <TabsTrigger value="certificates" className="rounded-lg flex items-center gap-1.5 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:shadow-sm">
              <FileText className="h-4 w-4" /> Сертификаты
            </TabsTrigger>
            <TabsTrigger value="management" className="rounded-lg flex items-center gap-1.5 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:shadow-sm">
              <Users className="h-4 w-4" /> Управление
            </TabsTrigger>
            <TabsTrigger value="badges" className="rounded-lg flex items-center gap-1.5 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:shadow-sm">
              <Trophy className="h-4 w-4" /> Бейджи
            </TabsTrigger>
            <TabsTrigger value="templates" className="rounded-lg flex items-center gap-1.5 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:shadow-sm">
              <Layout className="h-4 w-4" /> Шаблоны
            </TabsTrigger>
          </TabsList>
          <TabsContent value="certificates" className="mt-4">
            <CertificatesTab />
          </TabsContent>
          <TabsContent value="management" className="mt-4">
            <CertificateManagementTab />
          </TabsContent>
          <TabsContent value="badges" className="mt-4">
            <BadgesTab />
          </TabsContent>
          <TabsContent value="templates" className="mt-4">
            <TemplatesTab />
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  )
}
