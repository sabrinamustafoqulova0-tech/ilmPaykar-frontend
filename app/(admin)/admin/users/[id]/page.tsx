'use client'

import { use, useState } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { usersApi } from '@/lib/api/users'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/utils/format'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Pencil, X, Check,
  UserCheck, UserX, Phone, Calendar,
  Store, ShieldCheck, User as UserIcon, Hash, Star,
} from 'lucide-react'
import {
  Select, SelectContent, SelectItem, SelectTrigger,
} from '@/components/ui/select'

const ROLE_LABELS: Record<string, string> = {
  learner:     'Сотрудник',
  sys_admin:   'Системный администратор',
  ld_admin:    'Администратор обучения',
  hr_admin:    'HR администратор',
  store_admin: 'Администратор магазина',
  director:    'Директор',
}

const ROLE_COLORS: Record<string, string> = {
  learner:     'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
  sys_admin:   'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  ld_admin:    'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
  hr_admin:    'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  store_admin: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  director:    'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

export default function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const qc = useQueryClient()

  const [editing, setEditing] = useState(false)
  const [formName, setFormName] = useState('')
  const [formRoleId, setFormRoleId] = useState<string>('__none__')
  const [formStoreId, setFormStoreId] = useState<string>('__none__')
  const [formPosition, setFormPosition] = useState('')

  const { data: user, isLoading } = useQuery({
    queryKey: ['user', id],
    queryFn: () => usersApi.get(Number(id)),
  })

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: usersApi.roles,
  })

  const { data: stores } = useQuery({
    queryKey: ['stores'],
    queryFn: usersApi.stores,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['user', id] })

  const updateMutation = useMutation({
    mutationFn: (data: Parameters<typeof usersApi.update>[1]) =>
      usersApi.update(Number(id), data),
    onSuccess: () => {
      toast.success('Данные сохранены')
      invalidate()
      setEditing(false)
    },
    onError: () => toast.error('Ошибка сохранения'),
  })

  const activateMutation = useMutation({
    mutationFn: () => usersApi.bulkActivate([Number(id)]),
    onSuccess: r => { toast.success(r.message); invalidate() },
    onError: () => toast.error('Ошибка'),
  })

  const deactivateMutation = useMutation({
    mutationFn: () => usersApi.bulkDeactivate([Number(id)]),
    onSuccess: r => { toast.success(r.message); invalidate() },
    onError: () => toast.error('Ошибка'),
  })

  const startEdit = () => {
    if (!user) return
    setFormName(user.full_name_ru ?? '')
    setFormRoleId('__none__')
    setFormStoreId(user.store_id ? String(user.store_id) : '__none__')
    setFormPosition(user.position ?? '')
    setEditing(true)
  }

  const handleSave = () => {
    const payload: Parameters<typeof usersApi.update>[1] = {}
    if (formName && formName !== user?.full_name_ru) payload.full_name = formName
    if (formRoleId !== '__none__') payload.role_id = Number(formRoleId)
    const currentStoreStr = user?.store_id ? String(user.store_id) : '__none__'
    if (formStoreId !== currentStoreStr) {
      payload.store_id = formStoreId !== '__none__' ? Number(formStoreId) : null
    }
    if (formPosition && formPosition !== (user?.position ?? '')) payload.position = formPosition
    if (Object.keys(payload).length === 0) { setEditing(false); return }
    updateMutation.mutate(payload)
  }

  const getStoreName = (storeId: string) => {
    if (!storeId || storeId === '__none__') return 'Без магазина'
    return stores?.find(s => String(s.id) === storeId)?.name_ru ?? user?.store_name ?? storeId
  }

  const getRoleName = (roleId: string) => {
    if (!roleId || roleId === '__none__') return `Текущая: ${ROLE_LABELS[user?.system_role ?? ''] ?? user?.system_role ?? '—'}`
    return roles?.find(r => String(r.id) === roleId)?.name_ru ?? roleId
  }

  // ── Loading skeleton ──
  if (isLoading) {
    return (
      <div className="space-y-5 max-w-3xl">
        <div className="flex items-center gap-4">
          <Skeleton className="w-10 h-10 rounded-xl" />
          <Skeleton className="h-7 w-56" />
        </div>
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    )
  }

  if (!user) return (
    <div className="flex items-center gap-3 text-gray-400 py-8">
      <UserIcon className="h-5 w-5" /> Пользователь не найден
    </div>
  )

  const initials = (user.full_name_ru ?? user.full_name ?? user.phone ?? '?')
    .split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="space-y-6 max-w-3xl">

      {/* ── Back + title + actions ── */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-gray-400"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Профиль пользователя</h1>
        <div className="ml-auto flex gap-2">
          {!editing ? (
            <button
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-600 text-sm font-medium text-gray-600 dark:text-gray-300 hover:border-emerald-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all duration-200"
            >
              <Pencil className="h-3.5 w-3.5" />
              Редактировать
            </button>
          ) : (
            <>
              <button
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-600 text-sm font-medium text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200"
              >
                <X className="h-3.5 w-3.5" />
                Отмена
              </button>
              <button
                onClick={handleSave}
                disabled={updateMutation.isPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold shadow-sm shadow-emerald-500/30 hover:from-emerald-600 hover:to-green-700 disabled:opacity-60 transition-all duration-200"
              >
                <Check className="h-3.5 w-3.5" />
                {updateMutation.isPending ? 'Сохранение...' : 'Сохранить'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Profile card ── */}
      <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 p-6 shadow-sm">
        <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-br from-emerald-500/8 to-teal-500/4 dark:from-emerald-900/20 dark:to-teal-900/10 pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row gap-5 items-start">
          <Avatar className="h-20 w-20 ring-4 ring-white dark:ring-gray-800 shadow-lg">
            <AvatarImage src={user.avatar_url ?? undefined} />
            <AvatarFallback className="text-2xl bg-gradient-to-br from-emerald-400 to-green-500 text-white font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            {editing ? (
              <Input
                value={formName}
                onChange={e => setFormName(e.target.value)}
                className="text-xl font-bold h-auto py-1.5 mb-2 border-emerald-300 focus-visible:ring-emerald-400/30"
              />
            ) : (
              <h2 className="text-xl font-bold text-gray-900 dark:text-white truncate">
                {user.full_name_ru ?? user.full_name ?? user.phone}
              </h2>
            )}
            {user.full_name_tj && !editing && (
              <p className="text-gray-400 text-sm mt-0.5">{user.full_name_tj}</p>
            )}
            {user.position && !editing && (
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">{user.position}</p>
            )}

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className={cn(
                'text-xs px-2.5 py-1 rounded-full font-medium',
                ROLE_COLORS[user.system_role] ?? 'bg-gray-100 text-gray-600',
              )}>
                {ROLE_LABELS[user.system_role] ?? user.system_role}
              </span>

              <button
                onClick={() => user.is_active ? deactivateMutation.mutate() : activateMutation.mutate()}
                disabled={activateMutation.isPending || deactivateMutation.isPending}
                className={cn(
                  'inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium transition-all duration-200',
                  'cursor-pointer hover:opacity-80 active:scale-95 disabled:opacity-50',
                  user.is_active
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
                )}
                title={user.is_active ? 'Нажмите, чтобы деактивировать' : 'Нажмите, чтобы активировать'}
              >
                {user.is_active
                  ? <><UserCheck className="h-3 w-3" /> Активен</>
                  : <><UserX className="h-3 w-3" /> Неактивен</>
                }
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Details / Edit form ── */}
      <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
          <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full" />
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            {editing ? 'Редактирование' : 'Информация'}
          </h3>
        </div>

        {editing ? (
          /* ── Edit form ── */
          <div className="p-6 space-y-5">
            <Field label="Роль">
              <Select value={formRoleId} onValueChange={setFormRoleId}>
                <SelectTrigger className="h-10 border-gray-200 dark:border-gray-600 focus:ring-emerald-400/30 rounded-xl">
                  <span className="flex-1 text-left text-sm truncate text-gray-700 dark:text-gray-300">
                    {getRoleName(formRoleId)}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— не менять —</SelectItem>
                  {(roles ?? []).filter(r => r.is_active).map(r => (
                    <SelectItem key={r.id} value={String(r.id)}>{r.name_ru}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field label="Магазин">
              <Select value={formStoreId} onValueChange={setFormStoreId}>
                <SelectTrigger className="h-10 border-gray-200 dark:border-gray-600 focus:ring-emerald-400/30 rounded-xl">
                  <span className="flex-1 text-left text-sm truncate text-gray-700 dark:text-gray-300">
                    {getStoreName(formStoreId)}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Без магазина</SelectItem>
                  {(stores ?? []).filter(s => s.is_active).map(s => (
                    <SelectItem key={s.id} value={String(s.id)}>{s.name_ru}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field label="Должность">
              <Input
                placeholder="Например: Старший менеджер"
                value={formPosition}
                onChange={e => setFormPosition(e.target.value)}
                className="h-10 border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30 rounded-xl"
              />
            </Field>
          </div>
        ) : (
          /* ── View details ── */
          <dl className="divide-y divide-gray-50 dark:divide-gray-700/50">
            {[
              { icon: Hash,        label: 'ID',               value: String(user.id) },
              { icon: Phone,       label: 'Телефон',          value: user.phone },
              { icon: ShieldCheck, label: 'Роль',             value: ROLE_LABELS[user.system_role] ?? user.system_role },
              { icon: Store,       label: 'Магазин',          value: user.store_name ?? '—' },
              { icon: Calendar,    label: 'Дата регистрации', value: formatDate(user.created_at) },
              { icon: Star,        label: 'Баллы',            value: String(user.points ?? '—') },
              { icon: UserIcon,    label: 'Уровень',          value: String(user.level ?? '—') },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center justify-between px-6 py-3.5 hover:bg-emerald-50/40 dark:hover:bg-emerald-900/10 transition-colors">
                <dt className="flex items-center gap-2.5 text-sm text-gray-500 dark:text-gray-400">
                  <Icon className="h-4 w-4 flex-shrink-0 text-emerald-500/70" />
                  {label}
                </dt>
                <dd className="font-medium text-sm text-gray-800 dark:text-gray-200">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
        {label}
      </label>
      {children}
    </div>
  )
}
