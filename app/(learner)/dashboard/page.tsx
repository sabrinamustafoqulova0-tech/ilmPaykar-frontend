'use client'

import { useMyGamification } from '@/lib/hooks/useGamification'
import { useMyCourseProgress } from '@/lib/hooks/useCourses'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPoints } from '@/lib/utils/format'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { cn } from '@/lib/utils'
import {
  Trophy, BookOpen, Flame, Star,
  ChevronRight, Zap, Target, Award, ArrowUpRight, Sparkles, ShieldCheck,
} from 'lucide-react'
import Link from 'next/link'
import { useAuthStore } from '@/lib/stores/auth'
import { useCourses } from '@/lib/hooks/useCourses'
import { ADMIN_ROLES } from '@/lib/types/auth'

const LABELS = {
  welcome:              { ru: 'Добро пожаловать назад 👋', tj: 'Хуш омадед 👋' },
  hero_desc:            { ru: 'Продолжайте обучение и достигайте новых высот вместе с Paykar ILM', tj: 'Таълимро идома диҳед ва бо Paykar ILM ба баландиҳои нав расед' },
  your_level:           { ru: 'Ваш уровень', tj: 'Сатҳи шумо' },
  level_prefix:         { ru: 'Уровень', tj: 'Сатҳ' },
  to_next:              { ru: '% до следующего уровня', tj: '% то сатҳи навбатӣ' },
  points:               { ru: 'Баллы', tj: 'Баллҳо' },
  streak:               { ru: 'Дней подряд', tj: 'Рӯзҳои пайдарпай' },
  streak_unit:          { ru: 'дн.', tj: 'р.' },
  active_courses:       { ru: 'Активных курсов', tj: 'Курсҳои фаъол' },
  completed:            { ru: 'Завершено', tj: 'Анҷом ёфт' },
  active_courses_title: { ru: 'Активные курсы', tj: 'Курсҳои фаъол' },
  all_courses:          { ru: 'Все курсы', tj: 'Ҳамаи курсҳо' },
  quick_actions:        { ru: 'Быстрые действия', tj: 'Амалҳои зуд' },
  catalog:              { ru: 'Каталог курсов', tj: 'Каталоги курсҳо' },
  gamification:         { ru: 'Геймификация', tj: 'Геймификасия' },
  news:                 { ru: 'Новости', tj: 'Хабарҳо' },
  my_learning:          { ru: 'Моё обучение', tj: 'Таълими ман' },
  progress:             { ru: 'Прогресс', tj: 'Пешрафт' },
  deadline:             { ru: 'Дедлайн:', tj: 'Мӯҳлат:' },
  no_courses:           { ru: 'Курсов пока нет', tj: 'Ҳоло курсҳо нест' },
  no_courses_desc:      { ru: 'Запишитесь на курс и начните обучение прямо сейчас', tj: 'Ба курс сабт шавед ва ҳозир таълимро оғоз кунед' },
  go_courses:           { ru: 'Перейти к курсам', tj: 'Ба курсҳо гузаред' },
  admin_panel:          { ru: 'Перейти в панель администратора', tj: 'Ба панели администратор гузаред' },
  admin_desc:           { ru: 'Управление платформой и административные инструменты', tj: 'Идоракунии платформа ва абзорҳои маъмурӣ' },
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const { lang } = useLang()
  const { data: gamification, isLoading: gamLoading } = useMyGamification()
  const { data: courseProgressList, isLoading: enrollLoading } = useMyCourseProgress()
  const { data: courseListData } = useCourses({ page_size: 100 })
  const courseTitleMap = new Map(courseListData?.items?.map(c => [c.id, c]) ?? [])

  const activeEnrollments = courseProgressList?.filter((p) => !p.completed_at) ?? []
  const completedCount    = courseProgressList?.filter((p) => !!p.completed_at).length ?? 0
  const firstName         = user?.full_name?.split(' ')[0] ?? ''
  const levelProgress     = gamification?.progress_to_next ?? 0
  const isAdmin           = !!user && ADMIN_ROLES.includes(user.system_role as typeof ADMIN_ROLES[number])

  return (
    <div className="space-y-7 max-w-6xl mx-auto animate-in fade-in duration-500">

      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-green-500 to-teal-500 p-6 md:p-8 text-white shadow-xl shadow-emerald-500/20 animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute top-6 right-24 w-14 h-14 rounded-full bg-white/5" />
        <div className="absolute bottom-6 left-1/2 w-20 h-20 rounded-full bg-teal-400/20 blur-2xl" />

        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-green-100/90 text-sm font-medium mb-1 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {t(LABELS.welcome, lang)}
            </p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{firstName}!</h1>
            <p className="text-green-100/80 mt-2 text-sm md:text-base max-w-md leading-relaxed">
              {t(LABELS.hero_desc, lang)}
            </p>
            {isAdmin && (
              <Link
                href="/admin/dashboard"
                className="group mt-4 inline-flex max-w-md items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-left backdrop-blur-sm transition-all duration-300 hover:bg-white/15 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/10"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                  <ShieldCheck className="h-5 w-5 text-white" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">
                    {t(LABELS.admin_panel, lang)}
                  </span>
                  <span className="mt-0.5 block text-xs text-green-100/75">
                    {t(LABELS.admin_desc, lang)}
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 flex-shrink-0 text-white/70 transition-all duration-200 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
          </div>

          {/* Level badge */}
          <div className="flex-shrink-0 bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 min-w-[175px] shadow-inner">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-5 h-5 rounded-full bg-yellow-400/30 flex items-center justify-center">
                <Star className="h-3 w-3 text-yellow-300" />
              </div>
              <span className="text-xs text-green-100/80 font-medium">{t(LABELS.your_level, lang)}</span>
            </div>
            {gamLoading ? (
              <Skeleton className="h-8 w-28 bg-white/20 mb-3" />
            ) : (
              <>
                <p className="text-2xl font-bold leading-none mb-3">
                  {gamification?.level_name_ru ?? `${t(LABELS.level_prefix, lang)} ${gamification?.level ?? 1}`}
                </p>
                <div className="space-y-1">
                  <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-yellow-300 to-amber-400 rounded-full transition-all duration-1000 shadow-sm"
                      style={{ width: `${levelProgress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-green-100/70">{levelProgress}{t(LABELS.to_next, lang)}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Trophy className="h-5 w-5" />}
          label={t(LABELS.points, lang)}
          value={gamLoading ? null : formatPoints(gamification?.total_points ?? 0)}
          gradient="from-amber-400 to-orange-500"
          textColor="text-amber-600 dark:text-amber-400"
          blobColor="bg-amber-100 dark:bg-amber-800/30"
          hoverShadow="hover:shadow-amber-200/60 dark:hover:shadow-amber-900/40"
          hoverBorder="hover:border-t-amber-400 dark:hover:border-t-amber-500"
          overlayGradient="from-amber-50/60 dark:from-amber-900/15"
          delay={0}
        />
        <StatCard
          icon={<Flame className="h-5 w-5" />}
          label={t(LABELS.streak, lang)}
          value={gamLoading ? null : `${gamification?.streak_days ?? 0} ${t(LABELS.streak_unit, lang)}`}
          gradient="from-rose-400 to-pink-500"
          textColor="text-rose-600 dark:text-rose-400"
          blobColor="bg-rose-100 dark:bg-rose-800/30"
          hoverShadow="hover:shadow-rose-200/60 dark:hover:shadow-rose-900/40"
          hoverBorder="hover:border-t-rose-400 dark:hover:border-t-rose-500"
          overlayGradient="from-rose-50/60 dark:from-rose-900/15"
          delay={60}
        />
        <StatCard
          icon={<BookOpen className="h-5 w-5" />}
          label={t(LABELS.active_courses, lang)}
          value={enrollLoading ? null : String(activeEnrollments.length)}
          gradient="from-emerald-400 to-green-600"
          textColor="text-emerald-600 dark:text-emerald-400"
          blobColor="bg-emerald-100 dark:bg-emerald-800/30"
          hoverShadow="hover:shadow-emerald-200/60 dark:hover:shadow-emerald-900/40"
          hoverBorder="hover:border-t-emerald-400 dark:hover:border-t-emerald-500"
          overlayGradient="from-emerald-50/60 dark:from-emerald-900/15"
          delay={120}
        />
        <StatCard
          icon={<Award className="h-5 w-5" />}
          label={t(LABELS.completed, lang)}
          value={enrollLoading ? null : String(completedCount)}
          gradient="from-violet-400 to-purple-600"
          textColor="text-violet-600 dark:text-violet-400"
          blobColor="bg-violet-100 dark:bg-violet-800/30"
          hoverShadow="hover:shadow-violet-200/60 dark:hover:shadow-violet-900/40"
          hoverBorder="hover:border-t-violet-400 dark:hover:border-t-violet-500"
          overlayGradient="from-violet-50/60 dark:from-violet-900/15"
          delay={180}
        />
      </div>

      {/* ── Active Courses ── */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full" />
            <h2 className="text-lg font-bold bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
              {t(LABELS.active_courses_title, lang)}
            </h2>
          </div>
          <Link
            href="/courses"
            className="group flex items-center gap-1 text-sm text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium transition-colors"
          >
            {t(LABELS.all_courses, lang)}
            <ArrowUpRight className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
          </Link>
        </div>

        {/* Show empty state while loading too — courses animate in when ready */}
        {activeEnrollments.length === 0 ? (
          <EmptyState lang={lang} loading={enrollLoading} />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {activeEnrollments.slice(0, 4).map((p: any, i: number) => (
              <CourseCard key={p.id} courseProgress={p} lang={lang} courseTitleMap={courseTitleMap} delay={i * 60} />
            ))}
          </div>
        )}
      </div>

      {/* ── Quick Actions ── */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full" />
          <h2 className="text-lg font-bold bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
            {t(LABELS.quick_actions, lang)}
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              href: '/courses', icon: BookOpen, label: t(LABELS.catalog, lang),
              iconBg: 'bg-emerald-100 dark:bg-emerald-900/40', iconColor: 'text-emerald-600 dark:text-emerald-400',
              hoverBorder: 'hover:border-t-emerald-400 dark:hover:border-t-emerald-500',
              hoverGlow: 'hover:shadow-emerald-100/80 dark:hover:shadow-emerald-900/40',
            },
            {
              href: '/gamification', icon: Trophy, label: t(LABELS.gamification, lang),
              iconBg: 'bg-amber-100 dark:bg-amber-900/40', iconColor: 'text-amber-600 dark:text-amber-400',
              hoverBorder: 'hover:border-t-amber-400 dark:hover:border-t-amber-500',
              hoverGlow: 'hover:shadow-amber-100/80 dark:hover:shadow-amber-900/40',
            },
            {
              href: '/news', icon: Zap, label: t(LABELS.news, lang),
              iconBg: 'bg-sky-100 dark:bg-sky-900/40', iconColor: 'text-sky-600 dark:text-sky-400',
              hoverBorder: 'hover:border-t-sky-400 dark:hover:border-t-sky-500',
              hoverGlow: 'hover:shadow-sky-100/80 dark:hover:shadow-sky-900/40',
            },
            {
              href: '/my-learning', icon: Target, label: t(LABELS.my_learning, lang),
              iconBg: 'bg-violet-100 dark:bg-violet-900/40', iconColor: 'text-violet-600 dark:text-violet-400',
              hoverBorder: 'hover:border-t-violet-400 dark:hover:border-t-violet-500',
              hoverGlow: 'hover:shadow-violet-100/80 dark:hover:shadow-violet-900/40',
            },
          ].map(({ href, icon: Icon, label, iconBg, iconColor, hoverBorder, hoverGlow }, i) => (
            <Link key={href} href={href}>
              <div
                className={cn(
                  'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                  'border border-gray-100 dark:border-gray-700',
                  'border-t-[3px] border-t-transparent',
                  'p-4 cursor-pointer',
                  'hover:shadow-lg hover:-translate-y-0.5',
                  'transition-all duration-300 animate-in fade-in slide-in-from-bottom-2',
                  hoverBorder, hoverGlow,
                )}
                style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
              >
                <div className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center mb-3',
                  'group-hover:scale-110 transition-transform duration-300',
                  iconBg,
                )}>
                  <Icon className={cn('h-5 w-5', iconColor)} />
                </div>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 leading-tight">{label}</p>
                <ChevronRight className="absolute bottom-3.5 right-3.5 h-4 w-4 text-gray-300 dark:text-gray-600 group-hover:text-gray-400 dark:group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all duration-200" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─────────────────── Stat Card ─────────────────── */
function StatCard({
  icon, label, value,
  gradient, textColor, blobColor,
  hoverShadow, hoverBorder, overlayGradient, delay = 0,
}: {
  icon: React.ReactNode
  label: string
  value: string | null
  gradient: string
  textColor: string
  blobColor: string
  hoverShadow: string
  hoverBorder: string
  overlayGradient: string
  delay?: number
}) {
  return (
    <div className={cn(
      'group relative overflow-hidden rounded-2xl',
      'bg-white dark:bg-gray-800',
      'border border-gray-100 dark:border-gray-700',
      'border-t-[3px] border-t-transparent',
      'p-5 shadow-sm',
      'hover:shadow-xl hover:-translate-y-1',
      'transition-all duration-300 ease-out animate-in fade-in slide-in-from-bottom-2',
      hoverShadow, hoverBorder,
    )}
    style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}>
      {/* Gradient overlay — fades in on hover */}
      <div className={cn(
        'absolute inset-0 bg-gradient-to-br to-transparent',
        'opacity-0 group-hover:opacity-100',
        'transition-opacity duration-300 pointer-events-none rounded-2xl',
        overlayGradient,
      )} />

      {/* Corner blob */}
      <div className={cn(
        'absolute -top-6 -right-6 w-20 h-20 rounded-full',
        'opacity-50 group-hover:opacity-80 group-hover:scale-125',
        'transition-all duration-500',
        blobColor,
      )} />

      {/* Icon */}
      <div className={cn(
        'relative w-10 h-10 rounded-xl',
        'bg-gradient-to-br', gradient,
        'flex items-center justify-center text-white mb-3',
        'shadow-sm group-hover:shadow-md',
        'group-hover:scale-110 transition-all duration-300',
      )}>
        {icon}
      </div>

      <p className="relative text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">{label}</p>
      {value === null ? (
        <Skeleton className="h-7 w-20 mt-1" />
      ) : (
        <p className={cn('relative text-2xl font-bold truncate', textColor)}>{value}</p>
      )}
    </div>
  )
}

/* ─────────────────── Course Card ─────────────────── */
function CourseCard({
  courseProgress,
  lang,
  courseTitleMap,
  delay = 0,
}: {
  courseProgress: any
  lang: 'ru' | 'tj'
  courseTitleMap: Map<number, any>
  delay?: number
}) {
  const progress       = Math.round(courseProgress.progress_percent ?? 0)
  const progressLabel  = { ru: 'Прогресс', tj: 'Пешрафт' }
  const nearDone       = progress >= 80

  return (
    <Link href={`/courses/${courseProgress.course_id}`}>
      <div className={cn(
        'group relative bg-white dark:bg-gray-800 rounded-2xl',
        'border border-gray-100 dark:border-gray-700',
        'border-t-[3px] border-t-transparent',
        'p-5 cursor-pointer h-full overflow-hidden',
        'hover:shadow-lg hover:-translate-y-0.5',
        'hover:border-t-emerald-400 dark:hover:border-t-emerald-500',
        'hover:shadow-emerald-100/60 dark:hover:shadow-emerald-900/30',
        'transition-all duration-300 ease-out animate-in fade-in slide-in-from-bottom-2',
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}>
        {/* Subtle hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/40 to-transparent dark:from-emerald-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />

        <div className="relative flex items-start gap-4">
          <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:shadow-md transition-all duration-300">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-800 dark:text-white text-sm line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-200">
              {(() => {
                const course = courseTitleMap.get(courseProgress.course_id)
                if (course) return lang === 'tj' && course.title_tj ? course.title_tj : course.title_ru
                return `Курс #${courseProgress.course_id}`
              })()}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {courseProgress.completed_modules}/{courseProgress.total_modules} {lang === 'ru' ? 'модулей' : 'модулҳо'}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-gray-300 dark:text-gray-600 group-hover:text-emerald-500 flex-shrink-0 mt-0.5 group-hover:translate-x-0.5 transition-all duration-200" />
        </div>

        <div className="relative mt-4">
          <div className="flex justify-between text-xs mb-2">
            <span className="text-gray-500 dark:text-gray-400 font-medium">{t(progressLabel, lang)}</span>
            <span className={cn(
              'font-bold tabular-nums',
              nearDone ? 'text-emerald-500 dark:text-emerald-400' : 'text-gray-600 dark:text-gray-300'
            )}>
              {progress}%
            </span>
          </div>
          <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-700',
                nearDone
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                  : 'bg-gradient-to-r from-emerald-400 to-green-500',
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
          {nearDone && (
            <p className="text-[10px] text-emerald-500 dark:text-emerald-400 mt-1 font-medium">
              {lang === 'ru' ? 'Почти готово!' : 'Қариб тамом!'}
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}

/* ─────────────────── Empty State ─────────────────── */
function EmptyState({ lang, loading }: { lang: 'ru' | 'tj'; loading?: boolean }) {
  return (
    <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-12 flex flex-col items-center justify-center text-center px-6 animate-in fade-in duration-500">
      <div className={cn(
        'w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center mb-4',
        loading && 'animate-pulse',
      )}>
        <BookOpen className={cn('h-8 w-8 text-emerald-400', loading && 'opacity-50')} />
      </div>
      <p className="font-semibold text-gray-700 dark:text-gray-200 mb-1">
        {t({ ru: 'Курсов пока нет', tj: 'Ҳоло курсҳо нест' }, lang)}
      </p>
      <p className="text-gray-400 dark:text-gray-500 text-sm mb-5 max-w-xs">
        {t({ ru: 'Запишитесь на курс и начните обучение прямо сейчас', tj: 'Ба курс сабт шавед ва ҳозир таълимро оғоз кунед' }, lang)}
      </p>
      {!loading && (
        <Link
          href="/courses"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:shadow-lg hover:shadow-emerald-200/60 dark:hover:shadow-emerald-900/50 hover:-translate-y-0.5 transition-all duration-200"
        >
          <BookOpen className="h-4 w-4" />
          {t({ ru: 'Перейти к курсам', tj: 'Ба курсҳо гузаред' }, lang)}
        </Link>
      )}
    </div>
  )
}
