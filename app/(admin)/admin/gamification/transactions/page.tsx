'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTransactions } from '@/lib/hooks/useGamification'
import type { PointTransaction } from '@/lib/types/gamification'
import { formatDate, formatPoints } from '@/lib/utils/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Filter,
  History,
  Search,
  TrendingUp,
} from 'lucide-react'

const PAGE_SIZE = 30

const TYPE_LABELS: Record<string, string> = {
  course_completed: 'Курс завершен',
  module_completed: 'Модуль завершен',
  quiz_passed: 'Тест пройден',
  quiz_perfect: 'Тест на 100%',
  daily_challenge: 'Ежедневный челлендж',
  daily_challenge_perfect: 'Идеальный челлендж',
  streak_bonus: 'Бонус за серию',
  first_in_store: 'Первый в магазине',
  achievement_unlocked: 'Достижение',
  micro_lesson: 'Микроурок',
  flashcard_session: 'Карточки',
  referral: 'Реферал',
  bonus: 'Бонус',
  reward_redeemed: 'Приз получен',
  admin_adjustment: 'Админ-корректировка',
  expiration: 'Сгорание',
  earned: 'Начислено',
  spent: 'Списано',
  manual: 'Вручную',
  admin: 'Админ',
}

const TYPE_COLORS: Record<string, string> = {
  course_completed: 'bg-indigo-50 text-indigo-700',
  module_completed: 'bg-blue-50 text-blue-700',
  quiz_passed: 'bg-cyan-50 text-cyan-700',
  quiz_perfect: 'bg-teal-50 text-teal-700',
  daily_challenge: 'bg-orange-50 text-orange-700',
  daily_challenge_perfect: 'bg-amber-50 text-amber-700',
  streak_bonus: 'bg-yellow-50 text-yellow-700',
  first_in_store: 'bg-lime-50 text-lime-700',
  achievement_unlocked: 'bg-rose-50 text-rose-700',
  micro_lesson: 'bg-fuchsia-50 text-fuchsia-700',
  flashcard_session: 'bg-sky-50 text-sky-700',
  referral: 'bg-violet-50 text-violet-700',
  bonus: 'bg-emerald-50 text-emerald-700',
  reward_redeemed: 'bg-red-50 text-red-700',
  admin_adjustment: 'bg-slate-100 text-slate-700',
  expiration: 'bg-gray-100 text-gray-700',
  earned: 'bg-emerald-50 text-emerald-700',
  spent: 'bg-red-50 text-red-700',
  manual: 'bg-sky-50 text-sky-700',
  admin: 'bg-violet-50 text-violet-700',
}

type DirectionFilter = 'all' | 'positive' | 'negative'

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
          ? 'scale-105 bg-amber-600 text-white shadow-lg shadow-amber-200'
          : 'border border-gray-200 bg-white text-gray-500 hover:bg-amber-50',
      )}
    >
      {children}
    </button>
  )
}

function getTypeLabel(transactionType: string) {
  return TYPE_LABELS[transactionType] ?? transactionType
}

