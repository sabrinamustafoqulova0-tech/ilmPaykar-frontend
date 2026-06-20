'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/lib/stores/auth'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import {
  LayoutDashboard, BookOpen, GraduationCap, Newspaper, Route, Award, Zap, Bot, Library,
  MessageSquare, Trophy, User, Bell, X, Sparkles, Gift, ClipboardCheck,
} from 'lucide-react'

/* ─── Per-item colour tokens (all static so Tailwind doesn't purge) ─── */
interface Cls {
  borderL:   string  // border-l colour when active
  iconBg:    string  // icon box bg when active
  iconText:  string  // icon colour when active
  labelText: string  // label colour when active
  dot:       string  // trailing dot bg
}

const NAV_ITEMS: Array<{
  href: string
  label: { ru: string; tj: string }
  icon: React.ElementType
  cls: Cls
}> = [
  {
    href: '/dashboard',
    label: { ru: 'Главная', tj: 'Асосӣ' },
    icon: LayoutDashboard,
    cls: { borderL: 'border-l-emerald-400', iconBg: 'bg-emerald-500/25', iconText: 'text-emerald-300', labelText: 'text-emerald-100', dot: 'bg-emerald-400' },
  },
  {
    href: '/my-learning',
    label: { ru: 'Моё обучение', tj: 'Таълими ман' },
    icon: GraduationCap,
    cls: { borderL: 'border-l-sky-400', iconBg: 'bg-sky-500/25', iconText: 'text-sky-300', labelText: 'text-sky-100', dot: 'bg-sky-400' },
  },
  {
    href: '/courses',
    label: { ru: 'Курсы', tj: 'Курсҳо' },
    icon: BookOpen,
    cls: { borderL: 'border-l-violet-400', iconBg: 'bg-violet-500/25', iconText: 'text-violet-300', labelText: 'text-violet-100', dot: 'bg-violet-400' },
  },
  {
    href: '/learning-paths',
    label: { ru: 'Траектории', tj: 'Траекторияҳо' },
    icon: Route,
    cls: { borderL: 'border-l-indigo-400', iconBg: 'bg-indigo-500/25', iconText: 'text-indigo-300', labelText: 'text-indigo-100', dot: 'bg-indigo-400' },
  },
  {
    href: '/certificates',
    label: { ru: 'Сертификаты', tj: 'Сертификатҳо' },
    icon: Award,
    cls: { borderL: 'border-l-orange-400', iconBg: 'bg-orange-500/25', iconText: 'text-orange-300', labelText: 'text-orange-100', dot: 'bg-orange-400' },
  },
  {
    href: '/grades',
    label: { ru: 'Оценки', tj: 'Баҳоҳо' },
    icon: ClipboardCheck,
    cls: { borderL: 'border-l-teal-400', iconBg: 'bg-teal-500/25', iconText: 'text-teal-300', labelText: 'text-teal-100', dot: 'bg-teal-400' },
  },
  {
    href: '/microlearning',
    label: { ru: 'Микро', tj: 'Микро' },
    icon: Zap,
    cls: { borderL: 'border-l-lime-400', iconBg: 'bg-lime-500/25', iconText: 'text-lime-300', labelText: 'text-lime-100', dot: 'bg-lime-400' },
  },
  {
    href: '/news',
    label: { ru: 'Новости', tj: 'Хабарҳо' },
    icon: Newspaper,
    cls: { borderL: 'border-l-amber-400', iconBg: 'bg-amber-500/25', iconText: 'text-amber-300', labelText: 'text-amber-100', dot: 'bg-amber-400' },
  },
  {
    href: '/ai',
    label: { ru: 'AI Помощник', tj: 'AI Ёрдамчӣ' },
    icon: Bot,
    cls: { borderL: 'border-l-emerald-400', iconBg: 'bg-emerald-500/25', iconText: 'text-emerald-300', labelText: 'text-emerald-100', dot: 'bg-emerald-400' },
  },
  {
    href: '/knowledge-base',
    label: { ru: 'База знаний', tj: 'Пойгоҳи дониш' },
    icon: Library,
    cls: { borderL: 'border-l-sky-400', iconBg: 'bg-sky-500/25', iconText: 'text-sky-300', labelText: 'text-sky-100', dot: 'bg-sky-400' },
  },
  {
    href: '/gift-shop',
    label: { ru: 'Магазин', tj: 'Мағоза' },
    icon: Gift,
    cls: { borderL: 'border-l-rose-400', iconBg: 'bg-rose-500/25', iconText: 'text-rose-300', labelText: 'text-rose-100', dot: 'bg-rose-400' },
  },
  {
    href: '/messenger',
    label: { ru: 'Сообщения', tj: 'Паёмҳо' },
    icon: MessageSquare,
    cls: { borderL: 'border-l-cyan-400', iconBg: 'bg-cyan-500/25', iconText: 'text-cyan-300', labelText: 'text-cyan-100', dot: 'bg-cyan-400' },
  },
  {
    href: '/gamification',
    label: { ru: 'Геймификация', tj: 'Геймификасия' },
    icon: Trophy,
    cls: { borderL: 'border-l-yellow-400', iconBg: 'bg-yellow-500/25', iconText: 'text-yellow-300', labelText: 'text-yellow-100', dot: 'bg-yellow-400' },
  },
  {
    href: '/profile',
    label: { ru: 'Профиль', tj: 'Профил' },
    icon: User,
    cls: { borderL: 'border-l-pink-400', iconBg: 'bg-pink-500/25', iconText: 'text-pink-300', labelText: 'text-pink-100', dot: 'bg-pink-400' },
  },
  {
    href: '/notifications',
    label: { ru: 'Уведомления', tj: 'Огоҳиҳо' },
    icon: Bell,
    cls: { borderL: 'border-l-purple-400', iconBg: 'bg-purple-500/25', iconText: 'text-purple-300', labelText: 'text-purple-100', dot: 'bg-purple-400' },
  },
]

