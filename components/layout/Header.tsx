'use client'

import { useAuthStore } from '@/lib/stores/auth'
import { useRouter } from 'next/navigation'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { NotificationsPopover } from './NotificationsPopover'
import { useLang } from '@/app/providers'
import { LANG_LABELS } from '@/lib/utils/locale'
import { LogOut, User, Sun, Moon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Menu } from 'lucide-react'

interface HeaderProps {
  onMenuClick?: () => void
  title?: string
}

export function Header({ onMenuClick, title }: HeaderProps) {
  const { user, logout } = useAuthStore()
  const router = useRouter()
  const { lang, setLang } = useLang()
  const { theme, setTheme } = useTheme()

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : '??'

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  return (
    <header className="h-14 border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md flex items-center px-4 lg:px-6 gap-3 sticky top-0 z-30 shadow-sm dark:shadow-gray-900/50">
      {onMenuClick && (
        <Button variant="ghost" size="icon" onClick={onMenuClick} className="lg:hidden">
          <Menu className="h-5 w-5" />
        </Button>
      )}

      {title && <h2 className="font-semibold text-gray-700 dark:text-gray-200 hidden sm:block">{title}</h2>}

      <div className="ml-auto flex items-center gap-2">
        {/* Language toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLang(lang === 'ru' ? 'tj' : 'ru')}
          className="text-xs font-medium"
        >
          {LANG_LABELS[lang === 'ru' ? 'tj' : 'ru']}
        </Button>

        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <NotificationsPopover />

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 px-2">
              <Avatar className="h-7 w-7">
                <AvatarImage src={user?.avatar_url ?? undefined} />
                <AvatarFallback className="text-xs bg-gradient-to-br from-emerald-400 to-green-600 text-white font-semibold">{initials}</AvatarFallback>
              </Avatar>
              <span className="text-sm hidden md:block max-w-32 truncate">
                {user?.full_name ?? 'Пользователь'}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => router.push('/profile')}>
              <User className="h-4 w-4 mr-2" />
              Профиль
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              <LogOut className="h-4 w-4 mr-2" />
              Выйти
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