function getTimeLabel(createdAt: string) {
  return new Date(createdAt).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getReferenceLabel(transaction: PointTransaction) {
  if (!transaction.reference_type || !transaction.reference_id) return null
  return `${transaction.reference_type} #${transaction.reference_id}`
}

export default function AdminTransactionsPage() {
  const [page, setPage] = useState(1)
  const [type, setType] = useState<string | undefined>()
  const [search, setSearch] = useState('')
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('all')

  const offset = (page - 1) * PAGE_SIZE
  const { data, isLoading } = useTransactions({ limit: PAGE_SIZE, offset, type })
  const items = data ?? []

  const stats = useMemo(() => {
    const earned = items.filter((item) => item.points > 0).reduce((acc, item) => acc + item.points, 0)
    const spent = Math.abs(items.filter((item) => item.points < 0).reduce((acc, item) => acc + item.points, 0))
    const positiveCount = items.filter((item) => item.points > 0).length
    const negativeCount = items.filter((item) => item.points < 0).length

    return {
      earned,
      spent,
      count: items.length,
      positiveCount,
      negativeCount,
    }
  }, [items])

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()

    return items.filter((item) => {
      if (directionFilter === 'positive' && item.points <= 0) return false
      if (directionFilter === 'negative' && item.points >= 0) return false
      if (!query) return true

      const haystack = [
        getTypeLabel(item.transaction_type),
        item.description_ru ?? '',
        item.description_tj ?? '',
        item.reference_type ?? '',
        item.reference_id ?? '',
      ]
        .join(' ')
        .toLowerCase()

      return haystack.includes(query)
    })
  }, [directionFilter, items, search])

  const cEarned = useCountUp(stats.earned)
  const cSpent = useCountUp(stats.spent)
  const cCount = useCountUp(stats.count)

  const hasNextPage = items.length === PAGE_SIZE

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-12">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-600 via-yellow-500 to-orange-600 p-8 text-white">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl animate-pulse" />
        <div
          className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-yellow-400/15 blur-2xl animate-pulse"
          style={{ animationDelay: '1s' }}
        />
        <div
          className="absolute right-1/3 top-1/2 h-32 w-32 rounded-full bg-orange-400/10 blur-2xl animate-pulse"
          style={{ animationDelay: '2s' }}
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <History className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Транзакции баллов</h1>
              <p className="text-sm text-white/70">История операций, начислений и списаний пользователей</p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm text-white/85 backdrop-blur-sm">
            Страница {page}
          </div>
        </div>

        <div className="relative mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: 'Начислено', value: `+${formatPoints(cEarned)}`, icon: ArrowUpRight },
            { label: 'Списано', value: `-${formatPoints(cSpent)}`, icon: ArrowDownRight },
            { label: 'Операций', value: cCount.toString(), icon: TrendingUp },
          ].map((stat, index) => (
            <FadeIn key={stat.label} delay={index * 100}>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <stat.icon className="mb-1 h-5 w-5 text-white/60" />
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-white/60">{stat.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>

      <FadeIn delay={200}>
        <div className="space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Поиск по описанию, типу или reference..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-11 rounded-xl border-gray-200 pl-10 focus-visible:ring-amber-500/30"
              />
            </div>

            <div className="relative w-full lg:w-[240px]">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <Select
                value={type ?? 'all'}
                onValueChange={(value) => {
                  setType(value === 'all' ? undefined : value)
                  setPage(1)
                }}
              >
                <SelectTrigger className="h-11 w-full rounded-xl border-gray-200 pl-9 focus:ring-amber-500/30">
                  <SelectValue placeholder="Все типы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все типы</SelectItem>
                  {Object.entries(TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <FilterPill active={directionFilter === 'all'} onClick={() => setDirectionFilter('all')}>
              Все ({stats.count})
            </FilterPill>
            <FilterPill active={directionFilter === 'positive'} onClick={() => setDirectionFilter('positive')}>
              Начисления ({stats.positiveCount})
            </FilterPill>
            <FilterPill active={directionFilter === 'negative'} onClick={() => setDirectionFilter('negative')}>
              Списания ({stats.negativeCount})
            </FilterPill>
          </div>
        </div>
      </FadeIn>

      {isLoading ? (
        <div className="space-y-3">
          {Array(6)
            .fill(0)
            .map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-2xl" />
            ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
                <History className="h-8 w-8 text-amber-300" />
              </div>
              <p className="font-medium text-gray-400">
                {search || type || directionFilter !== 'all' ? 'Транзакции не найдены' : 'Нет транзакций'}
              </p>
              <p className="mt-1 text-xs text-gray-300">
                {search || type || directionFilter !== 'all' ? 'Попробуйте изменить фильтры' : 'Операции появятся здесь автоматически'}
              </p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((transaction, index) => {
            const isPositive = transaction.points > 0
            const description = transaction.description_ru || getTypeLabel(transaction.transaction_type)
            const referenceLabel = getReferenceLabel(transaction)

            return (
              <FadeIn key={transaction.id} delay={150 + index * 50}>
                <Card
                  className={cn(
                    'group overflow-hidden rounded-2xl border-l-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg',
                    isPositive
                      ? 'border-l-emerald-400 hover:shadow-emerald-100'
                      : 'border-l-rose-400 hover:shadow-rose-100',
                  )}
                >
                  <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <div
                        className={cn(
                          'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105',
                          isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600',
                        )}
                      >
                        {isPositive ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold md:text-base">{description}</p>
                          <Badge
                            className={cn(
                              'border-0 text-[10px] font-medium',
                              TYPE_COLORS[transaction.transaction_type] ?? 'bg-gray-100 text-gray-700',
                            )}
                          >
                            {getTypeLabel(transaction.transaction_type)}
                          </Badge>
                          <Badge variant="outline" className="border-gray-200 bg-gray-50 text-[10px]">
                            #{transaction.id}
                          </Badge>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          <span>Остаток: {formatPoints(transaction.balance_after)}</span>
                          <span>{formatDate(transaction.created_at)}</span>
                          <span>{getTimeLabel(transaction.created_at)}</span>
                          {referenceLabel ? <span>{referenceLabel}</span> : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 md:pl-4">
                      <div className="text-right">
                        <p
                          className={cn(
                            'text-lg font-bold tabular-nums',
                            isPositive ? 'text-emerald-600' : 'text-rose-600',
                          )}
                        >
                          {isPositive ? '+' : ''}
                          {formatPoints(transaction.points)}
                        </p>
                        <p className="text-xs text-gray-400">изменение баланса</p>
                      </div>
                      <div className="hidden h-8 w-8 items-center justify-center rounded-xl bg-amber-50 opacity-0 transition-all duration-300 group-hover:opacity-100 md:flex">
                        <ChevronRight className="h-4 w-4 text-amber-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </FadeIn>
            )
          })}
        </div>
      )}

      {!isLoading && (page > 1 || hasNextPage) ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Страница <span className="font-semibold text-gray-900">{page}</span>
            {type ? <span> · тип: {getTypeLabel(type)}</span> : null}
          </p>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="mr-2 h-4 w-4" /> Назад
            </Button>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => setPage((current) => current + 1)}
              disabled={!hasNextPage}
            >
              Дальше <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
