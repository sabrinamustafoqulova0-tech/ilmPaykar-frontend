'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { useAuthStore } from '@/lib/stores/auth'
import {
  LayoutDashboard, Users, BookOpen, Newspaper, Route, ClipboardCheck, Database, GraduationCap, Building2, Shield, ScrollText, Download, Zap, Library,
  Trophy, BarChart3, Bell, X, ChevronDown, ChevronRight, Sparkles, Upload, ArrowLeft, Gift, Brain,
} from 'lucide-react'
import { useState } from 'react'

interface NavLabel { ru: string; tj: string }

interface Cls {
  borderL:     string
  iconBg:      string
  iconText:    string
  sectionText: string
  dot:         string
}

interface NavItem {
  href?: string
  label: NavLabel
  icon: React.ElementType
  cls: Cls
  children?: Array<{ href: string; label: NavLabel }>
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/admin/dashboard',
    label: { ru: 'Дашборд', tj: 'Дашборд' },
    icon: LayoutDashboard,
    cls: { borderL: 'border-l-emerald-400', iconBg: 'bg-emerald-500/25', iconText: 'text-emerald-300', sectionText: 'text-emerald-300', dot: 'bg-emerald-400' },
  },
  {
    label: { ru: 'Пользователи', tj: 'Корбарон' },
    icon: Users,
    cls: { borderL: 'border-l-sky-400', iconBg: 'bg-sky-500/25', iconText: 'text-sky-300', sectionText: 'text-sky-300', dot: 'bg-sky-400' },
    children: [
      { href: '/admin/users', label: { ru: 'Список пользователей', tj: 'Рӯйхати корбарон' } },
    ],
  },
  {
    label: { ru: 'Курсы', tj: 'Курсҳо' },
    icon: BookOpen,
    cls: { borderL: 'border-l-violet-400', iconBg: 'bg-violet-500/25', iconText: 'text-violet-300', sectionText: 'text-violet-300', dot: 'bg-violet-400' },
    children: [
      { href: '/admin/courses', label: { ru: 'Все курсы', tj: 'Ҳамаи курсҳо' } },
    ],
  },
  {
    label: { ru: 'Обучение', tj: 'Таълим' },
    icon: Route,
    cls: { borderL: 'border-l-indigo-400', iconBg: 'bg-indigo-500/25', iconText: 'text-indigo-300', sectionText: 'text-indigo-300', dot: 'bg-indigo-400' },
    children: [
      { href: '/admin/learning-paths', label: { ru: 'Траектории', tj: 'Траекторияҳо' } },
      { href: '/admin/enrollments', label: { ru: 'Назначения', tj: 'Таъиноткунӣ' } },
      { href: '/admin/progress', label: { ru: 'Прогресс', tj: 'Прогресс' } },
    ],
  },
  {
    label: { ru: 'Оценивание', tj: 'Баҳодиҳӣ' },
    icon: ClipboardCheck,
    cls: { borderL: 'border-l-rose-400', iconBg: 'bg-rose-500/25', iconText: 'text-rose-300', sectionText: 'text-rose-300', dot: 'bg-rose-400' },
    children: [
      { href: '/admin/grades', label: { ru: 'Журнал оценок', tj: 'Журнали баҳоҳо' } },
    ],
  },
  {
    label: { ru: 'Контент', tj: 'Контент' },
    icon: Database,
    cls: { borderL: 'border-l-cyan-400', iconBg: 'bg-cyan-500/25', iconText: 'text-cyan-300', sectionText: 'text-cyan-300', dot: 'bg-cyan-400' },
    children: [
      { href: '/admin/content-bank', label: { ru: 'Контент-банк', tj: 'Контент-банк' } },
      { href: '/admin/course-builder', label: { ru: 'Конструктор', tj: 'Конструктор' } },
    ],
  },
  {
    label: { ru: 'Аттестация', tj: 'Аттестатсия' },
    icon: GraduationCap,
    cls: { borderL: 'border-l-orange-400', iconBg: 'bg-orange-500/25', iconText: 'text-orange-300', sectionText: 'text-orange-300', dot: 'bg-orange-400' },
    children: [
      { href: '/admin/certificates', label: { ru: 'Сертификаты', tj: 'Сертификатҳо' } },
    ],
  },
  {
    label: { ru: 'Система', tj: 'Система' },
    icon: Building2,
    cls: { borderL: 'border-l-slate-400', iconBg: 'bg-slate-500/25', iconText: 'text-slate-300', sectionText: 'text-slate-300', dot: 'bg-slate-400' },
    children: [
      { href: '/admin/stores', label: { ru: 'Подразделения', tj: 'Бахшҳо' } },
      { href: '/admin/roles', label: { ru: 'Роли', tj: 'Нақшҳо' } },
      { href: '/admin/exports', label: { ru: 'Экспорт', tj: 'Экспорт' } },
    ],
  },
  {
    label: { ru: 'Знания', tj: 'Дониш' },
    icon: Library,
    cls: { borderL: 'border-l-sky-400', iconBg: 'bg-sky-500/25', iconText: 'text-sky-300', sectionText: 'text-sky-300', dot: 'bg-sky-400' },
    children: [
      { href: '/admin/knowledge-base', label: { ru: 'База знаний', tj: 'Пойгоҳи дониш' } },
    ],
  },
  {
    label: { ru: 'Микрообучение', tj: 'Микротаълим' },
    icon: Zap,
    cls: { borderL: 'border-l-lime-400', iconBg: 'bg-lime-500/25', iconText: 'text-lime-300', sectionText: 'text-lime-300', dot: 'bg-lime-400' },
    children: [
      { href: '/admin/microlearning', label: { ru: 'Микрообучение', tj: 'Микротаълим' } },
    ],
  },
  {
    label: { ru: 'HR', tj: 'HR' },
    icon: Brain,
    cls: { borderL: 'border-l-purple-400', iconBg: 'bg-purple-500/25', iconText: 'text-purple-300', sectionText: 'text-purple-300', dot: 'bg-purple-400' },
    children: [
      { href: '/admin/gift-shop', label: { ru: 'Магазин', tj: 'Мағоза' } },
    ],
  },
  {
    label: { ru: 'Новости', tj: 'Хабарҳо' },
    icon: Newspaper,
    cls: { borderL: 'border-l-amber-400', iconBg: 'bg-amber-500/25', iconText: 'text-amber-300', sectionText: 'text-amber-300', dot: 'bg-amber-400' },
    children: [
      { href: '/admin/news', label: { ru: 'Все посты', tj: 'Ҳамаи постҳо' } },
      { href: '/admin/news/create', label: { ru: 'Создать пост', tj: 'Эҷод кардан' } },
    ],
  },
  {
    label: { ru: 'Геймификация', tj: 'Геймификасия' },
    icon: Trophy,
    cls: { borderL: 'border-l-yellow-400', iconBg: 'bg-yellow-500/25', iconText: 'text-yellow-300', sectionText: 'text-yellow-300', dot: 'bg-yellow-400' },
    children: [
      { href: '/admin/gamification', label: { ru: 'Обзор', tj: 'Баррасӣ' } },
      { href: '/admin/gamification/transactions', label: { ru: 'Транзакции', tj: 'Амалиётҳо' } },
      { href: '/admin/gamification/rewards', label: { ru: 'Награды', tj: 'Мукофотҳо' } },
    ],
  },
  {
    href: '/admin/import',
    label: { ru: 'Импорт', tj: 'Воридот' },
    icon: Upload,
    cls: { borderL: 'border-l-teal-400', iconBg: 'bg-teal-500/25', iconText: 'text-teal-300', sectionText: 'text-teal-300', dot: 'bg-teal-400' },
  },
  {
    href: '/admin/analytics',
    label: { ru: 'Аналитика', tj: 'Таҳлилот' },
    icon: BarChart3,
    cls: { borderL: 'border-l-green-400', iconBg: 'bg-green-500/25', iconText: 'text-green-300', sectionText: 'text-green-300', dot: 'bg-green-400' },
  },
  {
    href: '/admin/notifications',
    label: { ru: 'Уведомления', tj: 'Огоҳиҳо' },
    icon: Bell,
    cls: { borderL: 'border-l-rose-400', iconBg: 'bg-rose-500/25', iconText: 'text-rose-300', sectionText: 'text-rose-300', dot: 'bg-rose-400' },
  },
]

