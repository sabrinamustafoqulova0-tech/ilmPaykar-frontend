'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { messengerApi } from '@/lib/api/messenger'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/lib/stores/auth'
import { formatRelative } from '@/lib/utils/format'
import {
  Send, Search, Headphones, ArrowLeft, Sparkles, MessageSquare,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Message, SupportTicket } from '@/lib/types/messenger'
import { toast } from 'sonner'

export default function AdminSupportChatsPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null)
  const [messageText, setMessageText] = useState('')
  const [search, setSearch] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: tickets, isLoading: ticketsLoading } = useQuery({
    queryKey: ['admin-support-queue'],
    queryFn: () => messengerApi.adminSupportQueue(),
    refetchInterval: 5000,
  })

  const conversationId = selectedTicket?.conversation_id
  const { data: messages, isLoading: msgLoading } = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messengerApi.messages(conversationId!, { limit: 50 }),
    enabled: !!conversationId,
    refetchInterval: 3000,
  })

  const sendMessage = useMutation({
    mutationFn: (content: string) => messengerApi.send(conversationId!, content),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messages', conversationId] })
      qc.invalidateQueries({ queryKey: ['admin-support-queue'] })
      setMessageText('')
    },
    onError: () => toast.error('Ошибка отправки'),
  })

  const markRead = useMutation({
    mutationFn: (id: number) => messengerApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-support-queue'] }),
  })

  // Auto-assign ticket to current admin when selected (only if unassigned)
  const handleSelectTicket = useCallback(async (ticket: SupportTicket) => {
    setSelectedTicket(ticket)
    // If not yet assigned to anyone, assign to self so we become a conversation member
    if (!ticket.assigned_to) {
      try {
        await messengerApi.adminAssignTicket(ticket.id)
        qc.invalidateQueries({ queryKey: ['admin-support-queue'] })
      } catch {
        // silently ignore — might already be assigned
      }
    }
  }, [user?.id, qc])

  // Sync selectedTicket with fresh data from the query (e.g. after auto-assign updates conversation_id)
  useEffect(() => {
    if (selectedTicket && tickets) {
      const updated = tickets.find((t: SupportTicket) => t.id === selectedTicket.id)
      if (updated && updated.conversation_id !== selectedTicket.conversation_id) {
        setSelectedTicket(updated)
      }
    }
  }, [tickets, selectedTicket])

  useEffect(() => {
    if (conversationId) markRead.mutate(conversationId)
  }, [conversationId])

  const prevMessageCountRef = useRef<number>(0)
  useEffect(() => {
    const currentCount = messages?.length ?? 0
    if (currentCount !== prevMessageCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: prevMessageCountRef.current === 0 ? 'auto' : 'smooth' })
      prevMessageCountRef.current = currentCount
    }
  }, [messages])

  const filtered = (tickets ?? []).filter(t => {
    if (!search) return true
    const name = t.user_name ?? ''
    const subject = t.subject ?? ''
    const q = search.toLowerCase()
    return name.toLowerCase().includes(q) || subject.toLowerCase().includes(q) || t.ticket_number.toLowerCase().includes(q)
  })

  const totalUnread = tickets?.reduce((sum, t) => sum + t.unread_count, 0) ?? 0

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!messageText.trim() || !conversationId) return
    sendMessage.mutate(messageText.trim())
  }

  return (
    <div className="space-y-4 -m-4 lg:-m-6">
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-500 to-green-600 px-6 py-5 text-white">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-white/10 blur-3xl" />
        <div className="relative">
          <p className="text-emerald-100/90 text-sm font-medium mb-1 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Поддержка
          </p>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Чаты поддержки</h1>
          <div className="flex items-center gap-4 mt-2 text-sm text-emerald-100/80">
            <span className="flex items-center gap-1"><Headphones className="h-3.5 w-3.5" /> {tickets?.length ?? 0} обращений</span>
            {totalUnread > 0 && <span className="flex items-center gap-1 text-yellow-300"><span className="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-pulse" /> {totalUnread} новых</span>}
          </div>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex h-[calc(100vh-14rem)] mx-4 lg:mx-6 border rounded-2xl overflow-hidden bg-white dark:bg-gray-900 shadow-lg shadow-emerald-500/5">
        {/* Ticket list */}
        <div className={cn(
          'w-full md:w-80 border-r flex flex-col flex-shrink-0 bg-gray-50/50 dark:bg-gray-900/50',
          selectedTicket ? 'hidden md:flex' : 'flex'
        )}>
          <div className="p-3 border-b bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Поиск по имени..."
                className="pl-9 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {ticketsLoading ? (
              Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16 m-2 rounded-xl" />)
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 p-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-3">
                  <Headphones className="h-8 w-8 text-emerald-300" />
                </div>
                <p className="text-sm font-medium">Нет обращений</p>
                <p className="text-xs text-gray-400 mt-1">Все чисто!</p>
              </div>
            ) : (
              filtered.map(ticket => (
                <button
                  key={ticket.id}
                  onClick={() => handleSelectTicket(ticket)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-3 transition-all text-left mx-1 my-0.5 rounded-xl',
                    'hover:bg-white dark:hover:bg-gray-800 hover:shadow-sm',
                    selectedTicket?.id === ticket.id && 'bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/30 shadow-sm ring-1 ring-emerald-200/50 dark:ring-emerald-700/50'
                  )}
                  style={{ width: 'calc(100% - 8px)' }}
                >
                  <div className="relative">
                    <Avatar className="h-11 w-11 flex-shrink-0">
                      <AvatarFallback className={cn(
                        'text-sm font-bold',
                        selectedTicket?.id === ticket.id
                          ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                      )}>
                        {(ticket.user_name ?? '?').charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {ticket.unread_count > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-gray-900 rounded-full" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <p className={cn(
                        'text-sm truncate',
                        ticket.unread_count > 0 ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-gray-300'
                      )}>
                        {ticket.user_name ?? 'Пользователь'}
                      </p>
                      <span className="text-[10px] text-gray-400 ml-1 flex-shrink-0">{formatRelative(ticket.created_at)}</span>
                    </div>
                    <p className={cn(
                      'text-xs truncate mt-0.5',
                      ticket.unread_count > 0 ? 'text-gray-600 dark:text-gray-400 font-medium' : 'text-gray-400'
                    )}>
                      {ticket.subject}
                    </p>
                  </div>
                  {ticket.unread_count > 0 && (
                    <span className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-[10px] font-bold rounded-full h-5 min-w-[20px] px-1.5 flex items-center justify-center flex-shrink-0 shadow-sm shadow-emerald-500/30">
                      {ticket.unread_count}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Message thread */}
        <div className={cn(
          'flex-1 flex flex-col bg-white dark:bg-gray-900',
          !selectedTicket ? 'hidden md:flex' : 'flex'
        )}>
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30 flex items-center justify-center mb-4">
                <MessageSquare className="h-10 w-10 text-emerald-400" />
              </div>
              <p className="font-medium text-gray-600 dark:text-gray-300">Выберите чат</p>
              <p className="text-sm text-gray-400 mt-1">для ответа пользователю</p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="h-16 border-b flex items-center px-4 gap-3 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                <button onClick={() => setSelectedTicket(null)} className="md:hidden w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-500 hover:text-gray-700 transition">
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <Avatar className="h-10 w-10 ring-2 ring-emerald-100 dark:ring-emerald-900/50">
                  <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-teal-500 text-white text-sm font-bold">
                    {(selectedTicket.user_name ?? '?').charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{selectedTicket.user_name ?? 'Пользователь'}</p>
                  <p className="text-xs text-gray-400 truncate">{selectedTicket.subject}</p>
                </div>
                <Badge variant="outline" className={cn(
                  'text-[10px] flex-shrink-0',
                  selectedTicket.status === 'open' && 'border-blue-300 text-blue-600',
                  selectedTicket.status === 'in_progress' && 'border-amber-300 text-amber-600',
                  selectedTicket.status === 'resolved' && 'border-emerald-300 text-emerald-600',
                  selectedTicket.status === 'closed' && 'border-gray-300 text-gray-500',
                )}>
                  {selectedTicket.status === 'open' && 'Открыт'}
                  {selectedTicket.status === 'in_progress' && 'В работе'}
                  {selectedTicket.status === 'waiting_user' && 'Ожидание'}
                  {selectedTicket.status === 'resolved' && 'Решён'}
                  {selectedTicket.status === 'closed' && 'Закрыт'}
                </Badge>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-gray-50/50 to-white dark:from-gray-900 dark:to-gray-900">
                {msgLoading ? (
                  Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)
                ) : !messages || messages.length === 0 ? (
                  <div className="text-center mt-12">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto mb-3">
                      <Send className="h-6 w-6 text-emerald-300" />
                    </div>
                    <p className="text-gray-500 text-sm font-medium">Нет сообщений</p>
                  </div>
                ) : (
                  messages.map(msg => (
                    <MessageBubble key={msg.id} msg={msg} isOwn={Number(msg.sender_id) === Number(user?.id)} />
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <form onSubmit={handleSend} className="p-3 border-t bg-white dark:bg-gray-800 flex gap-2">
                <Input
                  placeholder="Ответить..."
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  className="flex-1 rounded-xl bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700"
                />
                <Button type="submit" size="icon" disabled={!messageText.trim() || sendMessage.isPending}
                  className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 rounded-xl shadow-md shadow-emerald-500/20 h-10 w-10">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ msg, isOwn }: { msg: Message; isOwn: boolean }) {
  return (
    <div className={cn('flex gap-2', isOwn && 'flex-row-reverse')}>
      <Avatar className="h-7 w-7 flex-shrink-0 mt-1">
        <AvatarFallback className={cn(
          'text-xs font-bold',
          isOwn
            ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white'
            : 'bg-gradient-to-br from-sky-400 to-blue-500 text-white'
        )}>
          {(msg.sender_name ?? '?')[0]}
        </AvatarFallback>
      </Avatar>
      <div className={cn(
        'max-w-xs lg:max-w-md px-3.5 py-2.5 text-sm shadow-sm',
        isOwn ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl rounded-tr-md'
          : 'bg-gradient-to-br from-sky-50 to-blue-50 dark:from-sky-900/30 dark:to-blue-900/30 border border-sky-200/60 dark:border-sky-700/40 rounded-2xl rounded-tl-md'
      )}>
        <p className={cn(
          'text-xs font-semibold mb-1',
          isOwn ? 'text-emerald-200' : 'text-sky-600 dark:text-sky-400'
        )}>
          {isOwn ? 'Вы' : msg.sender_name}
        </p>
        <p className="leading-relaxed">{msg.content}</p>
        <p className={cn('text-[10px] mt-1.5', isOwn ? 'text-emerald-200' : 'text-sky-400 dark:text-sky-500')}>{formatRelative(msg.created_at)}</p>
      </div>
    </div>
  )
}
