'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, GraduationCap, Store, Trophy, Users } from 'lucide-react'

import { useLang } from '@/app/providers'
import { EmptyState, MetricCard, ScoreBadge, SectionHeading, SurfaceCard, formatGradeDate } from '@/components/grades/gradebook-ui'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAcademicLeaderboard } from '@/lib/hooks/useGrades'
import { t } from '@/lib/utils/locale'

type Scope = 'global' | 'store'
type Period = 'daily' | 'weekly' | 'monthly' | 'all_time'

const PERIOD_LABELS: Record<Period, { ru: string; tj: string }> = {
  daily: { ru: 'Сегодня', tj: 'Имрӯз' },
  weekly: { ru: 'Неделя', tj: 'Ҳафта' },
  monthly: { ru: 'Месяц', tj: 'Моҳ' },
  all_time: { ru: 'Всё время', tj: 'Ҳамаи вақт' },
}

const LABELS = {
  back: { ru: 'Назад к оценкам', tj: 'Бозгашт ба баҳоҳо' },
  title: { ru: 'Учебный рейтинг', tj: 'Рейтинги таълимӣ' },
  subtitle: { ru: 'Сравнивайте средний балл, курсы и объём оценённых элементов.', tj: 'Холи миёна, курсҳо ва ҳаҷми элементҳои баҳогузоришударо муқоиса кунед.' },
  scope_global: { ru: 'Глобальный', tj: 'Умумӣ' },
  scope_store: { ru: 'Мой магазин', tj: 'Мағозаи ман' },
  rank: { ru: 'Место', tj: 'Ҷой' },
  learner: { ru: 'Ученик', tj: 'Донишомӯз' },
  store: { ru: 'Магазин', tj: 'Мағоза' },
  score: { ru: 'Средний балл', tj: 'Холи миёна' },
  courses: { ru: 'Курсы', tj: 'Курсҳо' },
  graded_items: { ru: 'Оценённые элементы', tj: 'Унсурҳои баҳогузоришуда' },
  last_graded: { ru: 'Последняя оценка', tj: 'Баҳои охирин' },
  table: { ru: 'Таблица рейтинга', tj: 'Ҷадвали рейтинг' },
  table_desc: { ru: 'Рейтинг формируется по среднему баллу и активности в журнале.', tj: 'Рейтинг аз рӯи холи миёна ва фаъолият дар журнал сохта мешавад.' },
  no_rows: { ru: 'Для выбранных фильтров данных нет', tj: 'Барои филтрҳои интихобшуда маълумот нест' },
  no_rows_desc: { ru: 'Попробуйте другой период или охват.', tj: 'Давра ё ҳудуди дигарро интихоб кунед.' },
  rows: { ru: 'Строк', tj: 'Сатрҳо' },
  leader_score: { ru: 'Лучший балл', tj: 'Беҳтарин хол' },
}

export default function GradesLeaderboardPage() {
  const { lang } = useLang()
  const locale = lang === 'tj' ? 'tg-TJ' : 'ru-RU'
  const [scope, setScope] = useState<Scope>('global')
  const [period, setPeriod] = useState<Period>('all_time')
  const { data, isLoading } = useAcademicLeaderboard({ scope, period, limit: 50 })

  const entries = data?.entries ?? []
  const leaderScore = entries[0]?.average_score ?? null

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="rounded-full">
          <Link href="/grades">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{t(PERIOD_LABELS[period], lang)}</p>
          <h1 className="text-2xl font-bold tracking-tight text-gray-950 dark:text-white">{t(LABELS.title, lang)}</h1>
        </div>
      </div>

      <section className="relative overflow-hidden rounded-[34px] border border-amber-100 bg-gradient-to-br from-amber-500 via-orange-500 to-yellow-500 p-6 text-white shadow-xl shadow-amber-500/20 md:p-8">
        <div className="absolute -top-14 -right-12 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[22px] bg-white/15 shadow-lg backdrop-blur-sm">
              <Trophy className="h-7 w-7" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{t(LABELS.title, lang)}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-amber-50/85 md:text-base">{t(LABELS.subtitle, lang)}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setScope('global')}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${scope === 'global' ? 'border-white/30 bg-white/20 text-white' : 'border-white/20 bg-white/10 text-amber-50/85 hover:bg-white/15'}`}
            >
              {t(LABELS.scope_global, lang)}
            </button>
            <button
              onClick={() => setScope('store')}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${scope === 'store' ? 'border-white/30 bg-white/20 text-white' : 'border-white/20 bg-white/10 text-amber-50/85 hover:bg-white/15'}`}
            >
              {t(LABELS.scope_store, lang)}
            </button>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {(Object.entries(PERIOD_LABELS) as [Period, { ru: string; tj: string }][]).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setPeriod(value)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${period === value ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300' : 'border-gray-200 bg-white text-gray-600 hover:border-emerald-200 hover:text-emerald-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300'}`}
          >
            {t(label, lang)}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-36 rounded-[26px]" />)
        ) : (
          <>
            <MetricCard label={t(LABELS.rows, lang)} value={entries.length} icon={Users} tone="amber" />
            <MetricCard label={t(LABELS.leader_score, lang)} value={leaderScore ?? '—'} icon={GraduationCap} tone="emerald" />
            <MetricCard label={t(LABELS.scope_store, lang)} value={scope === 'store' ? t(LABELS.scope_store, lang) : t(LABELS.scope_global, lang)} icon={Store} tone="sky" />
          </>
        )}
      </div>

      <SurfaceCard>
        <SectionHeading
          title={t(LABELS.table, lang)}
          description={t(LABELS.table_desc, lang)}
        />
        <div className="p-6">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-[18px]" />)}
            </div>
          ) : !entries.length ? (
            <EmptyState title={t(LABELS.no_rows, lang)} description={t(LABELS.no_rows_desc, lang)} />
          ) : (
            <div className="overflow-hidden rounded-[24px] border border-gray-100 dark:border-gray-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80 dark:bg-slate-900/40">
                    <TableHead>{t(LABELS.rank, lang)}</TableHead>
                    <TableHead>{t(LABELS.learner, lang)}</TableHead>
                    <TableHead>{t(LABELS.store, lang)}</TableHead>
                    <TableHead>{t(LABELS.score, lang)}</TableHead>
                    <TableHead>{t(LABELS.courses, lang)}</TableHead>
                    <TableHead>{t(LABELS.graded_items, lang)}</TableHead>
                    <TableHead>{t(LABELS.last_graded, lang)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map(entry => (
                    <TableRow key={entry.user_id} className="hover:bg-amber-50/40 dark:hover:bg-amber-950/10">
                      <TableCell className="font-semibold text-gray-900 dark:text-white">#{entry.rank}</TableCell>
                      <TableCell className="font-medium text-gray-900 dark:text-white">{entry.user_name}</TableCell>
                      <TableCell>{entry.store_name ?? '—'}</TableCell>
                      <TableCell><ScoreBadge score={entry.average_score} suffix="" /></TableCell>
                      <TableCell>{entry.completed_courses}</TableCell>
                      <TableCell>{entry.graded_items_count}</TableCell>
                      <TableCell>{formatGradeDate(entry.last_graded_at, locale)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </SurfaceCard>
    </div>
  )
}
