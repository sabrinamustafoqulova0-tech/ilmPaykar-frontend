'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { gamificationApi } from '@/lib/api/gamification'
import { LeaderboardTable } from '@/components/gamification/LeaderboardTable'
import { Skeleton } from '@/components/ui/skeleton'
import { Award, Sparkles, Trophy, Users, Zap } from 'lucide-react'
import { formatPoints } from '@/lib/utils/format'

function SurfaceCard({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      style={style}
      className={`overflow-hidden rounded-[30px] border border-white/70 bg-white/90 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.22)] backdrop-blur dark:border-gray-800/80 dark:bg-gray-900/90 ${className}`}
    >
      {children}
    </div>
  )
}

function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone,
}: {
  label: string
  value: string | number
  subtitle?: string
  icon: React.ElementType
  tone: string
}) {
  return (
    <div className={`relative overflow-hidden rounded-[26px] border border-white/70 bg-gradient-to-br ${tone} p-4 shadow-[0_18px_45px_-28px_rgba(15,23,42,0.45)] dark:border-white/10`}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500/80 dark:text-white/70">{label}</p>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>}
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-white/80 shadow-sm dark:bg-white/10">
          <Icon className="h-5 w-5 text-gray-700 dark:text-white" />
        </div>
      </div>
    </div>
  )
}

export default function AdminGamificationPage() {
  const [mounted, setMounted] = useState(false)

  const { data: leaderboard, isLoading: lbLoading } = useQuery({
    queryKey: ['admin-leaderboard'],
    queryFn: () => gamificationApi.leaderboard({ scope: 'global', period: 'all_time' }),
  })

  const { data: levels } = useQuery({
    queryKey: ['gamification-levels'],
    queryFn: gamificationApi.levels,
  })

  useEffect(() => {
    setMounted(true)
  }, [])

  const entries = leaderboard?.entries ?? []
  const topUser = entries[0]
  const totalPoints = entries.reduce((sum, e) => sum + e.points, 0)

  return (
    <div className="max-w-7xl space-y-6 pb-8">
      <section className={`relative overflow-hidden rounded-[34px] border border-amber-100 bg-gradient-to-br from-[#fffaf2] via-white to-[#f6fbff] p-6 shadow-[0_30px_90px_-40px_rgba(245,158,11,0.28)] transition-all duration-700 dark:border-amber-900/30 dark:from-[#17130b] dark:via-[#101826] dark:to-[#111827] ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'}`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.16),transparent_22%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.12),transparent_20%)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-xl shadow-amber-500/25">
                <Trophy className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-950 dark:text-white">Геймификация</h1>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Баллы, уровни и глобальный рейтинг в современном rounded-интерфейсе</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <Users className="h-3.5 w-3.5 text-sky-500" />
                {entries.length} участников
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <Award className="h-3.5 w-3.5 text-emerald-500" />
                {levels?.length ?? 0} уровней
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                {formatPoints(totalPoints)} всего
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
            <div className="rounded-[26px] border border-white/70 bg-white/85 p-4 shadow-sm dark:border-white/10 dark:bg-gray-800/75">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-400">Мотивация</p>
              <p className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">Прозрачная шкала роста</p>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Быстро видно лидеров, объём баллов и прогрессию по уровням.</p>
            </div>
            <div className="rounded-[26px] border border-white/70 bg-gray-950 p-4 text-white shadow-[0_20px_50px_-34px_rgba(15,23,42,0.7)] dark:border-white/10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">Обзор</p>
              <p className="mt-2 text-lg font-semibold">Одна панель</p>
              <p className="mt-1 text-sm text-white/60">Ключевые показатели и глобальный рейтинг собраны на одном экране.</p>
            </div>
          </div>
        </div>
      </section>

      <div className={`grid gap-3 sm:grid-cols-2 xl:grid-cols-4 transition-all duration-700 delay-100 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
        <StatCard label="Участники" value={entries.length} icon={Users} tone="from-sky-50 via-white to-blue-100/70 dark:from-sky-950/20 dark:via-gray-900 dark:to-blue-900/10" />
        <StatCard label="Топ баллов" value={formatPoints(topUser?.points ?? 0)} subtitle={topUser?.user_name ?? 'Нет данных'} icon={Trophy} tone="from-amber-50 via-white to-orange-100/70 dark:from-amber-950/20 dark:via-gray-900 dark:to-orange-900/10" />
        <StatCard label="Всего баллов" value={formatPoints(totalPoints)} icon={Zap} tone="from-violet-50 via-white to-purple-100/70 dark:from-violet-950/20 dark:via-gray-900 dark:to-purple-900/10" />
        <StatCard label="Уровни" value={levels?.length ?? 0} icon={Award} tone="from-emerald-50 via-white to-teal-100/70 dark:from-emerald-950/20 dark:via-gray-900 dark:to-teal-900/10" />
      </div>

      {levels && levels.length > 0 && (
        <SurfaceCard className={`transition-all duration-700 delay-150 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
          <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="h-9 w-1.5 rounded-full bg-gradient-to-b from-amber-400 to-orange-500" />
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Уровни</h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Шкала прогрессии и диапазоны баллов для каждого уровня.</p>
              </div>
              <span className="ml-auto rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                {levels.length} уровней
              </span>
            </div>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {levels.map((level, index) => (
                <div
                  key={level.id}
                  className="group relative overflow-hidden rounded-[24px] border border-gray-100 bg-gradient-to-br from-white to-amber-50/50 p-4 text-center transition-all duration-300 hover:-translate-y-0.5 hover:shadow-sm dark:border-gray-800 dark:from-gray-900 dark:to-amber-950/10 animate-in fade-in slide-in-from-bottom-2"
                  style={{ animationDelay: `${index * 45}ms`, animationFillMode: 'both' }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-amber-50/0 to-amber-100/0 transition-colors duration-300 group-hover:from-amber-50/60 group-hover:to-orange-50/60 dark:group-hover:from-amber-950/10 dark:group-hover:to-orange-950/10" />
                  <div className="relative">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-400">Уровень {level.level_number}</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{level.name_ru}</p>
                    <p className="mt-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      {formatPoints(level.min_points)} — {formatPoints(level.max_points)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SurfaceCard>
      )}

      <SurfaceCard className={`transition-all duration-700 delay-200 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
        <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="h-9 w-1.5 rounded-full bg-gradient-to-b from-emerald-500 to-green-600" />
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Глобальный рейтинг</h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Полная таблица участников с текущими баллами и позициями.</p>
            </div>
          </div>
        </div>
        <div className="p-2">
          {lbLoading ? (
            <div className="space-y-2 p-4">
              {Array(10).fill(0).map((_, i) => <Skeleton key={i} className="h-14 rounded-[18px]" />)}
            </div>
          ) : (
            <div className="overflow-hidden rounded-[24px]">
              <LeaderboardTable entries={entries} />
            </div>
          )}
        </div>
      </SurfaceCard>
    </div>
  )
}
