'use client'

import { useAuthStore } from '@/lib/stores/auth'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useMyGamification } from '@/lib/hooks/useGamification'
import { formatPoints } from '@/lib/utils/format'
import { cn } from '@/lib/utils'
import {
  Trophy, Star, Flame, BookOpen, ShieldCheck, ArrowUpRight,
  User, Phone, Briefcase, MapPin, Award, ChevronRight, Target,
  Sparkles, MessageCircle,
} from 'lucide-react'
import { useMyCourseProgress } from '@/lib/hooks/useCourses'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { ADMIN_ROLES } from '@/lib/types/auth'
import Link from 'next/link'

const ROLE_LABELS: Record<string, { ru: string; tj: string }> = {
  learner:     { ru: 'Сотрудник',               tj: 'Корманд' },
  sys_admin:   { ru: 'Системный администратор', tj: 'Администратори система' },
  ld_admin:    { ru: 'Администратор обучения',  tj: 'Администратори таълим' },
  hr_admin:    { ru: 'HR администратор',        tj: 'HR администратор' },
  store_admin: { ru: 'Администратор магазина',  tj: 'Администратори мағоза' },
  director:    { ru: 'Директор',                tj: 'Директор' },
}

const LABELS = {
  profile:       { ru: 'Мой профиль',              tj: 'Профили ман' },
  active:        { ru: 'Активен',                  tj: 'Фаъол' },
  inactive:      { ru: 'Неактивен',                tj: 'Ғайрифаъол' },
  points:        { ru: 'Баллы',                    tj: 'Баллҳо' },
  level:         { ru: 'Уровень',                  tj: 'Сатҳ' },
  level_prefix:  { ru: 'Уровень',                  tj: 'Сатҳ' },
  completed:     { ru: 'Завершено',                tj: 'Анҷом ёфт' },
  streak:        { ru: 'Дней подряд',              tj: 'Рӯзҳои пайдарпай' },
  streak_unit:   { ru: 'дн.',                      tj: 'р.' },
  account_info:  { ru: 'Информация об аккаунте',   tj: 'Маълумоти аккаунт' },
  full_name:     { ru: 'Полное имя',               tj: 'Номи пурра' },
  phone:         { ru: 'Телефон',                  tj: 'Телефон' },
  role:          { ru: 'Роль',                     tj: 'Нақш' },
  store:         { ru: 'Магазин',                  tj: 'Мағоза' },
  active_c:      { ru: 'Активных курсов',          tj: 'Курсҳои фаъол' },
  completed_c:   { ru: 'Завершённых курсов',       tj: 'Курсҳои анҷомёфта' },
  admin_panel:   { ru: 'Панель администратора',    tj: 'Панели администратор' },
  admin_desc:    { ru: 'Перейти к управлению платформой', tj: 'Ба идоракунии платформа гузаред' },
  your_level:    { ru: 'Ваш уровень',             tj: 'Сатҳи шумо' },
  to_next:       { ru: '% до следующего уровня',   tj: '% то сатҳи навбатӣ' },
  quick_actions: { ru: 'Быстрые действия',         tj: 'Амалҳои зуд' },
  catalog:       { ru: 'Каталог курсов',           tj: 'Каталоги курсҳо' },
  gamification:  { ru: 'Геймификация',             tj: 'Геймификасия' },
  my_learning:   { ru: 'Моё обучение',             tj: 'Таълими ман' },
  messenger:     { ru: 'Сообщения',                tj: 'Паёмҳо' },
}

