'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRoles, useCreateRole, useUpdateRole, useDeleteRole } from '@/lib/hooks/useRoles'
import { RoleCreate } from '@/lib/types/role'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  Shield, Plus, Search, Users, Crown, UserCog, UserCheck,
  Loader2, Trash2, ToggleLeft, ToggleRight, Key, Lock,
  ShieldCheck, ShieldAlert, AlertTriangle, X
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

/* ───── animated counter ───── */
function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!target) { setV(0); return }
    let start = 0
    const step = Math.ceil(target / (ms / 16))
    const id = setInterval(() => { start += step; if (start >= target) { setV(target); clearInterval(id) } else setV(start) }, 16)
    return () => clearInterval(id)
  }, [target, ms])
  return v
}

/* ───── stagger wrapper ───── */
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t) }, [delay])
  return <div className={cn('transition-all duration-500', show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4', className)}>{children}</div>
}

/* ───── filter pill ───── */
function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn(
      'px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-300',
      active ? 'bg-violet-600 text-white shadow-lg shadow-violet-200 scale-105' : 'bg-white text-gray-500 hover:bg-violet-50 border border-gray-200'
    )}>{children}</button>
  )
}

const ROLE_TYPE_LABELS: Record<string, string> = {
  employee: 'Сотрудник',
  manager: 'Менеджер',
  admin: 'Администратор',
}

