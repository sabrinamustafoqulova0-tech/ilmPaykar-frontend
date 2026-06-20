'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { usersApi, Role, UserUpdateData, UserCreateData } from '@/lib/api/users'
import { gamificationApi } from '@/lib/api/gamification'
import { DataTable, Column } from '@/components/admin/DataTable'
import { Input } from '@/components/ui/input'
import { User } from '@/lib/types/user'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/utils/format'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Search, Users, UserCheck, UserX, ShieldCheck,
  X, ChevronDown, Pencil,
  Phone, Calendar, Plus, Trash2, AlertTriangle,
  Hash, ArrowUp, ArrowDown, Building2, Briefcase,
  UserPlus, Filter, SlidersHorizontal, MoreHorizontal,
  Check, Shield, Store, Eye, EyeOff,
  Star, Minus,
} from 'lucide-react'

// ── Constants ──────────────────────────────────────────────

const SYSTEM_ROLES = [
  { code: 'learner',     label: 'Сотрудник' },
  { code: 'sys_admin',   label: 'Sys Admin' },
  { code: 'ld_admin',    label: 'LD Admin' },
  { code: 'hr_admin',    label: 'HR Admin' },
  { code: 'store_admin', label: 'Store Admin' },
  { code: 'director',    label: 'Директор' },
]

const ROLE_LABEL: Record<string, string> = Object.fromEntries(SYSTEM_ROLES.map(r => [r.code, r.label]))

const ROLE_COLORS: Record<string, string> = {
  learner:     'bg-slate-100 text-slate-600 dark:bg-slate-800/60 dark:text-slate-400 ring-1 ring-slate-200/60 dark:ring-slate-700',
  sys_admin:   'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 ring-1 ring-rose-200/60 dark:ring-rose-800',
  ld_admin:    'bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400 ring-1 ring-sky-200/60 dark:ring-sky-800',
  hr_admin:    'bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400 ring-1 ring-violet-200/60 dark:ring-violet-800',
  store_admin: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 ring-1 ring-emerald-200/60 dark:ring-emerald-800',
  director:    'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400 ring-1 ring-amber-200/60 dark:ring-amber-800',
}

const ROLE_DOT: Record<string, string> = {
  learner:     'bg-slate-400',
  sys_admin:   'bg-rose-500',
  ld_admin:    'bg-sky-500',
  hr_admin:    'bg-violet-500',
  store_admin: 'bg-emerald-500',
  director:    'bg-amber-500',
}

function getDisplayName(user: User) {
  return user.full_name_ru ?? user.full_name ?? user.phone ?? '?'
}

function getInitials(user: User) {
  return getDisplayName(user).split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
}

function getSystemRole(user: User) {
  return user.system_role ?? user.role ?? 'learner'
}

// ── Animated counter ──────────────────────────────────────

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

// ── Stat card ─────────────────────────────────────────────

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
        <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0')} style={{ background: gradient }}>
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

// ── Component ──────────────────────────────────────────────

