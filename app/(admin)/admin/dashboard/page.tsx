'use client'

import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/lib/api/dashboard'
import { StatsCard } from '@/components/admin/StatsCard'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/stores/auth'
import { cn } from '@/lib/utils'
import {
  Users, BookOpen, Trophy, Target, Store, Activity,
  Sparkles, TrendingUp, ChevronRight, ArrowUpRight,
} from 'lucide-react'
import { formatPoints } from '@/lib/utils/format'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import Link from 'next/link'

export default function AdminDashboardPage() {
  const { data: overview, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => dashboardApi.executive(),
  })
  const { user } = useAuthStore()
  const firstName = user?.full_name?.split(' ')[0] ?? ''

  return (
    <div className="space-y-7 max-w-7xl mx-auto">

      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-green-500 to-teal-500 p-6 md:p-8 text-white shadow-xl shadow-emerald-500/20">
        <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute top-6 right-24 w-14 h-14 rounded-full bg-white/5" />
        <div className="absolute bottom-6 left-1/2 w-20 h-20 rounded-full bg-teal-400/20 blur-2xl" />

        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-green-100/90 text-sm font-medium mb-1 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Панель администратора
            </p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{firstName}!</h1>
            <p className="text-green-100/80 mt-2 text-sm md:text-base max-w-md leading-relaxed">
              Управление платформой Paykar ILM — пользователи, курсы, аналитика
            </p>
          </div>

          <div className="flex-shrink-0 bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 min-w-[175px] shadow-inner">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-5 h-5 rounded-full bg-green-300/30 flex items-center justify-center">
                <TrendingUp className="h-3 w-3 text-green-200" />
              </div>
              <span className="text-xs text-green-100/80 font-medium">Платформа</span>
            </div>
            {isLoading ? (
              <Skeleton className="h-8 w-28 bg-white/20 mb-2" />
            ) : (
              <>
                <p className="text-2xl font-bold leading-none mb-1">{overview?.total_users ?? 0}</p>
                <p className="text-xs text-green-200/70">{overview?.active_users ?? 0} активных сотрудников</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => (
            <div key={i} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5">
              <Skeleton className="h-10 w-10 rounded-xl mb-3" />
              <Skeleton className="h-3 w-24 mb-2" />
              <Skeleton className="h-7 w-16" />
            </div>
          ))
        ) : (
          <>
            <StatsCard
              title="Пользователей"
              value={overview?.total_users ?? 0}
              subtitle={`${overview?.active_users ?? 0} активных`}
              icon={<Users className="h-5 w-5" />}
              gradient="from-emerald-400 to-green-600"
              textColor="text-emerald-600 dark:text-emerald-400"
              blobColor="bg-emerald-100 dark:bg-emerald-800/30"
              hoverShadow="hover:shadow-emerald-200/60 dark:hover:shadow-emerald-900/40"
              hoverBorder="hover:border-t-emerald-400 dark:hover:border-t-emerald-500"
              overlayGradient="from-emerald-50/60 dark:from-emerald-900/15"
            />
            <StatsCard
              title="Курсы"
              value={overview?.published_courses ?? 0}
              subtitle={`из ${overview?.total_courses ?? 0} всего`}
              icon={<BookOpen className="h-5 w-5" />}
              gradient="from-sky-400 to-blue-500"
              textColor="text-sky-600 dark:text-sky-400"
              blobColor="bg-sky-100 dark:bg-sky-800/30"
              hoverShadow="hover:shadow-sky-200/60 dark:hover:shadow-sky-900/40"
              hoverBorder="hover:border-t-sky-400 dark:hover:border-t-sky-500"
              overlayGradient="from-sky-50/60 dark:from-sky-900/15"
            />
            <StatsCard
              title="Ср. завершение"
              value={`${Math.round(overview?.avg_completion_rate ?? 0)}%`}
              icon={<Target className="h-5 w-5" />}
              gradient="from-violet-400 to-purple-600"
              textColor="text-violet-600 dark:text-violet-400"
              blobColor="bg-violet-100 dark:bg-violet-800/30"
              hoverShadow="hover:shadow-violet-200/60 dark:hover:shadow-violet-900/40"
              hoverBorder="hover:border-t-violet-400 dark:hover:border-t-violet-500"
              overlayGradient="from-violet-50/60 dark:from-violet-900/15"
            />
            <StatsCard
              title="Выдано баллов"
              value={formatPoints(overview?.total_points_issued ?? 0)}
              icon={<Trophy className="h-5 w-5" />}
              gradient="from-amber-400 to-orange-500"
              textColor="text-amber-600 dark:text-amber-400"
              blobColor="bg-amber-100 dark:bg-amber-800/30"
              hoverShadow="hover:shadow-amber-200/60 dark:hover:shadow-amber-900/40"
              hoverBorder="hover:border-t-amber-400 dark:hover:border-t-amber-500"
              overlayGradient="from-amber-50/60 dark:from-amber-900/15"
            />
          </>
        )}
      </div>

      {/* ── Quick Actions ── */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full" />
          <h2 className="text-lg font-bold bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
            Быстрые действия
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              href: '/admin/users', icon: Users, label: 'Пользователи',
              iconBg: 'bg-emerald-100 dark:bg-emerald-900/40', iconColor: 'text-emerald-600 dark:text-emerald-400',
              hoverBorder: 'hover:border-t-emerald-400', hoverGlow: 'hover:shadow-emerald-100/80',
            },
            {
              href: '/admin/courses', icon: BookOpen, label: 'Курсы',
              iconBg: 'bg-sky-100 dark:bg-sky-900/40', iconColor: 'text-sky-600 dark:text-sky-400',
              hoverBorder: 'hover:border-t-sky-400', hoverGlow: 'hover:shadow-sky-100/80',
            },
            {
              href: '/admin/gamification', icon: Trophy, label: 'Геймификация',
              iconBg: 'bg-amber-100 dark:bg-amber-900/40', iconColor: 'text-amber-600 dark:text-amber-400',
              hoverBorder: 'hover:border-t-amber-400', hoverGlow: 'hover:shadow-amber-100/80',
            },
            {
              href: '/admin/analytics', icon: TrendingUp, label: 'Аналитика',
              iconBg: 'bg-violet-100 dark:bg-violet-900/40', iconColor: 'text-violet-600 dark:text-violet-400',
              hoverBorder: 'hover:border-t-violet-400', hoverGlow: 'hover:shadow-violet-100/80',
            },
          ].map(({ href, icon: Icon, label, iconBg, iconColor, hoverBorder, hoverGlow }) => (
            <Link key={href} href={href}>
              <div className={cn(
                'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                'border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-transparent',
                'p-4 cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300',
                hoverBorder, hoverGlow,
              )}>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300', iconBg)}>
                  <Icon className={cn('h-5 w-5', iconColor)} />
                </div>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">{label}</p>
                <ChevronRight className="absolute bottom-3.5 right-3.5 h-4 w-4 text-gray-300 dark:text-gray-600 group-hover:translate-x-0.5 transition-all duration-200" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Charts ── */}
      {!isLoading && overview?.store_stats && overview.store_stats.length > 0 && (
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full" />
            <h2 className="text-lg font-bold bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
              Статистика по магазинам
            </h2>
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                  <Store className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Завершение по магазинам (%)</p>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={overview.store_stats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="store_name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: unknown) => [`${Math.round(v as number)}%`, 'Завершение']} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                  <defs>
                    <linearGradient id="emerald-bar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" /><stop offset="100%" stopColor="#10b981" />
                    </linearGradient>
                  </defs>
                  <Bar dataKey="avg_completion" fill="url(#emerald-bar)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-teal-400 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center">
                  <Activity className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                </div>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Пользователи по магазинам</p>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={overview.store_stats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="store_name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                  <defs>
                    <linearGradient id="teal-bar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2dd4bf" /><stop offset="100%" stopColor="#0d9488" />
                    </linearGradient>
                  </defs>
                  <Bar dataKey="users_count" fill="url(#teal-bar)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ── Store table ── */}
      {!isLoading && overview?.store_stats && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full" />
              <h2 className="text-lg font-bold bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
                Сравнение магазинов
              </h2>
            </div>
            <Link href="/admin/analytics" className="group flex items-center gap-1 text-sm text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 font-medium transition-colors">
              Подробнее
              <ArrowUpRight className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
            </Link>
          </div>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/80">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Магазин</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Сотрудников</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Завершение</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Баллы</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                {overview.store_stats.map(store => (
                  <tr key={store.store_name} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-900/10 transition-colors duration-150">
                    <td className="px-5 py-3.5 font-medium text-gray-800 dark:text-gray-200">{store.store_name}</td>
                    <td className="px-5 py-3.5 text-right text-gray-600 dark:text-gray-400">{store.users_count}</td>
                    <td className="px-5 py-3.5 text-right">
                      <span className={cn('font-semibold tabular-nums',
                        store.avg_completion >= 70 ? 'text-emerald-600 dark:text-emerald-400'
                          : store.avg_completion >= 40 ? 'text-amber-600 dark:text-amber-400'
                          : 'text-red-500 dark:text-red-400'
                      )}>{Math.round(store.avg_completion)}%</span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-gray-600 dark:text-gray-400 tabular-nums">{formatPoints(store.total_points)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