const SYSTEM_ROLE_LABELS: Record<string, { ru: string; tj: string }> = {
  sys_admin:    { ru: 'Сист. администратор', tj: 'Администратори система' },
  ld_admin:     { ru: 'Админ. обучения',     tj: 'Администратори таълим' },
  hr_admin:     { ru: 'HR администратор',    tj: 'Администратори HR' },
  store_admin:  { ru: 'Админ. магазина',     tj: 'Администратори мағоза' },
  director:     { ru: 'Директор',            tj: 'Директор' },
  learner:      { ru: 'Сотрудник',           tj: 'Корманд' },
  cashier:      { ru: 'Кассир',              tj: 'Кассир' },
  seller:       { ru: 'Продавец',            tj: 'Фурӯшанда' },
  senior_seller: { ru: 'Старший продавец',   tj: 'Фурӯшандаи калон' },
}
const MENU_LABEL = { ru: 'Меню', tj: 'Меню' }

interface LearnerSidebarProps {
  isOpen?: boolean
  onClose?: () => void
}

export function LearnerSidebar({ isOpen, onClose }: LearnerSidebarProps) {
  const pathname = usePathname()
  const { user } = useAuthStore()
  const { lang } = useLang()

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside className={cn(
        'fixed top-0 left-0 h-full w-64 z-50 flex flex-col transition-transform duration-300 ease-in-out',
        'bg-gradient-to-b from-gray-900 via-emerald-950 to-gray-900',
        'lg:translate-x-0 lg:static lg:z-auto',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>

        {/* Decorative glow */}
        <div className="absolute top-20 left-4 w-32 h-32 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-32 right-4 w-24 h-24 bg-green-400/10 rounded-full blur-2xl pointer-events-none" />

        {/* Logo */}
        <div className="relative h-16 flex items-center justify-between px-5 border-b border-white/10">
          <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-900/50">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-tight">
              Paykar <span className="text-emerald-400">ILM</span>
            </span>
          </Link>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors duration-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* User pill */}
        {user && (
          <div className="relative mx-3 mt-4 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 text-white font-bold text-sm">
              {user.full_name?.charAt(0) ?? 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">{user.full_name}</p>
              <p className="text-emerald-400 text-[10px] font-medium">{t(SYSTEM_ROLE_LABELS[user.system_role] ?? SYSTEM_ROLE_LABELS.learner, lang)}</p>
            </div>
          </div>
        )}

        {/* Navigation — no horizontal padding so border-l touches sidebar edge */}
        <nav className="relative flex-1 mt-4 space-y-[2px] overflow-y-auto">
          <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-4 mb-2">
            {t(MENU_LABEL, lang)}
          </p>

          {NAV_ITEMS.map(({ href, label, icon: Icon, cls }) => {
            const active = pathname === href || pathname.startsWith(href + '/')

            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className={cn(
                  // layout
                  'group flex items-center gap-3 py-2.5 text-sm font-medium',
                  // smooth transitions on everything
                  'transition-all duration-200 ease-in-out',
                  // top border slot — always 1px so no layout shift
                  'border-t border-t-transparent',

                  active ? [
                    // left accent: 3px flush with sidebar edge
                    'border-l-[3px]', cls.borderL,
                    // right padding matches (left padding shrinks by 3px so icon stays aligned)
                    'pl-[9px] pr-3',
                    // right corners rounded, left flat (accent flush)
                    'rounded-r-xl',
                    // subtle white bg tint
                    'bg-white/[0.09]',
                    // very faint top edge highlight
                    'border-t-white/[0.06]',
                    // label colour
                    cls.labelText,
                  ] : [
                    'px-3 rounded-xl',
                    'text-white/50',
                    // hover: bg fade + slight slide right
                    'hover:bg-white/[0.07] hover:text-white/90 hover:translate-x-[2px]',
                    // hover: top border highlight fades in
                    'hover:border-t-white/[0.10]',
                  ]
                )}
              >
                {/* Icon box */}
                <div className={cn(
                  'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0',
                  'transition-all duration-200',
                  active
                    ? [cls.iconBg, cls.iconText, 'shadow-sm']
                    : [
                        'text-white/30',
                        // hover: icon bg fades in + scale up
                        'group-hover:text-white/80 group-hover:bg-white/[0.09] group-hover:scale-110',
                      ]
                )}>
                  <Icon className="h-4 w-4" />
                </div>

                <span className="flex-1 truncate">{t(label, lang)}</span>

                {/* Active dot */}
                {active && (
                  <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', cls.dot)} />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="relative px-4 pb-5 pt-3 border-t border-white/10">
          <p className="text-white/20 text-[10px] text-center">© 2026 Paykar ILM</p>
        </div>
      </aside>
    </>
  )
}