export default function AdminUsersPage() {
  const qc = useQueryClient()

  // ── Page mount animation ──
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  // ── Filters ──
  const [search, setSearch]           = useState('')
  const [idFilter, setIdFilter]       = useState('')
  const [roleFilter, setRoleFilter]   = useState('all')
  const [storeFilter, setStoreFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy]           = useState('id')
  const [sortOrder, setSortOrder]     = useState('asc')
  const [page, setPage]               = useState(1)
  const [filtersOpen, setFiltersOpen] = useState(false)

  // ── Selection ──
  const [selected, setSelected] = useState<Set<number>>(new Set())

  // ── Edit sheet ──
  const [editUser, setEditUser]       = useState<User | null>(null)
  const [editName, setEditName]       = useState('')
  const [editRole, setEditRole]       = useState('__none__')
  const [editStoreId, setEditStoreId] = useState('__none__')
  const [editPosition, setEditPosition] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  // ── Points dialog ──
  const [pointsOpen, setPointsOpen]     = useState(false)
  const [pointsMode, setPointsMode]     = useState<'add' | 'subtract'>('add')
  const [pointsAmount, setPointsAmount] = useState('')
  const [pointsReason, setPointsReason] = useState('')

  // ── Create dialog ──
  const [createOpen, setCreateOpen]       = useState(false)
  const [newPhone, setNewPhone]           = useState('')
  const [newName, setNewName]             = useState('')
  const [newRole, setNewRole]             = useState('learner')
  const [newStoreId, setNewStoreId]       = useState('__none__')
  const [newPosition, setNewPosition]     = useState('')

  // ── Assign role dialog ──
  const [assignOpen, setAssignOpen]   = useState(false)
  const [assignRoleId, setAssignRoleId] = useState<number | null>(null)

  // ── Queries ──
  const statusParam     = statusFilter !== 'all' ? statusFilter : undefined
  const storeIdParam    = storeFilter !== 'all' ? Number(storeFilter) : undefined
  const systemRoleParam = roleFilter !== 'all' ? roleFilter : undefined
  const userIdParam     = idFilter ? Number(idFilter) : undefined

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', { search, idFilter, roleFilter, storeIdParam, statusParam, sortBy, sortOrder, page }],
    queryFn: () => usersApi.list({
      search:      search || undefined,
      user_id:     userIdParam,
      status:      statusParam,
      store_id:    storeIdParam,
      system_role: systemRoleParam,
      sort_by:     sortBy,
      sort_order:  sortOrder,
      page,
      page_size:   20,
    }),
  })

  const { data: roles }  = useQuery({ queryKey: ['roles'],  queryFn: usersApi.roles })
  const { data: stores } = useQuery({ queryKey: ['stores'], queryFn: usersApi.stores })

  const { data: editUserPoints } = useQuery({
    queryKey: ['user-points', editUser?.id],
    queryFn: () => editUser ? gamificationApi.getUserPointsAdmin(editUser.id) : null,
    enabled: !!editUser,
  })

  const invalidate = useCallback(() => qc.invalidateQueries({ queryKey: ['admin-users'] }), [qc])

  // ── Mutations ──
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UserUpdateData }) => usersApi.update(id, data),
    onSuccess: () => { toast.success('Изменения сохранены'); invalidate(); setEditUser(null) },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка сохранения'),
  })

  const createMutation = useMutation({
    mutationFn: (data: UserCreateData) => usersApi.create(data),
    onSuccess: () => {
      toast.success('Пользователь создан')
      invalidate()
      setCreateOpen(false)
      setNewPhone(''); setNewName(''); setNewRole('learner')
      setNewStoreId('__none__'); setNewPosition('')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка создания'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.delete(id),
    onSuccess: (r) => { toast.success(r.message); invalidate(); setEditUser(null); setDeleteConfirm(false) },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка удаления'),
  })

  const forceDeleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.forceDelete(id),
    onSuccess: (r) => { toast.success(r.message); invalidate(); setEditUser(null); setDeleteConfirm(false) },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка force delete'),
  })

  const activateMutation = useMutation({
    mutationFn: (ids: number[]) => usersApi.bulkActivate(ids),
    onSuccess: r => { toast.success(r.message); invalidate(); setSelected(new Set()) },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка активации'),
  })

  const deactivateMutation = useMutation({
    mutationFn: (ids: number[]) => usersApi.bulkDeactivate(ids),
    onSuccess: r => { toast.success(r.message); invalidate(); setSelected(new Set()) },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка деактивации'),
  })

  const assignRoleMutation = useMutation({
    mutationFn: ({ ids, roleId }: { ids: number[]; roleId: number }) => usersApi.bulkAssignRole(ids, roleId),
    onSuccess: r => { toast.success(r.message); invalidate(); setSelected(new Set()); setAssignOpen(false) },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка назначения'),
  })

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: number[]) => usersApi.bulkDelete(ids),
    onSuccess: r => { toast.success(r.message); invalidate(); setSelected(new Set()) },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка удаления'),
  })

  const awardPointsMutation = useMutation({
    mutationFn: ({ userId, points, description }: { userId: number; points: number; description: string }) =>
      gamificationApi.awardPoints(userId, points, description),
    onSuccess: () => {
      toast.success('Баллы начислены')
      setPointsOpen(false)
      setPointsAmount('')
      setPointsReason('')
      qc.invalidateQueries({ queryKey: ['user-points', editUser?.id] })
      invalidate()
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка начисления баллов'),
  })

  const adjustPointsMutation = useMutation({
    mutationFn: ({ userId, points, reason }: { userId: number; points: number; reason: string }) =>
      gamificationApi.adjustPoints(userId, points, reason),
    onSuccess: () => {
      toast.success('Баллы списаны')
      setPointsOpen(false)
      setPointsAmount('')
      setPointsReason('')
      qc.invalidateQueries({ queryKey: ['user-points', editUser?.id] })
      invalidate()
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка списания баллов'),
  })

  // ── Edit helpers ──
  const openEdit = (e: React.MouseEvent, user: User) => {
    e.stopPropagation()
    setEditUser(user)
    setEditName(user.full_name_ru ?? user.full_name ?? '')
    setEditRole(getSystemRole(user))
    setEditStoreId(user.store_id ? String(user.store_id) : '__none__')
    setEditPosition(user.position ?? '')
    setDeleteConfirm(false)
  }

  const handleSave = () => {
    if (!editUser) return
    const payload: UserUpdateData = {}
    const displayName = getDisplayName(editUser)
    if (editName && editName !== displayName) payload.full_name = editName
    if (editRole && editRole !== '__none__' && editRole !== getSystemRole(editUser)) payload.system_role = editRole
    const currentStoreStr = editUser.store_id ? String(editUser.store_id) : '__none__'
    if (editStoreId !== currentStoreStr) {
      payload.store_id = editStoreId !== '__none__' ? Number(editStoreId) : null
    }
    if (editPosition !== (editUser.position ?? '')) payload.position = editPosition
    if (Object.keys(payload).length === 0) { setEditUser(null); return }
    updateMutation.mutate({ id: editUser.id, data: payload })
  }

  const toggleStatus = (user: User) => {
    if (user.is_active) {
      deactivateMutation.mutate([user.id], {
        onSuccess: () => setEditUser(prev => prev ? { ...prev, is_active: false } : null),
      })
    } else {
      activateMutation.mutate([user.id], {
        onSuccess: () => setEditUser(prev => prev ? { ...prev, is_active: true } : null),
      })
    }
  }

  // ── Stats ──
  const totalUsers = data?.total ?? 0
  const activeUsers = data?.items?.filter(u => u.is_active).length ?? 0
  const adminUsers = data?.items?.filter(u => {
    const r = getSystemRole(u)
    return r !== 'learner'
  }).length ?? 0

  // ── Columns ──
  const columns: Column<User>[] = [
    {
      key: 'id',
      header: '#',
      className: 'w-12 text-gray-400 text-xs tabular-nums',
      render: row => <span className="tabular-nums text-xs text-gray-400 font-mono">{row.id}</span>,
    },
    {
      key: 'full_name',
      header: 'Пользователь',
      render: row => {
        const role = getSystemRole(row)
        return (
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-9 w-9 flex-shrink-0 ring-2 ring-white dark:ring-gray-800 shadow-sm">
                <AvatarImage src={row.avatar_url ?? undefined} />
                <AvatarFallback className={cn(
                  'text-[11px] font-bold',
                  role === 'sys_admin' ? 'bg-gradient-to-br from-rose-400 to-pink-500 text-white' :
                  role === 'ld_admin' ? 'bg-gradient-to-br from-sky-400 to-blue-500 text-white' :
                  role === 'hr_admin' ? 'bg-gradient-to-br from-violet-400 to-purple-500 text-white' :
                  role === 'store_admin' ? 'bg-gradient-to-br from-emerald-400 to-green-500 text-white' :
                  role === 'director' ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white' :
                  'bg-gradient-to-br from-slate-300 to-slate-400 text-white'
                )}>
                  {getInitials(row)}
                </AvatarFallback>
              </Avatar>
              {/* Online indicator */}
              <span className={cn(
                'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-gray-800',
                row.is_active ? 'bg-emerald-400' : 'bg-gray-300 dark:bg-gray-600'
              )} />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-[13px] text-gray-900 dark:text-white truncate leading-tight">{getDisplayName(row)}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Phone className="h-2.5 w-2.5 text-gray-400 flex-shrink-0" />
                <p className="text-[11px] text-gray-400 truncate">{row.phone}</p>
              </div>
            </div>
          </div>
        )
      },
    },
    {
      key: 'system_role',
      header: 'Роль',
      className: 'w-36',
      render: row => {
        const role = getSystemRole(row)
        return (
          <span className={cn(
            'inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg font-medium',
            ROLE_COLORS[role] ?? 'bg-gray-100 text-gray-600'
          )}>
            <span className={cn('w-1.5 h-1.5 rounded-full', ROLE_DOT[role] ?? 'bg-gray-400')} />
            {ROLE_LABEL[role] ?? role}
          </span>
        )
      },
    },
    {
      key: 'store_name',
      header: 'Магазин',
      className: 'w-40',
      render: row => row.store_name
        ? (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-gray-600 dark:text-gray-300">
            <Building2 className="h-3 w-3 text-gray-400 flex-shrink-0" />
            <span className="truncate">{row.store_name}</span>
          </span>
        )
        : <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>,
    },
    {
      key: 'is_active',
      header: 'Статус',
      className: 'w-28',
      render: row => (
        <span className={cn(
          'inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg font-medium transition-all duration-300',
          row.is_active
            ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60 dark:bg-emerald-900/30 dark:text-emerald-400 dark:ring-emerald-800'
            : 'bg-gray-50 text-gray-400 ring-1 ring-gray-200/60 dark:bg-gray-800 dark:text-gray-500 dark:ring-gray-700',
        )}>
          <span className={cn(
            'w-1.5 h-1.5 rounded-full transition-colors duration-300',
            row.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300 dark:bg-gray-600'
          )} />
          {row.is_active ? 'Активен' : 'Неактивен'}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Создан',
      className: 'w-28',
      render: row => (
        <span className="text-[11px] text-gray-400 tabular-nums">{formatDate(row.created_at)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-10',
      render: row => (
        <button
          onClick={e => openEdit(e, row)}
          className="p-2 rounded-xl text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all duration-200 opacity-0 group-hover:opacity-100 hover:scale-110 active:scale-95"
          title="Редактировать"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ]

  const selectedArr = Array.from(selected)
  const hasSelection = selectedArr.length > 0
  const hasActiveFilters = roleFilter !== 'all' || storeFilter !== 'all' || statusFilter !== 'all' || idFilter !== ''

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
              <Users className="h-6 w-6 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-white dark:border-gray-900 animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 dark:from-white dark:via-gray-200 dark:to-white bg-clip-text text-transparent">
              Пользователи
            </h1>
            <p className="text-gray-400 text-sm mt-0.5 flex items-center gap-1.5">
              <AnimatedNumber value={totalUsers} className="font-semibold text-gray-500 dark:text-gray-300" /> пользователей в системе
            </p>
          </div>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-600 hover:to-green-700 active:scale-[0.97] transition-all duration-200"
        >
          <UserPlus className="h-4 w-4 group-hover:rotate-12 transition-transform duration-300" />
          Добавить
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Всего" value={totalUsers} icon={Users} gradient="linear-gradient(135deg, #64748b, #475569)" delay={100} />
        <StatCard label="Активных" value={activeUsers} icon={UserCheck} gradient="linear-gradient(135deg, #34d399, #059669)" delay={200} />
        <StatCard label="Админов" value={adminUsers} icon={ShieldCheck} gradient="linear-gradient(135deg, #a78bfa, #7c3aed)" delay={300} />
      </div>

      {/* ── Search + Filters ── */}
      <div className={cn(
        'space-y-3 transition-all duration-500 delay-200',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
      )}>
        {/* Main search bar */}
        <div className="relative w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <Input
            placeholder="Поиск по имени, телефону..."
            className="pl-11 h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 focus-visible:border-emerald-400 shadow-sm transition-shadow duration-200 hover:shadow-md w-full"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
          {search && (
            <button
              onClick={() => { setSearch(''); setPage(1) }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filters row */}
        <div className="flex gap-2.5 items-center">
          {/* ID filter */}
          <div className="relative w-24">
            <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
            <Input
              type="number"
              placeholder="ID"
              className="pl-8 h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm"
              value={idFilter}
              onChange={e => { setIdFilter(e.target.value); setPage(1) }}
            />
          </div>

          {/* Filter toggle */}
          <button
            onClick={() => setFiltersOpen(o => !o)}
            className={cn(
              'h-11 px-4 rounded-xl border flex items-center gap-2 text-sm font-medium transition-all duration-200',
              hasActiveFilters || filtersOpen
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400 shadow-sm'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300 dark:bg-gray-800/80 dark:border-gray-700 dark:text-gray-400 shadow-sm hover:shadow-md',
            )}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Фильтры
            {hasActiveFilters && (
              <span className="ml-1 w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center animate-in fade-in zoom-in-50 duration-200">
                {[roleFilter !== 'all', storeFilter !== 'all', statusFilter !== 'all', idFilter !== ''].filter(Boolean).length}
              </span>
            )}
          </button>

          {/* Sort */}
          <div className="flex items-center gap-1.5">
            <Select value={sortBy} onValueChange={v => { setSortBy(v); setPage(1) }}>
              <SelectTrigger className="w-32 h-11 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 rounded-xl shadow-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="id">По ID</SelectItem>
                <SelectItem value="full_name">По имени</SelectItem>
              </SelectContent>
            </Select>
            <button
              onClick={() => { setSortOrder(o => o === 'asc' ? 'desc' : 'asc'); setPage(1) }}
              className="h-11 w-11 flex items-center justify-center rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 text-gray-500 dark:text-gray-400 hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-400 shadow-sm hover:shadow-md active:scale-95 transition-all duration-200"
              title={sortOrder === 'asc' ? 'По возрастанию' : 'По убыванию'}
            >
              <div className="relative">
                <ArrowUp className={cn('h-4 w-4 transition-all duration-300', sortOrder === 'asc' ? 'opacity-100' : 'opacity-0 -translate-y-1')} />
                <ArrowDown className={cn('h-4 w-4 absolute inset-0 transition-all duration-300', sortOrder === 'desc' ? 'opacity-100' : 'opacity-0 translate-y-1')} />
              </div>
            </button>
          </div>
        </div>

        {/* Expandable filters */}
        <div className={cn(
          'grid grid-cols-3 gap-3 overflow-hidden transition-all duration-400 ease-in-out',
          filtersOpen ? 'max-h-24 opacity-100 mt-2' : 'max-h-0 opacity-0 mt-0',
        )}>
          <Select value={roleFilter} onValueChange={v => { setRoleFilter(v); setPage(1) }}>
            <SelectTrigger className="h-10 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 rounded-xl shadow-sm">
              <div className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-gray-400" />
                <SelectValue placeholder="Все роли" />
              </div>
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">Все роли</SelectItem>
              {SYSTEM_ROLES.map(r => (
                <SelectItem key={r.code} value={r.code}>
                  <span className="flex items-center gap-2">
                    <span className={cn('w-2 h-2 rounded-full', ROLE_DOT[r.code])} />
                    {r.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={storeFilter} onValueChange={v => { setStoreFilter(v); setPage(1) }}>
            <SelectTrigger className="h-10 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 rounded-xl shadow-sm">
              <div className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 text-gray-400" />
                <SelectValue placeholder="Все магазины" />
              </div>
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">Все магазины</SelectItem>
              {(stores ?? []).filter(s => s.is_active).map(s => (
                <SelectItem key={s.id} value={String(s.id)}>{s.name_ru}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1) }}>
            <SelectTrigger className="h-10 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 rounded-xl shadow-sm">
              <div className="flex items-center gap-2">
                <Eye className="h-3.5 w-3.5 text-gray-400" />
                <SelectValue placeholder="Все статусы" />
              </div>
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">Все статусы</SelectItem>
              <SelectItem value="active">Активные</SelectItem>
              <SelectItem value="inactive">Неактивные</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Active filters chips */}
        {hasActiveFilters && (
          <div className="flex items-center gap-2 flex-wrap animate-in fade-in slide-in-from-top-2 duration-300">
            {roleFilter !== 'all' && (
              <FilterChip
                label={`Роль: ${ROLE_LABEL[roleFilter] ?? roleFilter}`}
                onRemove={() => { setRoleFilter('all'); setPage(1) }}
                color="sky"
              />
            )}
            {storeFilter !== 'all' && (
              <FilterChip
                label={`Магазин: ${(stores ?? []).find(s => String(s.id) === storeFilter)?.name_ru ?? storeFilter}`}
                onRemove={() => { setStoreFilter('all'); setPage(1) }}
                color="amber"
              />
            )}
            {statusFilter !== 'all' && (
              <FilterChip
                label={`Статус: ${statusFilter === 'active' ? 'Активные' : 'Неактивные'}`}
                onRemove={() => { setStatusFilter('all'); setPage(1) }}
                color="emerald"
              />
            )}
            {idFilter !== '' && (
              <FilterChip
                label={`ID: ${idFilter}`}
                onRemove={() => { setIdFilter(''); setPage(1) }}
                color="violet"
              />
            )}
            <button
              onClick={() => { setRoleFilter('all'); setStoreFilter('all'); setStatusFilter('all'); setIdFilter(''); setPage(1) }}
              className="text-[11px] text-gray-400 hover:text-red-500 transition-colors px-2 py-1"
            >
              Сбросить все
            </button>
          </div>
        )}
      </div>

      {/* ── Bulk toolbar ── */}
      <div className={cn(
        'overflow-hidden transition-all duration-400 ease-in-out',
        hasSelection ? 'max-h-20 opacity-100' : 'max-h-0 opacity-0 pointer-events-none',
      )}>
        <div className="flex items-center gap-2.5 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl px-5 py-3 shadow-sm backdrop-blur-sm">
          <div className="flex items-center gap-2 mr-auto">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 text-white text-xs font-bold flex items-center justify-center shadow-sm shadow-emerald-500/30 animate-in zoom-in-50 duration-200">
              {selectedArr.length}
            </div>
            <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">выбрано</span>
          </div>

          <BulkButton
            onClick={() => activateMutation.mutate(selectedArr)}
            disabled={activateMutation.isPending}
            icon={UserCheck}
            label="Активировать"
            variant="emerald"
          />
          <BulkButton
            onClick={() => deactivateMutation.mutate(selectedArr)}
            disabled={deactivateMutation.isPending}
            icon={UserX}
            label="Деактивировать"
            variant="red"
          />
          <BulkButton
            onClick={() => setAssignOpen(true)}
            icon={ShieldCheck}
            label="Роль"
            variant="violet"
            extra={<ChevronDown className="h-3 w-3" />}
          />
          <BulkButton
            onClick={() => {
              if (window.confirm(`Удалить ${selectedArr.length} пользователей? Это действие необратимо.`)) {
                bulkDeleteMutation.mutate(selectedArr)
              }
            }}
            disabled={bulkDeleteMutation.isPending}
            icon={Trash2}
            label="Удалить"
            variant="destructive"
          />

          <button
            onClick={() => setSelected(new Set())}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-white/60 dark:hover:bg-gray-700/60 transition-all duration-200 hover:rotate-90"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className={cn(
        'transition-all duration-500 delay-300',
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
      )}>
        <DataTable
          columns={columns}
          data={data?.items}
          isLoading={isLoading}
          total={data?.total}
          page={page}
          pageSize={20}
          onPageChange={p => { setPage(p); setSelected(new Set()) }}
          selectable
          selectedIds={selected}
          onSelectionChange={setSelected}
        />
      </div>

      {/* ── Edit Sheet ── */}
      <Sheet open={!!editUser} onOpenChange={open => !open && setEditUser(null)}>
        <SheetContent className="w-full sm:max-w-md flex flex-col p-0 gap-0 border-l-0 shadow-2xl">

          {/* Header with gradient */}
          <div className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 via-green-500 to-teal-600 opacity-10" />
            <SheetHeader className="relative px-6 pt-6 pb-5 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-4">
                {editUser && (
                  <div className="relative">
                    <Avatar className="h-14 w-14 flex-shrink-0 ring-3 ring-white dark:ring-gray-800 shadow-lg">
                      <AvatarImage src={editUser.avatar_url ?? undefined} />
                      <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-green-500 text-white font-bold text-lg">
                        {getInitials(editUser)}
                      </AvatarFallback>
                    </Avatar>
                    <span className={cn(
                      'absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-white dark:border-gray-800',
                      editUser.is_active ? 'bg-emerald-400' : 'bg-gray-300'
                    )} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <SheetTitle className="text-lg leading-tight truncate font-bold">
                    {editUser ? getDisplayName(editUser) : ''}
                  </SheetTitle>
                  {editUser && (
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <Phone className="h-3 w-3" /> {editUser.phone}
                    </span>
                    <span className={cn(
                      'text-[10px] px-2 py-0.5 rounded-full font-medium',
                      ROLE_COLORS[getSystemRole(editUser)] ?? ''
                    )}>
                      {ROLE_LABEL[getSystemRole(editUser)] ?? getSystemRole(editUser)}
                    </span>
                  </div>
                  )}
                </div>
              </div>
            </SheetHeader>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

            {/* Status toggle */}
            <div className={cn(
              'flex items-center justify-between p-4 rounded-2xl border transition-all duration-300',
              editUser?.is_active
                ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200/60 dark:border-emerald-800/40'
                : 'bg-gray-50 dark:bg-gray-800/40 border-gray-200/60 dark:border-gray-700/40',
            )}>
              <div>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Статус аккаунта</p>
                <p className={cn(
                  'text-xs mt-0.5 transition-colors duration-300',
                  editUser?.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400',
                )}>
                  {editUser?.is_active ? 'Пользователь активен' : 'Аккаунт отключён'}
                </p>
              </div>
              <button
                onClick={() => editUser && toggleStatus(editUser)}
                disabled={activateMutation.isPending || deactivateMutation.isPending}
                className={cn(
                  'relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-300 focus:outline-none disabled:opacity-50 cursor-pointer shadow-inner',
                  editUser?.is_active
                    ? 'bg-gradient-to-r from-emerald-400 to-green-500'
                    : 'bg-gray-300 dark:bg-gray-600',
                )}
              >
                <span className={cn(
                  'inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-all duration-300',
                  editUser?.is_active ? 'translate-x-6' : 'translate-x-1',
                )} />
              </button>
            </div>

            {/* ФИО */}
            <FormField label="ФИО" icon={Users}>
              <Input
                value={editName}
                onChange={e => setEditName(e.target.value)}
                placeholder="Полное имя"
                className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm"
              />
            </FormField>

            {/* Роль */}
            <FormField label="Системная роль" icon={Shield}>
              <Select value={editRole} onValueChange={setEditRole}>
                <SelectTrigger className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 shadow-sm">
                  <SelectValue placeholder="Выберите роль" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {SYSTEM_ROLES.map(r => (
                    <SelectItem key={r.code} value={r.code}>
                      <span className="flex items-center gap-2">
                        <span className={cn('w-2 h-2 rounded-full', ROLE_DOT[r.code])} />
                        {r.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            {/* Магазин */}
            <FormField label="Магазин" icon={Building2}>
              <Select value={editStoreId} onValueChange={setEditStoreId}>
                <SelectTrigger className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 shadow-sm">
                  <SelectValue placeholder="Без магазина" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="__none__">Без магазина</SelectItem>
                  {(stores ?? []).filter(s => s.is_active).map(s => (
                    <SelectItem key={s.id} value={String(s.id)}>{s.name_ru}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            {/* Должность */}
            <FormField label="Должность" icon={Briefcase}>
              <Input
                value={editPosition}
                onChange={e => setEditPosition(e.target.value)}
                placeholder="Например: Старший продавец"
                className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm"
              />
            </FormField>

            {/* Info rows */}
            <div className="rounded-2xl border border-gray-100 dark:border-gray-700/60 divide-y divide-gray-100 dark:divide-gray-700/60 overflow-hidden">
              {[
                { icon: Phone,    label: 'Телефон',    value: editUser?.phone ?? '' },
                { icon: Calendar, label: 'Регистрация', value: editUser ? formatDate(editUser.created_at) : '' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between px-4 py-3.5 bg-gray-50/40 dark:bg-gray-800/20">
                  <dt className="flex items-center gap-2.5 text-xs text-gray-400">
                    <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                      <Icon className="h-3.5 w-3.5 text-gray-400" />
                    </div>
                    {label}
                  </dt>
                  <dd className="text-sm font-medium text-gray-700 dark:text-gray-300 tabular-nums">{value}</dd>
                </div>
              ))}
            </div>

            {/* Points */}
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/50 to-orange-50/30 dark:from-amber-900/10 dark:to-orange-900/10 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                    <Star className="h-4 w-4 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Баллы</p>
                    <p className="text-xs text-gray-400">Текущий баланс</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {editUserPoints?.current_balance ?? 0}
                  </p>
                  {editUserPoints?.current_level && (
                    <p className="text-xs text-amber-500/70">Уровень {editUserPoints.current_level}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setPointsMode('add'); setPointsOpen(true) }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-semibold shadow-sm shadow-amber-500/25 hover:shadow-amber-500/40 hover:from-amber-600 hover:to-orange-600 active:scale-[0.97] transition-all duration-200 flex items-center justify-center gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Начислить
                </button>
                <button
                  onClick={() => { setPointsMode('subtract'); setPointsOpen(true) }}
                  className="flex-1 py-2.5 rounded-xl border border-red-200 dark:border-red-800/60 text-red-500 dark:text-red-400 text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 active:scale-[0.97] transition-all duration-200 flex items-center justify-center gap-1.5"
                >
                  <Minus className="h-4 w-4" /> Списать
                </button>
              </div>
            </div>

            {/* Delete zone */}
            {!deleteConfirm ? (
              <button
                onClick={() => setDeleteConfirm(true)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-red-200 dark:border-red-800/60 text-red-500 dark:text-red-400 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-300 dark:hover:border-red-700 transition-all duration-200 active:scale-[0.98]"
              >
                <Trash2 className="h-4 w-4" /> Удалить пользователя
              </button>
            ) : (
              <div className="rounded-2xl border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-900/20 p-5 space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/40 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  </div>
                  <p className="text-sm text-red-700 dark:text-red-300">
                    Удалить безвозвратно? Если у пользователя есть данные, будет ошибка.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setDeleteConfirm(false)}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-sm text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 transition-all duration-200"
                  >
                    Отмена
                  </button>
                  <button
                    onClick={() => editUser && deleteMutation.mutate(editUser.id)}
                    disabled={deleteMutation.isPending || forceDeleteMutation.isPending}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium shadow-sm shadow-red-500/25 transition-all duration-200 disabled:opacity-50 active:scale-[0.97]"
                  >
                    {deleteMutation.isPending ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        Удаление...
                      </span>
                    ) : 'Удалить'}
                  </button>
                </div>
                <button
                  onClick={() => editUser && forceDeleteMutation.mutate(editUser.id)}
                  disabled={deleteMutation.isPending || forceDeleteMutation.isPending}
                  className="w-full py-2.5 rounded-xl border border-red-300 dark:border-red-700 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-100/70 dark:hover:bg-red-900/30 transition-all duration-200 disabled:opacity-50 active:scale-[0.98]"
                >
                  {forceDeleteMutation.isPending ? 'Force delete...' : 'Force delete с очисткой связанных данных'}
                </button>
                <p className="text-xs text-red-600/80 dark:text-red-300/80">
                  Force delete удалит прогресс, баллы, уведомления и другие связанные записи пользователя перед удалением аккаунта.
                </p>
              </div>
            )}
          </div>

          <SheetFooter className="border-t border-gray-100 dark:border-gray-800 px-6 py-4 flex flex-row gap-3 bg-gray-50/50 dark:bg-gray-800/30">
            <button
              onClick={() => setEditUser(null)}
              className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-600 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 active:scale-[0.97] transition-all duration-200"
            >
              Отмена
            </button>
            <button
              onClick={handleSave}
              disabled={updateMutation.isPending}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-600 hover:to-green-700 disabled:opacity-60 active:scale-[0.97] transition-all duration-200"
            >
              {updateMutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Сохранение...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Check className="h-4 w-4" /> Сохранить
                </span>
              )}
            </button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* ── Create User Dialog ── */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md p-0 gap-0 overflow-hidden rounded-2xl">
          {/* Header */}
          <div className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 to-green-600 opacity-5" />
            <DialogHeader className="relative px-6 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800">
              <DialogTitle className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-500/25">
                  <UserPlus className="h-5 w-5 text-white" />
                </div>
                <div>
                  <span className="text-base font-bold">Новый пользователь</span>
                  <p className="text-xs text-gray-400 font-normal mt-0.5">Заполните данные для создания аккаунта</p>
                </div>
              </DialogTitle>
            </DialogHeader>
          </div>

          <div className="space-y-4 px-6 py-5">
            <FormField label="Номер телефона" icon={Phone} required>
              <div className="flex items-center gap-0">
                <span className="inline-flex items-center px-3 h-11 rounded-l-xl border border-r-0 border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-700 text-sm font-semibold text-gray-500 dark:text-gray-400 select-none">+992</span>
                <Input
                  value={newPhone}
                  onChange={e => {
                    const v = e.target.value.replace(/\D/g, '').slice(0, 9)
                    setNewPhone(v)
                  }}
                  placeholder="XX XXX XXXX"
                  inputMode="numeric"
                  maxLength={9}
                  className="h-11 rounded-l-none rounded-r-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm tracking-widest"
                />
              </div>
            </FormField>
            <FormField label="Полное имя" icon={Users} required>
              <Input
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="Иванов Иван Иванович"
                className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm"
              />
            </FormField>
            <FormField label="Системная роль" icon={Shield}>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 shadow-sm">
                  <SelectValue placeholder="Выберите роль" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {SYSTEM_ROLES.map(r => (
                    <SelectItem key={r.code} value={r.code}>
                      <span className="flex items-center gap-2">
                        <span className={cn('w-2 h-2 rounded-full', ROLE_DOT[r.code])} />
                        {r.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Магазин" icon={Building2}>
              <Select value={newStoreId} onValueChange={setNewStoreId}>
                <SelectTrigger className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 shadow-sm">
                  <SelectValue placeholder="Без магазина" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="__none__">Без магазина</SelectItem>
                  {(stores ?? []).filter(s => s.is_active).map(s => (
                    <SelectItem key={s.id} value={String(s.id)}>{s.name_ru}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Должность" icon={Briefcase}>
              <Input
                value={newPosition}
                onChange={e => setNewPosition(e.target.value)}
                placeholder="Например: Продавец"
                className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-emerald-400/30 shadow-sm"
              />
            </FormField>
          </div>

          <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex gap-3 bg-gray-50/50 dark:bg-gray-800/30">
            <button
              onClick={() => setCreateOpen(false)}
              className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-600 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 active:scale-[0.97] transition-all duration-200"
            >
              Отмена
            </button>
            <button
              onClick={() => {
                const digits = newPhone.replace(/\D/g, '')
                if (digits.length !== 9 || !newName.trim()) {
                  toast.error(digits.length !== 9 ? 'Введите ровно 9 цифр номера' : 'Заполните имя')
                  return
                }
                createMutation.mutate({
                  phone: '992' + digits,
                  full_name: newName.trim(),
                  system_role: newRole,
                  store_id: newStoreId !== '__none__' ? Number(newStoreId) : null,
                  position: newPosition.trim() || undefined,
                })
              }}
              disabled={createMutation.isPending}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-600 hover:to-green-700 disabled:opacity-60 active:scale-[0.97] transition-all duration-200"
            >
              {createMutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Создание...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Plus className="h-4 w-4" /> Создать
                </span>
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Assign Role Dialog ── */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-w-sm p-0 gap-0 overflow-hidden rounded-2xl">
          <div className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500 to-purple-600 opacity-5" />
            <DialogHeader className="relative px-6 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800">
              <DialogTitle className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-400 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/25">
                  <ShieldCheck className="h-5 w-5 text-white" />
                </div>
                <div>
                  <span className="text-base font-bold">Назначить роль</span>
                  <p className="text-xs text-gray-400 font-normal mt-0.5">
                    Выбрано: <strong className="text-gray-600 dark:text-gray-300">{selectedArr.length}</strong> пользователей
                  </p>
                </div>
              </DialogTitle>
            </DialogHeader>
          </div>

          <div className="px-6 py-5">
            <Select
              value={assignRoleId ? String(assignRoleId) : ''}
              onValueChange={v => setAssignRoleId(v ? Number(v) : null)}
            >
              <SelectTrigger className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 shadow-sm">
                <SelectValue placeholder="Выберите роль..." />
              </SelectTrigger>
              <SelectContent position="popper">
                {(roles ?? []).filter(r => r.is_active).map((r: Role) => (
                  <SelectItem key={r.id} value={String(r.id)}>{r.name_ru}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex gap-3 bg-gray-50/50 dark:bg-gray-800/30">
            <button
              onClick={() => setAssignOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-sm text-gray-600 hover:bg-white dark:hover:bg-gray-700 active:scale-[0.97] transition-all duration-200"
            >
              Отмена
            </button>
            <button
              onClick={() => assignRoleId && assignRoleMutation.mutate({ ids: selectedArr, roleId: assignRoleId })}
              disabled={!assignRoleId || assignRoleMutation.isPending}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm font-semibold shadow-lg shadow-violet-500/25 disabled:opacity-60 active:scale-[0.97] transition-all duration-200"
            >
              {assignRoleMutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ...
                </span>
              ) : 'Назначить'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Points Dialog ── */}
      <Dialog open={pointsOpen} onOpenChange={setPointsOpen}>
        <DialogContent className="max-w-sm p-0 gap-0 overflow-hidden rounded-2xl">
          <div className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500 to-orange-600 opacity-5" />
            <DialogHeader className="relative px-6 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800">
              <DialogTitle className="flex items-center gap-3">
                <div className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center shadow-lg',
                  pointsMode === 'add'
                    ? 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-amber-500/25'
                    : 'bg-gradient-to-br from-red-400 to-rose-500 shadow-red-500/25'
                )}>
                  {pointsMode === 'add' ? (
                    <Plus className="h-5 w-5 text-white" />
                  ) : (
                    <Minus className="h-5 w-5 text-white" />
                  )}
                </div>
                <div>
                  <span className="text-base font-bold">{pointsMode === 'add' ? 'Начислить баллы' : 'Списать баллы'}</span>
                  <p className="text-xs text-gray-400 font-normal mt-0.5">
                    {editUser ? getDisplayName(editUser) : ''}
                  </p>
                </div>
              </DialogTitle>
            </DialogHeader>
          </div>

          <div className="space-y-4 px-6 py-5">
            <FormField label="Количество баллов" icon={Star} required>
              <Input
                type="number"
                value={pointsAmount}
                onChange={e => setPointsAmount(e.target.value.replace(/\D/g, ''))}
                placeholder="0"
                className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-amber-400/30 shadow-sm tabular-nums text-lg"
              />
            </FormField>
            <FormField label={pointsMode === 'add' ? 'Причина начисления' : 'Причина списания'} icon={Briefcase} required>
              <Input
                value={pointsReason}
                onChange={e => setPointsReason(e.target.value)}
                placeholder={pointsMode === 'add' ? 'Например: За успешное прохождение курса' : 'Например: Возврат за некачественную работу'}
                className="h-11 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 focus-visible:ring-2 focus-visible:ring-amber-400/30 shadow-sm"
              />
            </FormField>
          </div>

          <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex gap-3 bg-gray-50/50 dark:bg-gray-800/30">
            <button
              onClick={() => { setPointsOpen(false); setPointsAmount(''); setPointsReason('') }}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-sm text-gray-600 hover:bg-white dark:hover:bg-gray-700 active:scale-[0.97] transition-all duration-200"
            >
              Отмена
            </button>
            <button
              onClick={() => {
                const amount = Number(pointsAmount)
                if (!amount || amount <= 0) {
                  toast.error('Введите количество баллов больше 0')
                  return
                }
                if (!pointsReason.trim()) {
                  toast.error('Укажите причину')
                  return
                }
                if (!editUser) return
                if (pointsMode === 'add') {
                  awardPointsMutation.mutate({ userId: editUser.id, points: amount, description: pointsReason.trim() })
                } else {
                  adjustPointsMutation.mutate({ userId: editUser.id, points: -amount, reason: pointsReason.trim() })
                }
              }}
              disabled={awardPointsMutation.isPending || adjustPointsMutation.isPending}
              className={cn(
                'flex-1 py-2.5 rounded-xl text-white text-sm font-semibold shadow-lg transition-all duration-200 disabled:opacity-60 active:scale-[0.97]',
                pointsMode === 'add'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/25 hover:shadow-amber-500/40 hover:from-amber-600 hover:to-orange-700'
                  : 'bg-gradient-to-r from-red-500 to-rose-600 shadow-red-500/25 hover:shadow-red-500/40 hover:from-red-600 hover:to-rose-700'
              )}
            >
              {(awardPointsMutation.isPending || adjustPointsMutation.isPending) ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  {pointsMode === 'add' ? 'Начисление...' : 'Списание...'}
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Star className="h-4 w-4" />
                  {pointsMode === 'add' ? 'Начислить' : 'Списать'}
                </span>
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Helper components ──────────────────────────────────────

function FormField({ label, icon: Icon, children, required }: {
  label: string; icon?: React.ElementType; children: React.ReactNode; required?: boolean
}) {
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
        {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  )
}

function FilterChip({ label, onRemove, color }: { label: string; onRemove: () => void; color: string }) {
  const colorMap: Record<string, string> = {
    sky:     'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/20 dark:text-sky-400 dark:border-sky-800',
    amber:   'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
    violet:  'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-800',
  }
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg border font-medium',
      colorMap[color] ?? colorMap.sky,
    )}>
      {label}
      <button
        onClick={onRemove}
        className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  )
}

function BulkButton({ onClick, disabled, icon: Icon, label, variant, extra }: {
  onClick: () => void; disabled?: boolean; icon: React.ElementType; label: string; variant: string; extra?: React.ReactNode
}) {
  const styles: Record<string, string> = {
    emerald:     'border-emerald-300 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:text-emerald-400',
    red:         'border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400',
    violet:      'border-violet-200 text-violet-600 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-400',
    destructive: 'border-transparent bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-500/20',
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border text-xs font-medium transition-all duration-200 disabled:opacity-50 active:scale-95',
        styles[variant] ?? styles.emerald,
      )}
    >
      <Icon className="h-3.5 w-3.5" /> {label} {extra}
    </button>
  )
}
