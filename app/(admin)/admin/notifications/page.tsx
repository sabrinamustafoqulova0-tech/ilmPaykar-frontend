'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useMarkAllRead, useMarkRead, useNotifications, useUnreadCount } from '@/lib/hooks/useNotifications'
import type { Notification } from '@/lib/types/notifications'
import { cn } from '@/lib/utils'
import { formatDate, formatRelative } from '@/lib/utils/format'
import {
  Bell,
  BellRing,
  BookOpen,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ExternalLink,
  Flame,
  Layers3,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react'

type NotificationFilter = 'all' | 'unread' | 'read'

const FILTERS: Array<{ key: NotificationFilter; label: string }> = [
  { key: 'all', label: 'Все' },
  { key: 'unread', label: 'Новые' },
  { key: 'read', label: 'Прочитанные' },
]

export default function AdminNotificationsPage() {
  const { data, isLoading } = useNotifications({ page_size: 50 })
  const { data: unreadCountData } = useUnreadCount()
  const markRead = useMarkRead()
  const markAllRead = useMarkAllRead()
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const items = data?.items ?? []
  const total = data?.total ?? items.length
  const unreadCount = unreadCountData?.count ?? items.filter((item) => !item.is_read).length
  const readCount = Math.max(0, total - unreadCount)
  const todayCount = items.filter((item) => isToday(item.created_at)).length
  const priorityCount = items.filter((item) => isHighPriority(item)).length
  const actionCount = items.filter((item) => Boolean(item.action_url)).length

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (activeFilter === 'unread') return !item.is_read
      if (activeFilter === 'read') return item.is_read
      return true
    })
  }, [activeFilter, items])

  const spotlight = useMemo(() => {
    return (
      items.find((item) => !item.is_read && isHighPriority(item)) ||
      items.find((item) => !item.is_read) ||
      items[0]
    )
  }, [items])

  const topTypes = useMemo(() => {
    const counts = new Map<string, number>()

    for (const item of items) {
      const key = item.type || 'system'
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([type, count]) => ({
        type,
        count,
        label: getTypeLabel(type),
        percent: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
  }, [items, total])

  const readProgress = total > 0 ? Math.round((readCount / total) * 100) : 0

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      <section
        className={cn(
          'transition-all duration-700',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        )}
      >
        <div className="relative overflow-hidden rounded-[2.2rem] border border-[#d7efe6] bg-[linear-gradient(135deg,#0f172a_0%,#134e4a_48%,#0f766e_100%)] p-6 text-white shadow-[0_35px_95px_-42px_rgba(15,23,42,0.78)] md:p-8">
          <div className="notifications-orb-a absolute -left-14 top-8 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
          <div className="notifications-orb-b absolute right-0 top-0 h-72 w-72 rounded-full bg-emerald-200/10 blur-3xl" />
          <div className="notifications-orb-c absolute bottom-0 right-24 h-40 w-40 rounded-full bg-amber-200/15 blur-2xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(251,191,36,0.14),transparent_25%)]" />

          <div className="relative z-10 flex flex-col gap-8">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
              <div className="max-w-3xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-50/85 backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  Admin Notification Hub
                </div>

                <div className="space-y-3">
                  <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
                    Уведомления как центр управления, а не просто список
                  </h1>
                  <p className="max-w-2xl text-sm leading-6 text-emerald-50/78 md:text-base">
                    Важные сигналы, понятные статусы и быстрые действия в одном admin-экране.
                    Сначала приоритетное, потом история.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm backdrop-blur-sm">
                    <BellRing className="h-4 w-4 text-amber-200" />
                    <span>{unreadCount} новых</span>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-black/10 px-4 py-2 text-sm backdrop-blur-sm">
                    <Flame className="h-4 w-4 text-amber-200" />
                    <span>{priorityCount} приоритетных</span>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-black/10 px-4 py-2 text-sm backdrop-blur-sm">
                    <Clock3 className="h-4 w-4 text-cyan-100" />
                    <span>{todayCount} за сегодня</span>
                  </div>
                </div>
              </div>

              <div className="grid w-full max-w-[420px] gap-3">
                <div className="rounded-[1.8rem] border border-white/15 bg-black/15 p-4 backdrop-blur-md">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-50/70">
                        Фокус дежурного
                      </p>
                      <p className="mt-1 text-lg font-semibold">Что требует внимания прямо сейчас</p>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                      <Target className="h-5 w-5 text-white" />
                    </div>
                  </div>

                  {spotlight ? (
                    <div className="mt-4 rounded-[1.5rem] border border-white/12 bg-white/8 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <Badge className="rounded-full border-0 bg-white/12 px-2.5 py-1 text-[10px] text-white shadow-none">
                          {getTypeLabel(spotlight.type)}
                        </Badge>
                        <span className="text-xs text-emerald-50/70">
                          {formatRelative(spotlight.created_at)}
                        </span>
                      </div>
                      <p className="mt-3 text-lg font-semibold leading-tight">{spotlight.title}</p>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-emerald-50/75">
                        {spotlight.message}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {!spotlight.is_read && (
                          <Button
                            size="sm"
                            onClick={() => markRead.mutate(spotlight.id)}
                            className="rounded-full bg-white px-4 text-slate-950 shadow-none hover:bg-emerald-50"
                          >
                            <CheckCheck className="h-4 w-4" />
                            Отметить как прочитанное
                          </Button>
                        )}
                        {spotlight.action_url && (
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="rounded-full border-white/20 bg-white/8 px-4 text-white hover:bg-white/12 hover:text-white"
                          >
                            <Link href={spotlight.action_url}>
                              Открыть
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-[1.5rem] border border-dashed border-white/15 bg-white/5 p-4 text-sm text-emerald-50/75">
                      Пока нет новых сигналов. Как только появятся события, они будут собраны в этом блоке.
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <HeroStat
                    icon={Layers3}
                    label="Всего"
                    value={String(total)}
                    hint="в ленте"
                    tone="glass"
                  />
                  <HeroStat
                    icon={CheckCircle2}
                    label="Обработано"
                    value={`${readProgress}%`}
                    hint="закрыто"
                    tone="light"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                icon={BellRing}
                label="Новые"
                value={String(unreadCount)}
                hint="Ждут реакции"
                tone="emerald"
              />
              <MetricCard
                icon={CheckCircle2}
                label="Прочитанные"
                value={String(readCount)}
                hint="Уже обработаны"
                tone="sky"
              />
              <MetricCard
                icon={Flame}
                label="Высокий приоритет"
                value={String(priorityCount)}
                hint="Стоит поднять выше"
                tone="amber"
              />
              <MetricCard
                icon={ExternalLink}
                label="С действиями"
                value={String(actionCount)}
                hint="Есть переходы"
                tone="slate"
              />
            </div>
          </div>
        </div>
      </section>

      <section
        className={cn(
          'grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] transition-all duration-700 delay-100',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        )}
      >
        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-3 shadow-[0_30px_80px_-48px_rgba(15,23,42,0.42)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/60">
          <div className="rounded-[1.7rem] border border-[#e2f3ec] bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(246,250,249,0.94))] p-4 dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(15,23,42,0.75),rgba(2,6,23,0.84))] md:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600/80 dark:text-emerald-300/80">
                  Живая лента
                </p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                  Сначала важное, затем всё остальное
                </h2>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-wrap gap-2">
                  {FILTERS.map((filter) => (
                    <button
                      key={filter.key}
                      onClick={() => setActiveFilter(filter.key)}
                      className={cn(
                        'rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300',
                        activeFilter === filter.key
                          ? 'border-transparent bg-slate-950 text-white shadow-lg shadow-slate-950/10 dark:bg-white dark:text-slate-950'
                          : 'border-slate-200/80 bg-white/85 text-slate-600 hover:border-emerald-200 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-emerald-400/40 dark:hover:text-white'
                      )}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>

                {unreadCount > 0 && (
                  <Button
                    onClick={() => markAllRead.mutate()}
                    disabled={markAllRead.isPending}
                    className="rounded-full bg-emerald-600 px-4 shadow-none hover:bg-emerald-700"
                  >
                    <CheckCheck className="h-4 w-4" />
                    Прочитать всё
                  </Button>
                )}
              </div>
            </div>

            <div className="mt-5">
              {isLoading ? (
                <div className="grid gap-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className="h-32 rounded-[1.6rem] bg-slate-100/90 dark:bg-slate-800/60"
                    />
                  ))}
                </div>
              ) : filteredItems.length === 0 ? (
                <EmptyState activeFilter={activeFilter} />
              ) : (
                <div className="grid gap-3">
                  {filteredItems.map((notification, index) => (
                    <NotificationRow
                      key={notification.id}
                      notification={notification}
                      onMarkRead={() => markRead.mutate(notification.id)}
                      style={{ animationDelay: `${index * 60}ms` }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <SidebarPanel
            className={cn(
              'transition-all duration-700 delay-150',
              mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600/80 dark:text-emerald-300/80">
                  Сводка
                </p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  Ритм уведомлений
                </h3>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300">
                <Bell className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-[1.3rem] border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Прочитано</span>
                  <span className="text-lg font-semibold text-slate-900 dark:text-white">{readProgress}%</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,#10b981,#14b8a6,#22c55e)] transition-all duration-700"
                    style={{ width: `${readProgress}%` }}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <MiniStat label="Непрочитанные" value={String(unreadCount)} />
                <MiniStat label="Сегодня" value={String(todayCount)} />
              </div>
            </div>
          </SidebarPanel>

          <SidebarPanel
            className={cn(
              'transition-all duration-700 delay-200',
              mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  Типы
                </p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  Что приходит чаще всего
                </h3>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200">
                <Layers3 className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 rounded-[1.1rem] bg-slate-100 dark:bg-slate-800/60" />
                ))
              ) : topTypes.length > 0 ? (
                topTypes.map((entry) => (
                  <TypeRow
                    key={entry.type}
                    label={entry.label}
                    count={entry.count}
                    percent={entry.percent}
                  />
                ))
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">Пока нет данных для распределения.</p>
              )}
            </div>
          </SidebarPanel>

          <SidebarPanel
            className={cn(
              'transition-all duration-700 delay-300',
              mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-600/80 dark:text-amber-300/80">
                  Последний сигнал
                </p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  Короткая карточка события
                </h3>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
                <Flame className="h-5 w-5" />
              </div>
            </div>

            {spotlight ? (
              <div className="mt-5 rounded-[1.45rem] border border-amber-200/70 bg-[linear-gradient(135deg,rgba(255,251,235,0.95),rgba(255,255,255,0.98))] p-4 dark:border-amber-400/20 dark:bg-[linear-gradient(135deg,rgba(69,26,3,0.2),rgba(15,23,42,0.7))]">
                <div className="flex items-center justify-between gap-3">
                  <Badge className="rounded-full border-0 bg-amber-100 px-2.5 py-1 text-[10px] text-amber-800 shadow-none dark:bg-amber-400/10 dark:text-amber-200">
                    {getPriorityLabel(spotlight.priority)}
                  </Badge>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(spotlight.created_at, 'dd MMM, HH:mm')}
                  </span>
                </div>
                <p className="mt-3 text-base font-semibold leading-tight text-slate-900 dark:text-white">
                  {spotlight.title}
                </p>
                <p className="mt-2 line-clamp-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {spotlight.message}
                </p>
              </div>
            ) : (
              <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">Нет уведомлений для отображения.</p>
            )}
          </SidebarPanel>
        </div>
      </section>
    </div>
  )
}

function HeroStat({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Bell
  label: string
  value: string
  hint: string
  tone: 'glass' | 'light'
}) {
  return (
    <div
      className={cn(
        'rounded-[1.5rem] border p-4 backdrop-blur-sm',
        tone === 'glass'
          ? 'border-white/12 bg-white/8'
          : 'border-white/20 bg-white/14'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-emerald-50/78">{label}</p>
          <p className="mt-1 text-3xl font-semibold leading-none">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
      <p className="mt-3 text-xs uppercase tracking-[0.14em] text-emerald-50/58">{hint}</p>
    </div>
  )
}

function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Bell
  label: string
  value: string
  hint: string
  tone: 'emerald' | 'sky' | 'amber' | 'slate'
}) {
  const toneClasses = {
    emerald: 'from-emerald-300/25 to-emerald-100/10 border-white/12',
    sky: 'from-sky-300/25 to-cyan-100/10 border-white/12',
    amber: 'from-amber-300/25 to-orange-100/10 border-white/12',
    slate: 'from-slate-200/18 to-white/8 border-white/12',
  }

  return (
    <div
      className={cn(
        'rounded-[1.5rem] border bg-[linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.05))] p-4 backdrop-blur-sm',
        toneClasses[tone]
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-emerald-50/78">{label}</p>
          <p className="mt-1 text-3xl font-semibold leading-none">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
      <p className="mt-3 text-xs uppercase tracking-[0.14em] text-emerald-50/58">{hint}</p>
    </div>
  )
}

function NotificationRow({
  notification,
  onMarkRead,
  style,
}: {
  notification: Notification
  onMarkRead: () => void
  style?: CSSProperties
}) {
  const accent = getNotificationAccent(notification)
  const AccentIcon = accent.icon

  return (
    <article
      style={style}
      className={cn(
        'notification-card-enter group relative overflow-hidden rounded-[1.65rem] border p-4 transition-all duration-300 md:p-5',
        'hover:-translate-y-0.5 hover:shadow-[0_20px_45px_-30px_rgba(15,23,42,0.35)]',
        notification.is_read
          ? 'border-slate-200/80 bg-white/82 dark:border-white/10 dark:bg-white/[0.035]'
          : 'border-emerald-200/80 bg-[linear-gradient(135deg,rgba(240,253,250,0.98),rgba(255,255,255,0.95))] shadow-[0_24px_50px_-36px_rgba(16,185,129,0.42)] dark:border-emerald-400/20 dark:bg-[linear-gradient(135deg,rgba(6,78,59,0.20),rgba(15,23,42,0.76))]'
      )}
    >
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <div className="absolute inset-y-0 -left-1/3 w-1/3 rotate-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.52),transparent)] blur-2xl transition-transform duration-700 group-hover:translate-x-[420%]" />
      </div>

      <div className="relative z-10 flex gap-4">
        <div
          className={cn(
            'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border',
            accent.iconWrap
          )}
        >
          <AccentIcon className={cn('h-5 w-5', accent.iconColor)} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                  {notification.title}
                </h3>
                {!notification.is_read && (
                  <span className="notification-soft-pulse inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_6px_rgba(16,185,129,0.16)]" />
                )}
                <Badge className={cn('rounded-full border px-2.5 py-1 text-[10px] shadow-none', accent.badge)}>
                  {accent.label}
                </Badge>
                <Badge
                  variant="outline"
                  className="rounded-full border-slate-200 bg-white/80 px-2.5 py-1 text-[10px] text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
                >
                  {getPriorityLabel(notification.priority)}
                </Badge>
              </div>

              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300/90">
                {notification.message}
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 lg:items-end">
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {formatDate(notification.created_at, 'dd MMMM, HH:mm')}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium',
                  notification.is_read
                    ? 'bg-slate-100 text-slate-600 dark:bg-white/[0.05] dark:text-slate-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200'
                )}
              >
                {notification.is_read ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <BellRing className="h-3.5 w-3.5" />
                )}
                {notification.is_read ? 'Просмотрено' : 'Требует внимания'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 px-2.5 py-1 dark:border-white/10 dark:bg-white/[0.04]">
                <Clock3 className="h-3.5 w-3.5" />
                {formatRelative(notification.created_at)}
              </span>
              {notification.reference_type && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 px-2.5 py-1 capitalize dark:border-white/10 dark:bg-white/[0.04]">
                  <Target className="h-3.5 w-3.5" />
                  {notification.reference_type}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {!notification.is_read && (
                <Button
                  size="sm"
                  onClick={onMarkRead}
                  className="rounded-full bg-slate-950 px-4 text-white shadow-none hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                >
                  <CheckCheck className="h-4 w-4" />
                  Прочитать
                </Button>
              )}
              {notification.action_url && (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="rounded-full border-slate-200 bg-white/85 px-4 shadow-none hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
                >
                  <Link href={notification.action_url}>
                    Перейти
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

function EmptyState({ activeFilter }: { activeFilter: NotificationFilter }) {
  const title =
    activeFilter === 'unread'
      ? 'Новых уведомлений сейчас нет'
      : activeFilter === 'read'
        ? 'Прочитанные уведомления пока не накопились'
        : 'Лента пока пустая'

  const description =
    activeFilter === 'unread'
      ? 'Вы закрыли всё актуальное. Новые события автоматически появятся здесь.'
      : activeFilter === 'read'
        ? 'После просмотра уведомления будут собираться здесь как история действий.'
        : 'Системные события, напоминания и продуктовые сигналы появятся на этой странице.'

  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center rounded-[1.7rem] border border-dashed border-slate-200/80 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.08),transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.75),rgba(248,250,252,0.82))] px-6 text-center dark:border-white/10 dark:bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.14),transparent_35%),linear-gradient(180deg,rgba(2,6,23,0.5),rgba(15,23,42,0.82))]">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-[1.8rem] border border-white/70 bg-white shadow-[0_20px_45px_-30px_rgba(16,185,129,0.4)] dark:border-white/10 dark:bg-white/[0.04]">
        <Bell className="h-8 w-8 text-emerald-500 dark:text-emerald-300" />
      </div>
      <h3 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  )
}

function SidebarPanel({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-[1.8rem] border border-white/70 bg-white/80 p-5 shadow-[0_28px_70px_-50px_rgba(15,23,42,0.28)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/58',
        className
      )}
    >
      {children}
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.2rem] border border-slate-200/80 bg-white/90 p-4 dark:border-white/10 dark:bg-white/[0.03]">
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{value}</p>
    </div>
  )
}

function TypeRow({
  label,
  count,
  percent,
}: {
  label: string
  count: number
  percent: number
}) {
  return (
    <div className="rounded-[1.15rem] border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{count} уведомлений</p>
        </div>
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{percent}%</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#0f172a,#0f766e,#10b981)]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

function getNotificationAccent(notification: Notification) {
  const type = notification.type.toLowerCase()

  if (type.includes('course') || type.includes('learning') || type.includes('quiz')) {
    return {
      label: 'Обучение',
      icon: BookOpen,
      iconWrap: 'border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-400/10',
      iconColor: 'text-emerald-600 dark:text-emerald-300',
      badge: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200',
    }
  }

  if (type.includes('award') || type.includes('gamification') || type.includes('points')) {
    return {
      label: 'Достижение',
      icon: Trophy,
      iconWrap: 'border-amber-200 bg-amber-50 dark:border-amber-400/20 dark:bg-amber-400/10',
      iconColor: 'text-amber-600 dark:text-amber-300',
      badge: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200',
    }
  }

  if (type.includes('security') || type.includes('auth') || type.includes('system')) {
    return {
      label: 'Система',
      icon: ShieldCheck,
      iconWrap: 'border-sky-200 bg-sky-50 dark:border-sky-400/20 dark:bg-sky-400/10',
      iconColor: 'text-sky-600 dark:text-sky-300',
      badge: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-200',
    }
  }

  return {
    label: 'Обновление',
    icon: Megaphone,
    iconWrap: 'border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/[0.05]',
    iconColor: 'text-slate-700 dark:text-slate-200',
    badge: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200',
  }
}

function getTypeLabel(type: string | null | undefined) {
  if (!type) return 'Система'

  const normalized = type.toLowerCase()
  const accent = getNotificationAccent({
    id: 0,
    type: normalized,
    title: '',
    message: '',
    is_read: true,
    created_at: '',
  })

  if (accent.label !== 'Обновление') return accent.label

  return normalized
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getPriorityLabel(priority: string | null | undefined) {
  const normalized = priority?.toLowerCase()

  if (normalized === 'urgent') return 'Срочно'
  if (normalized === 'high') return 'Высокий'
  if (normalized === 'medium') return 'Средний'
  if (normalized === 'low') return 'Низкий'
  return 'Стандарт'
}

function isHighPriority(notification: Notification) {
  const priority = notification.priority?.toLowerCase()
  return priority === 'urgent' || priority === 'high'
}

function isToday(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()

  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}
