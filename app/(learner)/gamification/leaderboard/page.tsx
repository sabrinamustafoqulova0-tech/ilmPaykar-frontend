'use client'

import { useState } from 'react'
import { useLeaderboard } from '@/lib/hooks/useGamification'
import { LeaderboardTable } from '@/components/gamification/LeaderboardTable'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { ArrowLeft, Trophy } from 'lucide-react'
import Link from 'next/link'

type Scope = 'global' | 'store'
type Period = 'daily' | 'weekly' | 'monthly' | 'all_time'

const PERIOD_LABELS: Record<Period, { ru: string; tj: string }> = {
  daily:    { ru: 'Сегодня',    tj: 'Имрӯз' },
  weekly:   { ru: 'Неделя',     tj: 'Ҳафта' },
  monthly:  { ru: 'Месяц',      tj: 'Моҳ' },
  all_time: { ru: 'Всё время',  tj: 'Ҳамаи вақт' },
}

const LABELS = {
  title:           { ru: 'Рейтинг',                                    tj: 'Рейтинг' },
  subtitle:        { ru: 'Топ участников по баллам',                    tj: 'Беҳтарин иштирокчиён аз рӯи балл' },
  scope_global:    { ru: 'Глобальный',                                  tj: 'Умумӣ' },
  scope_store:     { ru: 'Мой магазин',                                 tj: 'Мағозаи ман' },
  title_global:    { ru: 'Глобальный рейтинг',                          tj: 'Рейтинги умумӣ' },
  title_store:     { ru: 'Рейтинг магазина',                            tj: 'Рейтинги мағоза' },
}

export default function LeaderboardPage() {
  const { lang } = useLang()
  const [scope, setScope] = useState<Scope>('global')
  const [period, setPeriod] = useState<Period>('weekly')

  const { data: leaderboardData, isLoading } = useLeaderboard({ scope, period })
  const entries = leaderboardData?.entries ?? []

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/gamification">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{t(LABELS.title, lang)}</h1>
          <p className="text-gray-500 text-sm">{t(LABELS.subtitle, lang)}</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setScope('global')}
          className={`px-4 py-2 rounded-full text-sm border transition-colors flex-1 ${
            scope === 'global'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'border-gray-200 hover:border-indigo-300'
          }`}
        >
          {t(LABELS.scope_global, lang)}
        </button>
        <button
          onClick={() => setScope('store')}
          className={`px-4 py-2 rounded-full text-sm border transition-colors flex-1 ${
            scope === 'store'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'border-gray-200 hover:border-indigo-300'
          }`}
        >
          {t(LABELS.scope_store, lang)}
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {(Object.entries(PERIOD_LABELS) as [Period, { ru: string; tj: string }][]).map(([p, label]) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
              period === p
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'border-gray-200 hover:border-indigo-300'
            }`}
          >
            {t(label, lang)}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-0">
          <CardTitle className="text-base flex items-center gap-2">
            <Trophy className="h-4 w-4 text-yellow-500" />
            {scope === 'global' ? t(LABELS.title_global, lang) : t(LABELS.title_store, lang)} · {t(PERIOD_LABELS[period], lang)}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            Array(10).fill(0).map((_, i) => <Skeleton key={i} className="h-14 m-2 rounded-xl" />)
          ) : (
            <LeaderboardTable entries={entries} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