const MENU_LABEL          = { ru: 'Меню', tj: 'Меню' }
const SYSTEM_ROLE_LABELS: Record<string, { ru: string; tj: string }> = {
  sys_admin:    { ru: 'Сист. администратор', tj: 'Администратори система' },
  ld_admin:     { ru: 'Админ. обучения',     tj: 'Администратори таълим' },
  hr_admin:     { ru: 'HR администратор',    tj: 'Администратори HR' },
  store_admin:  { ru: 'Админ. магазина',     tj: 'Администратори мағоза' },
  director:     { ru: 'Директор',            tj: 'Директор' },
  learner:      { ru: 'Сотрудник',           tj: 'Корманд' },
}
const EMPLOYEE_MODE_LABEL = { ru: 'Личный кабинет', tj: 'Кабинети шахсӣ' }

interface AdminSidebarProps {
  isOpen?: boolean
  onClose?: () => void
}

export function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  const pathname = usePathname()
  const { lang } = useLang()
  const { user } = useAuthStore()
  const [expanded, setExpanded] = useState<string[]>(['Пользователи', 'Геймификация'])

  const canAccessChild = (href: string) => {
    if (!user) return false
    if (href === '/admin/course-builder') {
      return user.system_role === 'sys_admin' || user.system_role === 'ld_admin'
    }
    return true
  }

  const toggleSection = (key: string) =>
    setExpanded(prev => prev.includes(key) ? prev.filter(l => l !== key) : [...prev, key])

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={onClose} />
      )}

      <aside className={cn(
        'fixed top-0 left-0 h-full w-64 z-50 flex flex-col transition-transform duration-300 ease-in-out',
        'bg-gradient-to-b from-gray-900 via-emerald-950 to-gray-900',
        'lg:translate-x-0 lg:static lg:z-auto',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>

        {/* Decorative glows */}
        <div className="absolute top-20 left-4 w-32 h-32 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-32 right-4 w-24 h-24 bg-green-400/10 rounded-full blur-2xl pointer-events-none" />

        {/* Logo */}
        <div className="relative h-16 flex items-center justify-between px-5 border-b border-white/10">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-900/50">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-tight flex items-center gap-1.5">
              Paykar <span className="text-emerald-400">ILM</span>
              <span className="text-[10px] bg-emerald-600/60 px-1.5 py-0.5 rounded text-emerald-200 font-normal">Admin</span>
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
              {user.full_name?.charAt(0) ?? 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">{user.full_name}</p>
              <p className="text-emerald-400 text-[10px] font-medium">{t(SYSTEM_ROLE_LABELS[user.system_role] ?? SYSTEM_ROLE_LABELS.sys_admin, lang)}</p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="relative flex-1 mt-4 space-y-[2px] overflow-y-auto">
          <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-4 mb-2">
            {t(MENU_LABEL, lang)}
          </p>

          {NAV_ITEMS.map(item => {
            const itemKey = item.label.ru
            const visibleChildren = item.children?.filter(child => canAccessChild(child.href))

            /* ── Direct link ── */
            if (item.href) {
              const active = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    'group flex items-center gap-3 py-2.5 text-sm font-medium',
                    'transition-all duration-200 ease-in-out',
                    'border-t border-t-transparent',
                    active ? [
                      'border-l-[3px]', item.cls.borderL,
                      'pl-[9px] pr-3',
                      'rounded-r-xl',
                      'bg-white/[0.09]',
                      'border-t-white/[0.06]',
                      'text-white',
                    ] : [
                      'px-3 rounded-xl',
                      'text-white/50',
                      'hover:bg-white/[0.07] hover:text-white/90 hover:translate-x-[2px]',
                      'hover:border-t-white/[0.10]',
                    ]
                  )}
                >
                  <div className={cn(
                    'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0',
                    'transition-all duration-200',
                    active
                      ? [item.cls.iconBg, item.cls.iconText, 'shadow-sm']
                      : 'text-white/30 group-hover:text-white/80 group-hover:bg-white/[0.09] group-hover:scale-110'
                  )}>
                    <item.icon className="h-4 w-4" />
                  </div>
                  <span className="flex-1 truncate">{t(item.label, lang)}</span>
                  {active && (
                    <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', item.cls.dot)} />
                  )}
                </Link>
              )
            }

            /* ── Section with children ── */
            const isExpanded = expanded.includes(itemKey)
            const hasActive = visibleChildren?.some(c => pathname.startsWith(c.href))

            if (!visibleChildren?.length) return null

            return (
              <div key={itemKey}>
                <button
                  onClick={() => toggleSection(itemKey)}
                  className={cn(
                    'group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium',
                    'transition-all duration-200 ease-in-out border-t border-t-transparent',
                    hasActive
                      ? [item.cls.sectionText, 'bg-white/[0.06] border-t-white/[0.04]']
                      : 'text-white/50 hover:text-white/90 hover:bg-white/[0.07] hover:border-t-white/[0.10]'
                  )}
                >
                  <div className={cn(
                    'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200',
                    hasActive
                      ? [item.cls.iconBg, item.cls.iconText]
                      : 'text-white/30 group-hover:text-white/80 group-hover:bg-white/[0.09] group-hover:scale-110'
                  )}>
                    <item.icon className="h-4 w-4" />
                  </div>
                  <span className="flex-1 text-left">{t(item.label, lang)}</span>
                  <span className="transition-transform duration-200">
                    {isExpanded
                      ? <ChevronDown className="h-3 w-3 opacity-40" />
                      : <ChevronRight className="h-3 w-3 opacity-40" />}
                  </span>
                </button>

                {isExpanded && visibleChildren && (
                  <div className="ml-6 mt-[2px] space-y-[2px]">
                    {visibleChildren.map(child => {
                      const childActive = pathname === child.href || pathname.startsWith(child.href + '/')
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={onClose}
                          className={cn(
                            'group flex items-center py-2 text-sm',
                            'transition-all duration-200 ease-in-out',
                            'border-t border-t-transparent',
                            childActive ? [
                              'border-l-[3px]', item.cls.borderL,
                              'pl-[5px] pr-3',
                              'rounded-r-lg',
                              'bg-white/[0.07]', item.cls.sectionText,
                              'border-t-white/[0.04]',
                            ] : [
                              'pl-2 pr-3 rounded-lg text-white/40',
                              'hover:text-white/80 hover:bg-white/[0.05] hover:translate-x-[2px]',
                              'hover:border-t-white/[0.06]',
                            ]
                          )}
                        >
                          <span className="w-1 h-1 rounded-full bg-current opacity-40 mr-2 flex-shrink-0 group-hover:opacity-70 transition-opacity duration-200" />
                          {t(child.label, lang)}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="relative px-3 py-4 border-t border-white/10">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="group flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white/50 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all duration-200"
          >
            <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform duration-200" />
            {t(EMPLOYEE_MODE_LABEL, lang)}
          </Link>
        </div>
      </aside>
    </>
  )
}
