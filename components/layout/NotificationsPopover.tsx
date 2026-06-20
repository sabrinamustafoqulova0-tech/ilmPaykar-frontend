'use client'

import { Bell } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useUnreadCount, useNotifications, useMarkAllRead, useMarkRead } from '@/lib/hooks/useNotifications'
import { formatRelative } from '@/lib/utils/format'
import { cn } from '@/lib/utils'

export function NotificationsPopover() {
  const { data: countData } = useUnreadCount()
  const { data: notifications } = useNotifications({ page_size: 10 })
  const markRead = useMarkRead()
  const markAllRead = useMarkAllRead()

  const unread = countData?.count ?? 0

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-red-500">
              {unread > 99 ? '99+' : unread}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold">Уведомления</h3>
          {unread > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              className="text-xs text-indigo-600 hover:underline"
            >
              Прочитать все
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications?.items.length === 0 && (
            <p className="text-center text-gray-400 py-8 text-sm">Нет уведомлений</p>
          )}
          {notifications?.items.map(n => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead.mutate(n.id)}
              className={cn(
                'px-4 py-3 border-b cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors',
                !n.is_read && 'bg-indigo-50 dark:bg-indigo-950'
              )}
            >
              <div className="flex items-start gap-2">
                {!n.is_read && (
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-indigo-500 flex-shrink-0" />
                )}
                <div className={cn(!n.is_read ? '' : 'ml-4')}>
                  <p className="text-sm font-medium leading-tight">{n.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatRelative(n.created_at)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