export default function ProfilePage() {
  const { user } = useAuthStore()
  const { lang } = useLang()
  const { data: gamification, isLoading: gamLoading } = useMyGamification()
  const { data: courseProgressList, isLoading: coursesLoading } = useMyCourseProgress()

  if (!user) return null

  const isAdmin = ADMIN_ROLES.includes(user.system_role as typeof ADMIN_ROLES[number])

  const initials = (user.full_name ?? user.full_name_ru ?? '')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const completed = courseProgressList?.filter(p => p.completed_at).length ?? 0
  const active    = courseProgressList?.filter(p => !p.completed_at).length ?? 0

  // Role label: try system_role first, then role, then role_name as fallback
  const roleKey   = user.system_role ?? user.role
  const roleLabel = ROLE_LABELS[roleKey]
    ? t(ROLE_LABELS[roleKey], lang)
    : (user.role_name ?? roleKey)

  const levelProgress = gamification?.progress_to_next ?? 0

  return (
    <div className="space-y-7 max-w-4xl mx-auto animate-in fade-in duration-500">

      {/* ── Admin panel banner ── */}
      {isAdmin && (
        <Link href="/admin/dashboard">
          <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 p-6 text-white cursor-pointer hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/30 transition-all duration-300 mb-1 animate-in fade-in slide-in-from-bottom-2">
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-white/5 blur-2xl pointer-events-none" />
            <div className="relative flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0 border border-white/20 group-hover:scale-110 transition-transform duration-300">
                  <ShieldCheck className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{t(LABELS.admin_panel, lang)}</p>
                  <p className="text-emerald-200 text-xs mt-0.5">{t(LABELS.admin_desc, lang)}</p>
                </div>
              </div>
              <ArrowUpRight className="h-5 w-5 text-white/70 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 flex-shrink-0" />
            </div>
          </div>
        </Link>
      )}

      {/* ── Hero Profile Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-green-500 to-teal-500 p-6 md:p-8 text-white shadow-xl shadow-emerald-500/20 animate-in fade-in slide-in-from-bottom-2 duration-500">
        {/* Decorative blobs */}
        <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute top-6 right-24 w-14 h-14 rounded-full bg-white/5" />
        <div className="absolute bottom-6 left-1/2 w-20 h-20 rounded-full bg-teal-400/20 blur-2xl" />

        <div className="relative flex flex-col md:flex-row md:items-center gap-6">
          {/* Avatar + Info */}
          <div className="flex items-start gap-5 flex-1">
            <Avatar className="h-24 w-24 ring-4 ring-white/25 shadow-lg flex-shrink-0">
              <AvatarImage src={user.avatar_url ?? undefined} />
              <AvatarFallback className="text-3xl bg-white/15 text-white font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <p className="text-green-100/90 text-sm font-medium mb-1 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                {t(LABELS.profile, lang)}
              </p>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight truncate">
                {user.full_name ?? user.full_name_ru}
              </h1>
              {user.full_name_tj && (
                <p className="text-green-100/70 text-sm mt-0.5">{user.full_name_tj}</p>
              )}

              <div className="flex flex-wrap gap-2 mt-3">
                <Badge className="bg-white/15 text-white border border-white/20 hover:bg-white/25">
                  <Briefcase className="h-3 w-3 mr-1" />
                  {roleLabel}
                </Badge>
                {user.store_name && (
                  <Badge className="bg-white/10 text-green-100 border border-white/15 hover:bg-white/20">
                    <MapPin className="h-3 w-3 mr-1" />
                    {user.store_name}
                  </Badge>
                )}
                <Badge className={cn(
                  'border',
                  user.is_active
                    ? 'bg-emerald-300/20 text-emerald-100 border-emerald-300/30'
                    : 'bg-red-400/20 text-red-200 border-red-400/30'
                )}>
                  <span className={cn(
                    'w-1.5 h-1.5 rounded-full mr-1.5 animate-pulse',
                    user.is_active ? 'bg-emerald-300' : 'bg-red-400'
                  )} />
                  {user.is_active ? t(LABELS.active, lang) : t(LABELS.inactive, lang)}
                </Badge>
              </div>

              <p className="text-green-100/60 text-sm mt-2 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                {user.phone}
              </p>
            </div>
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
          label={t(LABELS.completed, lang)}
          value={coursesLoading ? null : String(completed)}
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
          label={t(LABELS.level, lang)}
          value={gamLoading ? null : String(gamification?.level ?? 1)}
          gradient="from-violet-400 to-purple-600"
          textColor="text-violet-600 dark:text-violet-400"
          blobColor="bg-violet-100 dark:bg-violet-800/30"
          hoverShadow="hover:shadow-violet-200/60 dark:hover:shadow-violet-900/40"
          hoverBorder="hover:border-t-violet-400 dark:hover:border-t-violet-500"
          overlayGradient="from-violet-50/60 dark:from-violet-900/15"
          delay={180}
        />
      </div>

      {/* ── Account Info ── */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full" />
          <h2 className="text-lg font-bold bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
            {t(LABELS.account_info, lang)}
          </h2>
        </div>

        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden">
          {[
            { icon: User,      label: t(LABELS.full_name, lang),  value: user.full_name ?? user.full_name_ru },
            { icon: Phone,     label: t(LABELS.phone, lang),      value: user.phone },
            { icon: Briefcase, label: t(LABELS.role, lang),       value: roleLabel },
            { icon: MapPin,    label: t(LABELS.store, lang),      value: user.store_name ?? '—' },
            { icon: BookOpen,  label: t(LABELS.active_c, lang),   value: String(active) },
            { icon: Award,     label: t(LABELS.completed_c, lang), value: String(completed) },
          ].map((row, i, arr) => (
            <div
              key={row.label}
              className={cn(
                'flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30 animate-in fade-in slide-in-from-bottom-1',
                i < arr.length - 1 && 'border-b border-gray-100 dark:border-gray-700/50'
              )}
              style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                  <row.icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <span className="text-sm text-gray-500 dark:text-gray-400">{row.label}</span>
              </div>
              <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{row.value}</span>
            </div>
          ))}
        </div>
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
              href: '/my-learning', icon: Target, label: t(LABELS.my_learning, lang),
              iconBg: 'bg-teal-100 dark:bg-teal-900/40', iconColor: 'text-teal-600 dark:text-teal-400',
              hoverBorder: 'hover:border-t-teal-400 dark:hover:border-t-teal-500',
              hoverGlow: 'hover:shadow-teal-100/80 dark:hover:shadow-teal-900/40',
            },
            {
              href: '/messenger', icon: MessageCircle, label: t(LABELS.messenger, lang),
              iconBg: 'bg-sky-100 dark:bg-sky-900/40', iconColor: 'text-sky-600 dark:text-sky-400',
              hoverBorder: 'hover:border-t-sky-400 dark:hover:border-t-sky-500',
              hoverGlow: 'hover:shadow-sky-100/80 dark:hover:shadow-sky-900/40',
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
