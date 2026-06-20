'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import {
  useAdminGiftOrders,
  useApproveGiftOrder,
  useDeliverGiftOrder,
  useGiftAdminStats,
  useReadyGiftOrder,
  useRejectGiftOrder,
} from '@/lib/hooks/useGiftShop'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/utils/format'
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  Mail,
  MapPin,
  Package,
  Phone,
  Search,
  ShoppingCart,
  Truck,
  UserRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

const PAGE_SIZE = 20

const ORDER_STATUS_LABELS: Record<string, string> = {
  created: 'Новый',
  approved: 'Одобрен',
  ready: 'Готов',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
  rejected: 'Отклонён',
}

const ORDER_STATUS_CONFIG: Record<string, { color: string; bg: string; borderColor: string }> = {
  created: { color: 'text-blue-600', bg: 'bg-blue-50', borderColor: 'border-l-blue-400' },
  approved: { color: 'text-emerald-600', bg: 'bg-emerald-50', borderColor: 'border-l-emerald-400' },
  ready: { color: 'text-amber-600', bg: 'bg-amber-50', borderColor: 'border-l-amber-400' },
  delivered: { color: 'text-green-600', bg: 'bg-green-50', borderColor: 'border-l-green-400' },
  cancelled: { color: 'text-gray-600', bg: 'bg-gray-50', borderColor: 'border-l-gray-400' },
  rejected: { color: 'text-red-600', bg: 'bg-red-50', borderColor: 'border-l-red-400' },
}

function useCountUp(target: number, ms = 900) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!target) {
      setValue(0)
      return
    }

    let current = 0
    const step = Math.ceil(target / (ms / 16))
    const id = setInterval(() => {
      current += step
      if (current >= target) {
        setValue(target)
        clearInterval(id)
      } else {
        setValue(current)
      }
    }, 16)

    return () => clearInterval(id)
  }, [target, ms])

  return value
}

function FadeIn({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => setShow(true), delay)
    return () => clearTimeout(timeout)
  }, [delay])

  return (
    <div
      className={cn(
        'transition-all duration-500',
        show ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  )
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300',
        active
          ? 'scale-105 bg-rose-600 text-white shadow-lg shadow-rose-200'
          : 'border border-gray-200 bg-white text-gray-500 hover:bg-rose-50',
      )}
    >
      {children}
    </button>
  )
}

export default function AdminGiftShopOrdersPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [pendingActionKey, setPendingActionKey] = useState<string | null>(null)

  const offset = (page - 1) * PAGE_SIZE
  const { data: stats } = useGiftAdminStats()
  const { data: orders, isLoading } = useAdminGiftOrders({
    status: statusFilter || undefined,
    search: search.trim() || undefined,
    limit: PAGE_SIZE,
    offset,
  })
  const approveMut = useApproveGiftOrder()
  const readyMut = useReadyGiftOrder()
  const deliverMut = useDeliverGiftOrder()
  const rejectMut = useRejectGiftOrder()

  const cTotal = useCountUp(stats?.total_orders ?? 0)
  const cPending = useCountUp(stats?.pending_orders ?? 0)
  const cDelivered = useCountUp(stats?.delivered_orders ?? 0)

  const totalOrders = orders?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(totalOrders / PAGE_SIZE))

  const statusCounts = {
    all: totalOrders,
    created: stats?.orders_by_status?.created ?? 0,
    approved: stats?.orders_by_status?.approved ?? 0,
    ready: stats?.orders_by_status?.ready ?? 0,
    delivered: stats?.orders_by_status?.delivered ?? 0,
  }

  const runOrderAction = async (key: string, action: () => Promise<unknown>, successMessage: string) => {
    setPendingActionKey(key)
    try {
      await action()
      toast.success(successMessage)
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Не удалось обновить заказ')
    } finally {
      setPendingActionKey(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-pink-600 to-red-700 p-8 text-white">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl animate-pulse" />
        <div
          className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-pink-400/15 blur-2xl animate-pulse"
          style={{ animationDelay: '1s' }}
        />
        <div
          className="absolute right-1/3 top-1/2 h-32 w-32 rounded-full bg-red-400/10 blur-2xl animate-pulse"
          style={{ animationDelay: '2s' }}
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <ShoppingCart className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Заказы магазина</h1>
              <p className="text-sm text-white/70">Обработка заявок на товары и управление статусами выдачи</p>
            </div>
          </div>

          <Button
            asChild
            variant="outline"
            className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          >
            <Link href="/admin/gift-shop">
              <ArrowLeft className="h-4 w-4 mr-2" /> Назад к товарам
            </Link>
          </Button>
        </div>

        <div className="relative mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: 'Всего заказов', value: cTotal },
            { label: 'Новых', value: cPending },
            { label: 'Выдано', value: cDelivered },
          ].map((item, index) => (
            <FadeIn key={item.label} delay={index * 100}>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <ShoppingCart className="mb-1 h-5 w-5 text-white/60" />
                <p className="text-2xl font-bold">{item.value}</p>
                <p className="text-xs text-white/60">{item.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>

      <FadeIn delay={150}>
        <div className="space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Поиск по номеру заказа или клиенту..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="pl-9 rounded-xl border-gray-200"
              />
            </div>

            <div className="relative w-full lg:w-[220px]">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <Select
                value={statusFilter || 'all'}
                onValueChange={(value) => {
                  setStatusFilter(value === 'all' ? '' : value)
                  setPage(1)
                }}
              >
                <SelectTrigger className="rounded-xl border-gray-200 pl-9">
                  <SelectValue placeholder="Все статусы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value="created">Новые</SelectItem>
                  <SelectItem value="approved">Одобренные</SelectItem>
                  <SelectItem value="ready">Готовые</SelectItem>
                  <SelectItem value="delivered">Доставленные</SelectItem>
                  <SelectItem value="cancelled">Отменённые</SelectItem>
                  <SelectItem value="rejected">Отклонённые</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <FilterPill active={statusFilter === ''} onClick={() => { setStatusFilter(''); setPage(1) }}>
              Все ({statusCounts.all})
            </FilterPill>
            <FilterPill active={statusFilter === 'created'} onClick={() => { setStatusFilter('created'); setPage(1) }}>
              Новые ({statusCounts.created})
            </FilterPill>
            <FilterPill active={statusFilter === 'approved'} onClick={() => { setStatusFilter('approved'); setPage(1) }}>
              Одобрены ({statusCounts.approved})
            </FilterPill>
            <FilterPill active={statusFilter === 'ready'} onClick={() => { setStatusFilter('ready'); setPage(1) }}>
              Готовы ({statusCounts.ready})
            </FilterPill>
            <FilterPill active={statusFilter === 'delivered'} onClick={() => { setStatusFilter('delivered'); setPage(1) }}>
              Выданы ({statusCounts.delivered})
            </FilterPill>
          </div>
        </div>
      </FadeIn>

      {isLoading ? (
        <div className="space-y-3">
          {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      ) : !orders || orders.items.length === 0 ? (
        <FadeIn delay={250}>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50">
                <ShoppingCart className="h-8 w-8 text-rose-300" />
              </div>
              <p className="font-medium text-gray-400">Заказы не найдены</p>
              <p className="mt-1 text-xs text-gray-300">Измените фильтры или дождитесь новых заявок</p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {orders.items.map((order, index) => {
            const cfg = ORDER_STATUS_CONFIG[order.status] ?? ORDER_STATUS_CONFIG.created
            const approveKey = `approve-${order.id}`
            const readyKey = `ready-${order.id}`
            const deliverKey = `deliver-${order.id}`
            const rejectKey = `reject-${order.id}`

            return (
              <FadeIn key={order.id} delay={120 + index * 50}>
                <Card className={cn('rounded-2xl border-l-4 transition-all duration-300 hover:shadow-md', cfg.borderColor)}>
                  <CardContent className="p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-base font-semibold">#{order.order_number}</p>
                          <Badge className={cn('border-0 text-[10px]', cfg.bg, cfg.color)}>
                            {order.status_display || ORDER_STATUS_LABELS[order.status] || order.status}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] border-gray-200 bg-gray-50">
                            {order.total_points} баллов
                          </Badge>
                          <Badge variant="outline" className="text-[10px] border-gray-200 bg-gray-50">
                            {order.total_items} шт.
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          <span>{formatDate(order.created_at)}</span>
                          {order.user_name ? (
                            <span className="flex items-center gap-1">
                              <UserRound className="h-3.5 w-3.5" />
                              {order.user_name}
                            </span>
                          ) : null}
                          {order.contact_name ? (
                            <span className="flex items-center gap-1">
                              <UserRound className="h-3.5 w-3.5" />
                              {order.contact_name}
                            </span>
                          ) : null}
                          {order.delivery_phone ? (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5" />
                              {order.delivery_phone}
                            </span>
                          ) : null}
                          {order.contact_email ? (
                            <span className="flex items-center gap-1">
                              <Mail className="h-3.5 w-3.5" />
                              {order.contact_email}
                            </span>
                          ) : null}
                        </div>

                        {order.delivery_address ? (
                          <p className="flex items-start gap-1.5 text-xs text-gray-500">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                            <span>{order.delivery_address}</span>
                          </p>
                        ) : null}

                        {order.user_note ? (
                          <p className="text-xs text-gray-400">Комментарий: {order.user_note}</p>
                        ) : null}

                        <div className="grid gap-2 sm:grid-cols-2">
                          {order.items.map((item) => (
                            <div key={item.id} className="flex items-center gap-3 rounded-xl bg-gray-50 px-3 py-2">
                              {item.item_image_url ? (
                                <img src={item.item_image_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
                              ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
                                  <Package className="h-4 w-4 text-gray-400" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{item.item_name_ru}</p>
                                <p className="text-xs text-gray-500">{item.quantity} шт. · {item.total_points} баллов</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 lg:w-[220px] lg:justify-end">
                        {order.status === 'created' ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-xl border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              onClick={() =>
                                runOrderAction(
                                  approveKey,
                                  () => approveMut.mutateAsync({ id: order.id }),
                                  'Заказ одобрен',
                                )
                              }
                              disabled={pendingActionKey !== null}
                            >
                              <Check className="h-4 w-4 mr-1" /> {pendingActionKey === approveKey ? '...' : 'Одобрить'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-xl border-red-200 text-red-700 hover:bg-red-50"
                              onClick={() =>
                                runOrderAction(
                                  rejectKey,
                                  () => rejectMut.mutateAsync({ id: order.id, reason: 'Отклонено администратором' }),
                                  'Заказ отклонён',
                                )
                              }
                              disabled={pendingActionKey !== null}
                            >
                              <X className="h-4 w-4 mr-1" /> {pendingActionKey === rejectKey ? '...' : 'Отклонить'}
                            </Button>
                          </>
                        ) : null}

                        {order.status === 'approved' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-xl border-amber-200 text-amber-700 hover:bg-amber-50"
                            onClick={() =>
                              runOrderAction(
                                readyKey,
                                () => readyMut.mutateAsync({ id: order.id }),
                                'Заказ помечен как готовый',
                              )
                            }
                            disabled={pendingActionKey !== null}
                          >
                            <Package className="h-4 w-4 mr-1" /> {pendingActionKey === readyKey ? '...' : 'Готов'}
                          </Button>
                        ) : null}

                        {order.status === 'ready' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-xl border-blue-200 text-blue-700 hover:bg-blue-50"
                            onClick={() =>
                              runOrderAction(
                                deliverKey,
                                () => deliverMut.mutateAsync({ id: order.id }),
                                'Заказ выдан',
                              )
                            }
                            disabled={pendingActionKey !== null}
                          >
                            <Truck className="h-4 w-4 mr-1" /> {pendingActionKey === deliverKey ? '...' : 'Выдать'}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </FadeIn>
            )
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Страница <span className="font-semibold text-gray-900">{page}</span> из{' '}
            <span className="font-semibold text-gray-900">{totalPages}</span>
          </p>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="h-4 w-4 mr-2" /> Назад
            </Button>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages}
            >
              Дальше <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