const ROLE_TYPE_CONFIG: Record<string, { icon: typeof Shield; color: string; bg: string }> = {
  admin: { icon: Crown, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  manager: { icon: UserCog, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
  employee: { icon: UserCheck, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
}

type FilterType = 'all' | 'active' | 'inactive'

export default function AdminRolesPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')
  const [showCreate, setShowCreate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null)
  const [form, setForm] = useState<Partial<RoleCreate>>({ role_type: 'employee', permissions: [] })
  const [permInput, setPermInput] = useState('')

  const { data: roles, isLoading } = useRoles({ active_only: false })
  const createMut = useCreateRole()
  const updateMut = useUpdateRole()
  const deleteMut = useDeleteRole()

  const allRoles = roles ?? []
  const activeCount = allRoles.filter(r => r.is_active).length
  const inactiveCount = allRoles.length - activeCount
  const typeCount = new Set(allRoles.map(r => r.role_type)).size

  const filtered = allRoles
    .filter(r => {
      if (filter === 'active') return r.is_active
      if (filter === 'inactive') return !r.is_active
      return true
    })
    .filter(r => !search || r.name_ru.toLowerCase().includes(search.toLowerCase()) || r.code.toLowerCase().includes(search.toLowerCase()))

  const cTotal = useCountUp(allRoles.length)
  const cActive = useCountUp(activeCount)
  const cTypes = useCountUp(typeCount)

  const handleCreate = async () => {
    if (!form.code || !form.name_ru || !form.name_tj) return toast.error('Заполните обязательные поля')
    try {
      await createMut.mutateAsync(form as RoleCreate)
      toast.success('Роль создана')
      setShowCreate(false)
      setForm({ role_type: 'employee', permissions: [] })
      setPermInput('')
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const addPermission = () => {
    const perm = permInput.trim()
    if (!perm) return
    if ((form.permissions ?? []).includes(perm)) { toast.error('Уже добавлено'); return }
    setForm(f => ({ ...f, permissions: [...(f.permissions ?? []), perm] }))
    setPermInput('')
  }

  const removePermission = (idx: number) => {
    setForm(f => ({ ...f, permissions: (f.permissions ?? []).filter((_, i) => i !== idx) }))
  }

  const toggleActive = async (id: number, isActive: boolean) => {
    try {
      await updateMut.mutateAsync({ id, data: { is_active: !isActive } })
      toast.success(isActive ? 'Роль деактивирована' : 'Роль активирована')
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMut.mutateAsync(deleteTarget.id)
      toast.success('Роль удалена')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  return (
    <div className="space-y-6">
      {/* ═══ Hero Banner ═══ */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 p-8 text-white">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-purple-400/15 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-indigo-400/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Shield className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Роли и разрешения</h1>
                <p className="text-white/70 text-sm">Управление ролями, типами и правами доступа</p>
              </div>
            </div>
          </div>
          <Button
            onClick={() => setShowCreate(true)}
            className="bg-white/20 backdrop-blur-sm hover:bg-white/30 border border-white/20 text-white shadow-lg"
          >
            <Plus className="h-4 w-4 mr-2" /> Создать роль
          </Button>
        </div>

        {/* KPI row */}
        <div className="relative grid grid-cols-3 gap-4 mt-6">
          {[
            { label: 'Всего ролей', value: cTotal, icon: Shield },
            { label: 'Активных', value: cActive, icon: ShieldCheck },
            { label: 'Типов', value: cTypes, icon: Key },
          ].map((s, i) => (
            <FadeIn key={s.label} delay={i * 100}>
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
                <s.icon className="h-5 w-5 text-white/60 mb-1" />
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-white/60">{s.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>

      {/* ═══ Search & Filters ═══ */}
      <FadeIn delay={200}>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Поиск по названию или коду..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 rounded-xl border-gray-200"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <FilterPill active={filter === 'all'} onClick={() => setFilter('all')}>Все ({allRoles.length})</FilterPill>
            <FilterPill active={filter === 'active'} onClick={() => setFilter('active')}>Активные ({activeCount})</FilterPill>
            <FilterPill active={filter === 'inactive'} onClick={() => setFilter('inactive')}>Неактивные ({inactiveCount})</FilterPill>
          </div>
        </div>
      </FadeIn>

      {/* ═══ Roles List ═══ */}
      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : filtered.length === 0 ? (
        <FadeIn delay={200}>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-violet-50 flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8 text-violet-300" />
              </div>
              <p className="text-gray-400 font-medium">Роли не найдены</p>
              <p className="text-xs text-gray-300 mt-1">Попробуйте изменить фильтры</p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {filtered.map((role, idx) => {
            const cfg = ROLE_TYPE_CONFIG[role.role_type] ?? ROLE_TYPE_CONFIG.employee
            const TypeIcon = cfg.icon
            return (
              <FadeIn key={role.id} delay={150 + idx * 60}>
                <Card className={cn(
                  'group rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5',
                  'border-l-4',
                  role.is_active
                    ? 'border-l-violet-500 hover:shadow-violet-100'
                    : 'border-l-gray-300 hover:shadow-gray-100'
                )}>
                  <CardContent className="p-5 flex items-center gap-4">
                    {/* Icon */}
                    <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110', cfg.bg)}>
                      <TypeIcon className={cn('h-6 w-6', cfg.color)} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm truncate">{role.name_ru}</p>
                        <Badge variant="outline" className="text-[10px] font-mono bg-gray-50 border-gray-200">{role.code}</Badge>
                      </div>
                      <div className="flex gap-2 mt-1.5 flex-wrap">
                        <Badge className={cn(
                          'text-[10px] font-medium',
                          role.is_active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-150'
                        )} variant="outline">
                          {role.is_active ? 'Активна' : 'Неактивна'}
                        </Badge>
                        <Badge className={cn(
                          'text-[10px] font-medium',
                          role.role_type === 'admin' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          role.role_type === 'manager' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                          'bg-emerald-50 text-emerald-700 border-emerald-200'
                        )} variant="outline">
                          {ROLE_TYPE_LABELS[role.role_type] ?? role.role_type}
                        </Badge>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleActive(role.id, role.is_active)}
                        disabled={updateMut.isPending}
                        className={cn(
                          'text-xs rounded-xl h-9 px-3',
                          role.is_active ? 'hover:bg-amber-50 hover:text-amber-700' : 'hover:bg-emerald-50 hover:text-emerald-700'
                        )}
                      >
                        {updateMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : role.is_active ? (
                          <><ToggleRight className="h-4 w-4 mr-1" /> Деактивировать</>
                        ) : (
                          <><ToggleLeft className="h-4 w-4 mr-1" /> Активировать</>
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget({ id: role.id, name: role.name_ru })}
                        className="text-xs rounded-xl h-9 px-3 hover:bg-red-50 hover:text-red-600"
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

      {/* ═══ Create Dialog ═══ */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Plus className="h-5 w-5" />
                </div>
                Новая роль
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Код *</label>
              <Input
                value={form.code ?? ''}
                onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                placeholder="manager"
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Название (RU) *</label>
                <Input
                  value={form.name_ru ?? ''}
                  onChange={e => setForm(f => ({ ...f, name_ru: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Название (TJ) *</label>
                <Input
                  value={form.name_tj ?? ''}
                  onChange={e => setForm(f => ({ ...f, name_tj: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Тип роли</label>
              <Select value={form.role_type ?? 'employee'} onValueChange={v => setForm(f => ({ ...f, role_type: v }))}>
                <SelectTrigger className="mt-1 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">
                    <div className="flex items-center gap-2"><UserCheck className="h-4 w-4 text-emerald-500" /> Сотрудник</div>
                  </SelectItem>
                  <SelectItem value="manager">
                    <div className="flex items-center gap-2"><UserCog className="h-4 w-4 text-blue-500" /> Менеджер</div>
                  </SelectItem>
                  <SelectItem value="admin">
                    <div className="flex items-center gap-2"><Crown className="h-4 w-4 text-amber-500" /> Администратор</div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Описание</label>
              <Textarea
                value={form.description_ru ?? ''}
                onChange={e => setForm(f => ({ ...f, description_ru: e.target.value }))}
                rows={2}
                className="mt-1 rounded-xl resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" /> Разрешения
              </label>
              <div className="flex gap-2 mt-1">
                <Input
                  value={permInput}
                  onChange={e => setPermInput(e.target.value)}
                  placeholder="courses.view"
                  className="rounded-xl font-mono text-sm"
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addPermission())}
                />
                <Button variant="outline" onClick={addPermission} size="sm" className="rounded-xl px-3">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {(form.permissions ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(form.permissions ?? []).map((p, i) => (
                    <Badge
                      key={i}
                      variant="secondary"
                      className="cursor-pointer hover:bg-red-50 hover:text-red-600 transition-colors rounded-lg font-mono text-xs py-1 pr-1.5"
                      onClick={() => removePermission(i)}
                    >
                      {p}
                      <X className="h-3 w-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button variant="outline" onClick={() => setShowCreate(false)} className="rounded-xl">Отмена</Button>
            <Button
              onClick={handleCreate}
              disabled={createMut.isPending}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700"
            >
              {createMut.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              {createMut.isPending ? 'Создание...' : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══ Delete Confirm Dialog ═══ */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent className="max-w-sm rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-red-500 via-rose-500 to-red-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                Удаление роли
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6">
            <p className="text-sm text-gray-600">
              Вы уверены, что хотите удалить роль <strong className="text-gray-900">{deleteTarget?.name}</strong>? Это действие нельзя отменить.
            </p>
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} className="rounded-xl">Отмена</Button>
            <Button
              onClick={handleDelete}
              disabled={deleteMut.isPending}
              className="rounded-xl bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white"
            >
              {deleteMut.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
              {deleteMut.isPending ? 'Удаление...' : 'Удалить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
