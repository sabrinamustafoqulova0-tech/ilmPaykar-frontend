'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { useNotifications, useMarkRead, useMarkAllRead } from '@/lib/hooks/useNotifications'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatRelative } from '@/lib/utils/format'
import { cn } from '@/lib/utils'
import type { Notification } from '@/lib/types/notifications'
import {
  Bell,
  BellRing,
  BookOpen,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react'

type NotificationFilter = 'all' | 'unread' | 'read'

const FILTERS: Array<{ key: NotificationFilter; label: string }> = [
  { key: 'all', label: 'Все' },
  { key: 'unread', label: 'Новые' },
  { key: 'read', label: 'Прочитанные' },
]

export default function NotificationsPage() {
  const { data, isLoading } = useNotifications({ page_size: 50 })
  const markRead = useMarkRead()
  const markAllRead = useMarkAllRead()
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const items = data?.items ?? []
  const unreadCount = items.filter((notification) => !notification.is_read).length
  const readCount = items.length - unreadCount
  const todayCount = items.filter((notification) => isToday(notification.created_at)).length

  const filteredItems = items.filter((notification) => {
    if (activeFilter === 'unread') return !notification.is_read
    if (activeFilter === 'read') return notification.is_read
    return true
  })

  const latestNotification = items[0]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section
        className={cn(
          'transition-all duration-700',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        )}
      >
        <div className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-[linear-gradient(135deg,#0f766e_0%,#10b981_45%,#22c55e_100%)] p-6 text-white shadow-[0_30px_80px_-35px_rgba(5,150,105,0.8)] md:p-8">
          <div className="notifications-orb-a absolute -left-16 top-10 h-44 w-44 rounded-full bg-white/10 blur-3xl" />
          <div className="notifications-orb-b absolute right-0 top-0 h-64 w-64 rounded-full bg-cyan-200/10 blur-3xl" />
          <div className="notifications-orb-c absolute bottom-0 right-20 h-36 w-36 rounded-full bg-lime-200/15 blur-2xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.08),transparent_45%)]" />

          <div className="relative z-10 flex flex-col gap-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium tracking-[0.16em] text-emerald-50/90 uppercase backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  Notification Center
                </div>

                <div className="space-y-3">
                  <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
                    Уведомления, которые действительно читаются
                  </h1>
                  <p className="max-w-xl text-sm leading-6 text-emerald-50/80 md:text-base">
                    Новый центр уведомлений с ясной приоритизацией, мягкими анимациями и быстрыми действиями.
                    Сначала важное, затем всё остальное.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm backdrop-blur-sm">
                    <BellRing className="h-4 w-4 text-amber-200" />
                    <span>{unreadCount} новых уведомлений</span>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-black/10 px-4 py-2 text-sm backdrop-blur-sm">
                    <Clock3 className="h-4 w-4 text-cyan-100" />
                    <span>{todayCount} за сегодня</span>
                  </div>
                </div>
              </div>

              <div className="flex w-full max-w-sm flex-col gap-3 rounded-[1.75rem] border border-white/15 bg-black/10 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-50/70">
                    Последний сигнал
                  </span>
                  <Badge className="rounded-full border-0 bg-white/15 px-2.5 py-1 text-[10px] text-white shadow-none">
                    Live
                  </Badge>
                </div>
                {latestNotification ? (
                  <>
                    <p className="text-lg font-semibold leading-tight">{latestNotification.title}</p>
                    <p className="line-clamp-3 text-sm leading-6 text-emerald-50/72">
                      {latestNotification.message}
                    </p>
                    <div className="flex items-center justify-between text-xs text-emerald-50/65">
                      <span>{formatRelative(latestNotification.created_at)}</span>
                      <span>{formatDate(latestNotification.created_at, 'dd MMMM, HH:mm')}</span>
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-4 text-sm text-emerald-50/75">
                    Пока тихо. Как только появятся новые события, они окажутся здесь.
                  </div>
                )}
                {unreadCount > 0 && (
                  <Button
                    onClick={() => markAllRead.mutate()}
                    className="mt-1 h-11 rounded-2xl border border-white/20 bg-white text-emerald-900 shadow-none transition-transform duration-300 hover:-translate-y-0.5 hover:bg-emerald-50"
                  >
                    <CheckCheck className="h-4 w-4" />
                    Прочитать всё
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <MetricCard
                icon={BellRing}
                label="Непрочитанные"
                value={String(unreadCount)}
                tone="emerald"
                hint="Ждут внимания"
              />
              <MetricCard
                icon={CheckCircle2}
                label="Обработанные"
                value={String(readCount)}
                tone="sky"
                hint="Уже просмотрены"
              />
              <MetricCard
                icon={Clock3}
                label="Сегодня"
                value={String(todayCount)}
                tone="amber"
                hint="Свежая активность"
              />
            </div>
          </div>
        </div>
      </section>

      <section
        className={cn(
          'transition-all duration-700 delay-100',
          mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        )}
      >
        <div className="rounded-[2rem] border border-white/70 bg-white/75 p-3 shadow-[0_25px_70px_-45px_rgba(15,23,42,0.45)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/65">
          <div className="flex flex-col gap-4 rounded-[1.6rem] border border-emerald-100/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(248,250,252,0.82))] p-4 dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(15,23,42,0.72),rgba(2,6,23,0.84))] md:p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-emerald-600/80 dark:text-emerald-300/80">
                  Лента событий
                </p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                  Чистая структура вместо длинного скучного списка
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((filter) => (
                  <button
                    key={filter.key}
                    onClick={() => setActiveFilter(filter.key)}
                    className={cn(
                      'rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300',
                      activeFilter === filter.key
                        ? 'border-transparent bg-slate-900 text-white shadow-lg shadow-slate-950/10 dark:bg-white dark:text-slate-950'
                        : 'border-slate-200/80 bg-white/80 text-slate-600 hover:border-emerald-200 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-emerald-400/40 dark:hover:text-white'
                    )}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <div className="grid gap-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton
                    key={index}
                    className="h-28 rounded-[1.5rem] bg-slate-100/80 dark:bg-slate-800/60"
                  />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <EmptyState activeFilter={activeFilter} />
            ) : (
              <div className="grid gap-3">
                {filteredItems.map((notification, index) => (
                  <NotificationCard
                    key={notification.id}
                    notification={notification}
                    onMarkRead={() => markRead.mutate(notification.id)}
                    style={{ animationDelay: `${index * 65}ms` }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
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
  tone: 'emerald' | 'sky' | 'amber'
}) {
  const toneClasses = {
    emerald: 'from-emerald-300/30 to-emerald-100/10 border-white/12',
    sky: 'from-sky-300/25 to-cyan-100/10 border-white/12',
    amber: 'from-amber-300/25 to-orange-100/10 border-white/12',
  }

  return (
    <div className={cn(
      'rounded-[1.4rem] border bg-[linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.05))] p-4 backdrop-blur-sm',
      toneClasses[tone]
    )}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-emerald-50/78">{label}</p>
          <p className="mt-1 text-3xl font-semibold leading-none">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
      <p className="mt-3 text-xs uppercase tracking-[0.14em] text-emerald-50/62">{hint}</p>
    </div>
  )
}

function NotificationCard({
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
        'notification-card-enter group relative overflow-hidden rounded-[1.6rem] border p-4 transition-all duration-300 md:p-5',
        'hover:-translate-y-0.5 hover:shadow-[0_20px_45px_-30px_rgba(15,23,42,0.35)]',
        notification.is_read
          ? 'border-slate-200/80 bg-white/75 dark:border-white/10 dark:bg-white/[0.035]'
          : 'border-emerald-200/80 bg-[linear-gradient(135deg,rgba(236,253,245,0.96),rgba(255,255,255,0.92))] shadow-[0_24px_50px_-36px_rgba(16,185,129,0.6)] dark:border-emerald-400/20 dark:bg-[linear-gradient(135deg,rgba(5,46,22,0.34),rgba(15,23,42,0.7))]'
      )}
    >
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <div className="absolute inset-y-0 -left-1/3 w-1/3 rotate-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent)] blur-2xl transition-transform duration-700 group-hover:translate-x-[420%]" />
      </div>

      <div className="relative z-10 flex gap-4">
        <div className={cn(
          'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border',
          accent.iconWrap
        )}>
          <AccentIcon className={cn('h-5 w-5', accent.iconColor)} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                  {notification.title}
                </h3>
                {!notification.is_read && (
                  <span className="notification-soft-pulse inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_6px_rgba(16,185,129,0.16)]" />
                )}
              </div>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300/90">
                {notification.message}
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 md:items-end">
              <Badge className={cn('rounded-full border px-2.5 py-1 text-[11px] font-medium shadow-none', accent.badge)}>
                {accent.label}
              </Badge>
              <div className="text-xs text-slate-400 dark:text-slate-500">
                {formatDate(notification.created_at, 'dd MMMM, HH:mm')}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 px-2.5 py-1 dark:border-white/10 dark:bg-white/[0.04]">
                <Clock3 className="h-3.5 w-3.5" />
                {formatRelative(notification.created_at)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 px-2.5 py-1 dark:border-white/10 dark:bg-white/[0.04]">
                {notification.is_read ? <CheckCircle2 className="h-3.5 w-3.5" /> : <BellRing className="h-3.5 w-3.5" />}
                {notification.is_read ? 'Уже просмотрено' : 'Требует внимания'}
              </span>
            </div>

            {!notification.is_read && (
              <Button
                size="sm"
                onClick={onMarkRead}
                className="rounded-full bg-slate-900 px-4 text-white shadow-none transition-transform duration-300 hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
              >
                <CheckCheck className="h-4 w-4" />
                Отметить как прочитанное
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

function EmptyState({ activeFilter }: { activeFilter: NotificationFilter }) {
  const title =
    activeFilter === 'unread'
      ? 'Новых уведомлений нет'
      : activeFilter === 'read'
        ? 'Прочитанных уведомлений пока нет'
        : 'Пока ничего не пришло'

  const description =
    activeFilter === 'unread'
      ? 'Вы разобрали всё важное. Как только придут новые события, они появятся в этом блоке.'
      : activeFilter === 'read'
        ? 'После первого просмотра уведомления будут собираться здесь для истории.'
        : 'Новые сообщения, системные события и напоминания появятся здесь автоматически.'

  return (
    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-[1.6rem] border border-dashed border-slate-200/80 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.08),transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.72),rgba(248,250,252,0.8))] px-6 text-center dark:border-white/10 dark:bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.14),transparent_35%),linear-gradient(180deg,rgba(2,6,23,0.5),rgba(15,23,42,0.82))]">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-white/70 bg-white shadow-[0_20px_45px_-30px_rgba(16,185,129,0.55)] dark:border-white/10 dark:bg-white/[0.04]">
        <Bell className="h-8 w-8 text-emerald-500 dark:text-emerald-300" />
      </div>
      <h3 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  )
}

function getNotificationAccent(notification: Notification) {
  const type = notification.type.toLowerCase()

  if (type.includes('course') || type.includes('learning')) {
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
    iconWrap: 'border-violet-200 bg-violet-50 dark:border-violet-400/20 dark:bg-violet-400/10',
    iconColor: 'text-violet-600 dark:text-violet-300',
    badge: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-400/20 dark:bg-violet-400/10 dark:text-violet-200',
  }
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
