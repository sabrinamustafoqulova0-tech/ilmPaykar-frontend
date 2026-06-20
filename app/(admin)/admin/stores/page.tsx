'use client'

import { useState, useEffect, useRef } from 'react'
import { useStores, useCreateStore, useUpdateStore, useDeleteStore } from '@/lib/hooks/useStores'
import { StoreCreate } from '@/lib/types/store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import {
  Building2, Plus, Search, MapPin, Loader2, Trash2,
  CheckCircle, XCircle, Hash, Globe, Power,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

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

/* ── Status Filter Pill ── */
function FilterPill({ label, count, active, onClick }: { label: string; count?: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
        active
          ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-500/20'
          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700',
      )}
    >
      {label}{count !== undefined && ` (${count})`}
    </button>
  )
}

export default function AdminStoresPage() {
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; name: string } | null>(null)
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [form, setForm] = useState<Partial<StoreCreate>>({})

  const { data: stores, isLoading } = useStores()
  const createMut = useCreateStore()
  const updateMut = useUpdateStore()
  const deleteMut = useDeleteStore()

  const allStores = stores ?? []
  const activeCount = allStores.filter(s => s.is_active).length
  const inactiveCount = allStores.filter(s => !s.is_active).length

  const filtered = allStores.filter(s => {
    if (search && !s.name_ru.toLowerCase().includes(search.toLowerCase()) && !s.code.toLowerCase().includes(search.toLowerCase())) return false
    if (statusFilter === 'active' && !s.is_active) return false
    if (statusFilter === 'inactive' && s.is_active) return false
    return true
  })

  const cTotal = useCountUp(allStores.length)
  const cActive = useCountUp(activeCount)
  const cInactive = useCountUp(inactiveCount)

  const handleCreate = async () => {
    if (!form.code || !form.name_ru || !form.name_tj) return toast.error('Заполните обязательные поля')
    try {
      await createMut.mutateAsync(form as StoreCreate)
      toast.success('Подразделение создано')
      setShowCreate(false)
      setForm({})
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const toggleActive = async (id: number, isActive: boolean) => {
    try {
      await updateMut.mutateAsync({ id, data: { is_active: !isActive } })
      toast.success(isActive ? 'Деактивировано' : 'Активировано')
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    try {
      await deleteMut.mutateAsync(deleteConfirm.id)
      toast.success('Подразделение удалено')
      setDeleteConfirm(null)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка удаления') }
  }

  return (
    <div className="space-y-6">
      {/* ── Hero Banner ── */}
      <FadeIn>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 via-cyan-600 to-blue-700 p-8 text-white">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/10 rounded-full blur-xl animate-pulse [animation-delay:1s]" />
          <div className="absolute top-1/2 right-1/4 w-20 h-20 bg-white/5 rounded-full blur-lg animate-pulse [animation-delay:0.5s]" />

          <div className="relative flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Building2 className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Подразделения</h1>
                  <p className="text-white/70 text-sm">Управление магазинами и подразделениями</p>
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-6">
              <div className="text-center">
                <p className="text-3xl font-bold">{cTotal}</p>
                <p className="text-white/60 text-xs">Всего</p>
              </div>
              <div className="w-px h-10 bg-white/20" />
              <div className="text-center">
                <p className="text-3xl font-bold text-green-300">{cActive}</p>
                <p className="text-white/60 text-xs">Активных</p>
              </div>
              <div className="w-px h-10 bg-white/20" />
              <div className="text-center">
                <p className="text-3xl font-bold text-red-300">{cInactive}</p>
                <p className="text-white/60 text-xs">Неактивных</p>
              </div>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* ── KPI Cards (mobile) ── */}
      <div className="grid grid-cols-3 gap-3 md:hidden">
        {[
          { label: 'Всего', value: cTotal, icon: Building2, color: 'text-cyan-500', bg: 'bg-cyan-50 dark:bg-cyan-900/20', stripe: 'from-cyan-500 to-teal-400' },
          { label: 'Активных', value: cActive, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20', stripe: 'from-green-500 to-emerald-400' },
          { label: 'Неактивных', value: cInactive, icon: XCircle, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', stripe: 'from-red-500 to-rose-400' },
        ].map((s, i) => (
          <FadeIn key={s.label} delay={100 + i * 60}>
            <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
              <div className={cn('h-1 bg-gradient-to-r', s.stripe)} />
              <CardContent className="p-3 flex items-center gap-2">
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', s.bg)}>
                  <s.icon className={cn('h-4 w-4', s.color)} />
                </div>
                <div>
                  <p className="text-lg font-bold">{s.value}</p>
                  <p className="text-[9px] text-gray-400">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          </FadeIn>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <FadeIn delay={200}>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Поиск по названию или коду..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl h-10" />
          </div>
          <div className="flex gap-2 items-center">
            <FilterPill label="Все" count={allStores.length} active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} />
            <FilterPill label="Активные" count={activeCount} active={statusFilter === 'active'} onClick={() => setStatusFilter('active')} />
            <FilterPill label="Неактивные" count={inactiveCount} active={statusFilter === 'inactive'} onClick={() => setStatusFilter('inactive')} />
          </div>
          <Button onClick={() => setShowCreate(true)} className="bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 rounded-xl h-10 shadow-lg shadow-teal-500/20 hover:shadow-teal-500/30 transition-all">
            <Plus className="h-4 w-4 mr-1.5" /> Создать
          </Button>
        </div>
      </FadeIn>

      {/* ── Stores List ── */}
      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : filtered.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-3xl border-0 shadow-sm">
            <CardContent className="py-20 text-center">
              <div className="w-24 h-24 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 flex items-center justify-center">
                <Building2 className="h-12 w-12 text-teal-300" />
              </div>
              <p className="text-gray-500 font-semibold text-lg">Подразделения не найдены</p>
              <p className="text-gray-400 text-sm mt-1">Создайте новое подразделение или измените фильтры</p>
              <Button onClick={() => setShowCreate(true)} className="mt-6 bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 rounded-xl shadow-lg shadow-teal-500/20">
                <Plus className="h-4 w-4 mr-1.5" /> Создать подразделение
              </Button>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-2">
          {filtered.map((store, i) => (
            <FadeIn key={store.id} delay={100 + i * 30}>
              <Card className="group rounded-2xl border-0 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
                <div className={cn('h-1 bg-gradient-to-r', store.is_active ? 'from-teal-500 via-cyan-500 to-blue-500' : 'from-gray-300 to-gray-400')} />
                <CardContent className="p-5 flex items-center gap-4">
                  <div className={cn(
                    'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0',
                    store.is_active
                      ? 'bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20'
                      : 'bg-gray-50 dark:bg-gray-800'
                  )}>
                    <Building2 className={cn('h-5 w-5', store.is_active ? 'text-teal-600' : 'text-gray-400')} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-sm truncate group-hover:text-teal-600 transition-colors">{store.name_ru}</p>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 font-mono font-medium flex items-center gap-1">
                        <Hash className="h-3 w-3" />{store.code}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {store.is_active ? (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-green-50 text-green-600 dark:bg-green-900/20 font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> Активен
                        </span>
                      ) : (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-400" /> Неактивен
                        </span>
                      )}
                      {store.city && (
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <MapPin className="h-3 w-3" />{store.city}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="outline"
                      size="sm"
                      className={cn(
                        'rounded-xl h-8 text-xs',
                        store.is_active
                          ? 'text-amber-600 border-amber-200 hover:bg-amber-50 dark:border-amber-800 dark:hover:bg-amber-900/20'
                          : 'text-green-600 border-green-200 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-900/20'
                      )}
                      onClick={() => toggleActive(store.id, store.is_active)}
                      disabled={updateMut.isPending}
                    >
                      {updateMut.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Power className="h-3 w-3 mr-1" />}
                      {store.is_active ? 'Деактивировать' : 'Активировать'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                      onClick={() => setDeleteConfirm({ id: store.id, name: store.name_ru })}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          ))}
        </div>
      )}

      {/* ── Create Dialog ── */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-teal-500 to-cyan-600 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Building2 className="h-5 w-5" />
                </div>
                Новое подразделение
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="px-6 py-5 space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Код *</label>
              <Input value={form.code ?? ''} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="STORE-001" className="rounded-xl mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Название (RU) *</label>
              <Input value={form.name_ru ?? ''} onChange={e => setForm(f => ({ ...f, name_ru: e.target.value }))} className="rounded-xl mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Название (TJ) *</label>
              <Input value={form.name_tj ?? ''} onChange={e => setForm(f => ({ ...f, name_tj: e.target.value }))} className="rounded-xl mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Город</label>
                <Input value={form.city ?? ''} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className="rounded-xl mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Регион</label>
                <Input value={form.region ?? ''} onChange={e => setForm(f => ({ ...f, region: e.target.value }))} className="rounded-xl mt-1" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Адрес</label>
              <Input value={form.address ?? ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className="rounded-xl mt-1" />
            </div>
          </div>
          <DialogFooter className="px-6 pb-5">
            <Button variant="outline" onClick={() => setShowCreate(false)} className="rounded-xl">Отмена</Button>
            <Button onClick={handleCreate} disabled={createMut.isPending} className="bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 rounded-xl shadow-lg shadow-teal-500/20">
              {createMut.isPending ? (
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Создание...</span>
              ) : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Dialog ── */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-red-500 to-rose-600 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Trash2 className="h-5 w-5" />
                </div>
                Удалить подразделение?
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="px-6 py-5">
            <p className="text-sm text-gray-500">
              Подразделение <strong className="text-gray-700 dark:text-gray-200">{deleteConfirm?.name}</strong> будет удалено безвозвратно.
            </p>
          </div>
          <DialogFooter className="px-6 pb-5">
            <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="rounded-xl">Отмена</Button>
            <Button variant="destructive" disabled={deleteMut.isPending} onClick={handleDelete} className="rounded-xl">
              {deleteMut.isPending ? (
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Удаление...</span>
              ) : 'Удалить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
