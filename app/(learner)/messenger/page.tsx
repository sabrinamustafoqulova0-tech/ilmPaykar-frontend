'use client'

import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { messengerApi } from '@/lib/api/messenger'
import { usersApi } from '@/lib/api/users'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAuthStore } from '@/lib/stores/auth'
import { formatRelative } from '@/lib/utils/format'
import {
  Send, MessageSquare, Search, Plus, Phone,
  ArrowLeft, Users, Sparkles, MessageCircle,
  CheckCheck, Smile, Pin, Archive,
  Clock, Check, Paperclip, X, FileText, Download
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Conversation, Message } from '@/lib/types/messenger'
import { toast } from 'sonner'

// Enhanced gradient palette with more vibrant colors
const AVATAR_GRADIENTS = [
  'from-violet-500 to-purple-600',
  'from-rose-500 to-pink-600',
  'from-emerald-400 to-teal-500',
  'from-amber-400 to-orange-500',
  'from-cyan-400 to-blue-500',
  'from-fuchsia-500 to-rose-500',
  'from-lime-400 to-emerald-500',
  'from-indigo-500 to-violet-600',
]

function getGradient(id: number) {
  return AVATAR_GRADIENTS[id % AVATAR_GRADIENTS.length]
}

function getConversationName(conv: Conversation): string {
  if (conv.conversation_type === 'direct') return conv.other_user_name ?? 'Диалог'
  return conv.title ?? 'Группа'
}

function getConversationAvatar(conv: Conversation): string | undefined {
  if (conv.conversation_type === 'direct') return conv.other_user_avatar ?? undefined
  return conv.avatar_url ?? undefined
}

function getConversationInitial(conv: Conversation): string {
  return getConversationName(conv).charAt(0).toUpperCase()
}

type PendingAttachment = {
  id: string
  file: File
  previewUrl: string | null
}

const QUICK_EMOJIS = ['😀', '😂', '😍', '👍', '🔥', '🎉', '🙏', '❤️', '🤝', '✅', '😎', '🤔']

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${Math.round(size / 102.4) / 10} KB`
  return `${Math.round(size / (1024 * 102.4)) / 10} MB`
}

export default function MessengerPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [messageText, setMessageText] = useState('')
  const [search, setSearch] = useState('')
  const [newChatOpen, setNewChatOpen] = useState(false)
  const [phoneSearch, setPhoneSearch] = useState('')
  const [mounted, setMounted] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setMounted(true) }, [])

  const { data: conversations, isLoading: convLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: messengerApi.conversations,
    refetchInterval: 5000,
  })

  const { data: messages, isLoading: msgLoading } = useQuery({
    queryKey: ['messages', selectedId],
    queryFn: () => messengerApi.messages(selectedId!, { limit: 50 }),
    enabled: !!selectedId,
    refetchInterval: 3000,
  })

  const { data: searchResults, isLoading: searchLoading } = useQuery({
    queryKey: ['user-search', phoneSearch],
    queryFn: () => usersApi.list({ search: phoneSearch, page_size: 10, status: 'active' }),
    enabled: phoneSearch.length >= 2,
  })

  const sendMessage = useMutation({
    mutationFn: async ({ content, files }: { content: string; files: File[] }) => {
      if (!selectedId) throw new Error('Не выбран диалог')
      if (files.length > 0) {
        const uploaded = []
        for (const file of files) {
          uploaded.push(await messengerApi.uploadAttachment(selectedId, file))
        }
        return messengerApi.sendWithAttachments(selectedId, {
          content: content || undefined,
          attachment_ids: uploaded.map(item => item.id),
        })
      }
      return messengerApi.send(selectedId, content)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messages', selectedId] })
      qc.invalidateQueries({ queryKey: ['conversations'] })
      setMessageText('')
      setPendingAttachments(current => {
        current.forEach(item => { if (item.previewUrl) URL.revokeObjectURL(item.previewUrl) })
        return []
      })
      setEmojiOpen(false)
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка отправки'),
  })

  const createConversation = useMutation({
    mutationFn: (userId: number) => messengerApi.create({ member_ids: [userId], conversation_type: 'direct' }),
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ['conversations'] })
      setSelectedId(data.id)
      setNewChatOpen(false)
      setPhoneSearch('')
    },
    onError: () => toast.error('Ошибка создания диалога'),
  })

  const markRead = useMutation({
    mutationFn: (id: number) => messengerApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  })

  useEffect(() => {
    if (selectedId) {
      markRead.mutate(selectedId)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [selectedId])

  const prevMessageCountRef = useRef<number>(0)
  useEffect(() => {
    const currentCount = messages?.length ?? 0
    if (currentCount !== prevMessageCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: prevMessageCountRef.current === 0 ? 'auto' : 'smooth' })
      prevMessageCountRef.current = currentCount
    }
  }, [messages])

  const filtered = (conversations ?? []).filter(c => {
    if (c.conversation_type === 'support') return false
    if (!search) return true
    return getConversationName(c).toLowerCase().includes(search.toLowerCase())
  })
  const selectedConv = conversations?.find(c => c.id === selectedId)
  const totalUnread = conversations?.reduce((sum, c) => sum + c.unread_count, 0) ?? 0

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = messageText.trim()
    if ((!trimmed && pendingAttachments.length === 0) || !selectedId) return
    sendMessage.mutate({ content: trimmed, files: pendingAttachments.map(item => item.file) })
  }

  const handleStartChat = (userId: number) => {
    createConversation.mutate(userId)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return
    const next = files.map(file => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
      file,
      previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    }))
    setPendingAttachments(current => [...current, ...next])
    e.target.value = ''
  }

  const removePendingAttachment = (id: string) => {
    setPendingAttachments(current => {
      const found = current.find(item => item.id === id)
      if (found?.previewUrl) URL.revokeObjectURL(found.previewUrl)
      return current.filter(item => item.id !== id)
    })
  }

  const insertEmoji = (emoji: string) => {
    const input = inputRef.current
    if (!input) {
      setMessageText(prev => `${prev}${emoji}`)
      setEmojiOpen(false)
      return
    }
    const start = input.selectionStart ?? messageText.length
    const end = input.selectionEnd ?? messageText.length
    const next = `${messageText.slice(0, start)}${emoji}${messageText.slice(end)}`
    setMessageText(next)
    setEmojiOpen(false)
    requestAnimationFrame(() => {
      input.focus()
      const caret = start + emoji.length
      input.setSelectionRange(caret, caret)
    })
  }

  return (
    <div className="space-y-0 -m-4 min-h-[calc(100vh-4rem)] overflow-hidden bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.10),transparent_32%),linear-gradient(180deg,#f7faf9_0%,#eef6f4_45%,#f8fafc_100%)] lg:-m-6 dark:bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.14),transparent_26%),linear-gradient(180deg,#071411_0%,#0b1720_40%,#111827_100%)]">
      {/* Modern Rounded Header */}
      <div className={cn(
        "relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#0f766e] to-[#0891b2]",
        "mx-4 mt-4 rounded-[36px] px-6 py-6 text-white shadow-[0_30px_80px_-32px_rgba(6,95,70,0.45)] transition-all duration-700 lg:mx-6",
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/5 rounded-full blur-3xl animate-pulse" />
          <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-emerald-300/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/3 w-40 h-40 bg-cyan-300/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />
          {/* Grid pattern overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px]" />
        </div>

        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-[20px] bg-white/15 backdrop-blur-xl flex items-center justify-center shadow-lg shadow-black/10 ring-1 ring-white/20">
                <MessageCircle className="h-6 w-6" />
              </div>
              {totalUnread > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-lg animate-in zoom-in">
                  {totalUnread > 9 ? '9+' : totalUnread}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Сообщения</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/80">
                <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {conversations?.length ?? 0} диалогов
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1.5 backdrop-blur">
                  {totalUnread} непрочитанных
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setNewChatOpen(true)}
              className="h-11 rounded-[18px] bg-white px-4 text-emerald-700 hover:bg-white/90 gap-2 font-semibold shadow-lg shadow-black/10 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl"
            >
              <Plus className="h-5 w-5" /> Новый чат
            </Button>
          </div>
        </div>
      </div>

      {/* Main Chat Container */}
      <div className={cn(
        "flex h-[calc(100vh-12.5rem)] mx-4 mt-4 overflow-hidden rounded-[38px] lg:mx-6",
        "bg-white/88 dark:bg-gray-950/82 backdrop-blur-xl",
        "border border-white/70 dark:border-gray-800/70",
        "shadow-[0_34px_90px_-40px_rgba(15,23,42,0.35)]",
        "transition-all duration-700 delay-100",
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        {/* Conversation Sidebar */}
        <div className={cn(
          'w-full md:w-80 lg:w-[360px] flex flex-col flex-shrink-0',
          selectedId ? 'hidden md:flex' : 'flex'
        )}>
          {/* Modern Search Bar */}
          <div className="border-b border-gray-100/80 p-4 dark:border-gray-800">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 group-focus-within:text-emerald-500 transition-colors duration-300" />
              <Input
                placeholder="Поиск сообщений..."
                className="h-[52px] rounded-[24px] border-0 bg-gray-100/85 pl-11 pr-4 dark:bg-gray-900/85
                  focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-emerald-500/20 dark:focus-visible:bg-gray-900
                  transition-all duration-300 placeholder:text-gray-400"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {convLoading ? (
              <div className="p-3 space-y-2">
                {Array(6).fill(0).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-2xl">
                    <Skeleton className="h-14 w-14 rounded-2xl flex-shrink-0" />
                    <div className="flex-1 space-y-2.5">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 p-6">
                <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-[30px] bg-gradient-to-br from-emerald-50 via-cyan-50 to-slate-50 shadow-inner dark:from-emerald-950/30 dark:via-cyan-950/20 dark:to-slate-900">
                  <MessageSquare className="h-10 w-10 text-emerald-300 dark:text-emerald-500" />
                </div>
                <p className="font-semibold text-gray-600 dark:text-gray-300 text-lg">Нет диалогов</p>
                <p className="text-sm text-gray-400 mt-1">Начните новый чат, чтобы начать общение</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {filtered.map((conv, i) => (
                  <ConvItem 
                    key={conv.id} 
                    conv={conv} 
                    active={selectedId === conv.id} 
                    onClick={() => setSelectedId(conv.id)} 
                    index={i} 
                    mounted={mounted}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Message Thread */}
        <div className={cn(
          'flex-1 flex flex-col bg-white/45 dark:bg-gray-950/45',
          !selectedId ? 'hidden md:flex' : 'flex'
        )}>
          {!selectedId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              <div className="relative">
                <div className="mb-6 flex h-32 w-32 items-center justify-center rounded-[34px] bg-gradient-to-br from-emerald-100 via-cyan-100 to-slate-100 shadow-xl shadow-emerald-500/5 dark:from-emerald-950/30 dark:via-cyan-950/20 dark:to-slate-900">
                  <MessageSquare className="h-14 w-14 text-emerald-400 dark:text-emerald-500" />
                </div>
                <div className="absolute -top-2 -right-2 flex h-10 w-10 items-center justify-center rounded-[18px] bg-gradient-to-br from-amber-300 to-orange-400 shadow-lg animate-bounce">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
              </div>
              <h3 className="font-bold text-xl text-gray-800 dark:text-gray-100">Выберите диалог</h3>
              <p className="text-gray-500 mt-2 text-center max-w-sm">Выберите существующий разговор или начните новый, чтобы начать общение</p>
            </div>
          ) : (
            <>
              {/* Modern Chat Header */}
              <div className="flex h-[5rem] flex-shrink-0 items-center gap-4 border-b border-gray-100/80 bg-white/82 px-5 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/88">
                <button 
                  onClick={() => setSelectedId(null)} 
                  className="md:hidden flex h-11 w-11 items-center justify-center rounded-[18px] bg-gray-100 text-gray-500 transition-all duration-200 hover:bg-gray-200 hover:text-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                
                <div className="relative">
                  <Avatar className="h-12 w-12 rounded-[20px] ring-2 ring-emerald-100 transition-transform duration-300 hover:scale-105 dark:ring-emerald-900/30">
                    <AvatarImage src={selectedConv ? getConversationAvatar(selectedConv) : undefined} />
                    <AvatarFallback className={`text-sm font-bold text-white rounded-2xl bg-gradient-to-br ${selectedConv ? getGradient(selectedConv.id) : 'from-gray-400 to-gray-500'}`}>
                      {selectedConv ? getConversationInitial(selectedConv) : 'Д'}
                    </AvatarFallback>
                  </Avatar>
                  {selectedConv?.conversation_type === 'direct' && selectedConv?.other_user_online && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-[3px] border-white dark:border-gray-950 rounded-full shadow-sm" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-base truncate">{selectedConv ? getConversationName(selectedConv) : 'Диалог'}</p>
                  {selectedConv?.conversation_type === 'group' ? (
                    <p className="text-xs text-gray-400 flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" /> Групповой чат
                    </p>
                  ) : selectedConv?.other_user_online ? (
                    <p className="text-xs text-emerald-500 font-medium flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> В сети
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400">Не в сети</p>
                  )}
                </div>
              </div>

              {/* Messages Area with Modern Background */}
              <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5" 
                style={{ 
                  background: 'radial-gradient(circle at top, rgba(16,185,129,0.08), transparent 30%), linear-gradient(135deg, #f8fafc 0%, #eef7f4 48%, #ffffff 100%)',
                }}
              >
                {msgLoading ? (
                  <div className="space-y-5">
                    {Array(4).fill(0).map((_, i) => (
                      <div key={i} className={`flex gap-3 ${i % 2 === 0 ? '' : 'flex-row-reverse'}`}>
                        <Skeleton className="h-9 w-9 rounded-full flex-shrink-0" />
                        <Skeleton className={`h-16 rounded-2xl ${i % 2 === 0 ? 'w-56 rounded-tl-md' : 'w-64 rounded-tr-md'}`} />
                      </div>
                    ))}
                  </div>
                ) : !messages || messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full">
                    <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-emerald-50 to-cyan-50 shadow-lg shadow-emerald-500/5 dark:from-emerald-950/30 dark:to-cyan-950/20">
                      <Send className="h-8 w-8 text-emerald-300 dark:text-emerald-600" />
                    </div>
                    <p className="text-gray-600 font-semibold">Начните общение</p>
                    <p className="text-gray-400 text-sm mt-1">Отправьте первое сообщение</p>
                  </div>
                ) : (
                  messages.map((msg, i) => (
                    <MessageBubble
                      key={msg.id}
                      msg={msg}
                      isOwn={Number(msg.sender_id) === Number(user?.id)}
                      showAvatar={i === 0 || messages[i - 1].sender_id !== msg.sender_id}
                      isLast={i === messages.length - 1 || messages[i + 1]?.sender_id !== msg.sender_id}
                    />
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Modern Input Area */}
              <form onSubmit={handleSend} className="flex flex-shrink-0 flex-col gap-3 border-t border-gray-100/80 bg-white/82 p-4 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/88">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.mp4,.webm,.mov"
                  onChange={handleFileSelect}
                />
                {pendingAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {pendingAttachments.map(item => (
                      <div key={item.id} className="flex items-center gap-2 rounded-[20px] border border-gray-200 bg-gray-50 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-900/70">
                        {item.previewUrl ? (
                          <img src={item.previewUrl} alt={item.file.name} className="h-11 w-11 rounded-[14px] object-cover" />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white dark:bg-gray-800">
                            <FileText className="h-5 w-5 text-gray-500" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="max-w-[160px] truncate text-xs font-medium text-gray-700 dark:text-gray-200">{item.file.name}</p>
                          <p className="text-[11px] text-gray-400">{formatFileSize(item.file.size)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePendingAttachment(item.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-gray-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-end gap-3">
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="icon"
                  className="h-12 w-12 rounded-[20px] bg-gray-100/80 transition-colors hover:bg-gray-200 dark:bg-gray-800/80 dark:hover:bg-gray-700 flex-shrink-0"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip className="h-5 w-5 text-gray-400" />
                </Button>
                
                <div className="flex-1 relative">
                  <Input
                    ref={inputRef}
                    placeholder="Написать сообщение..."
                    value={messageText}
                    onChange={e => setMessageText(e.target.value)}
                    className="h-12 rounded-[24px] border-0 bg-gray-100 dark:bg-gray-900 pr-12 pl-4
                      focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-emerald-500/20 dark:focus-visible:bg-gray-900
                      transition-all duration-300 placeholder:text-gray-400"
                  />
                  <button 
                    type="button" 
                    onClick={() => setEmojiOpen(v => !v)}
                    className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[14px] text-gray-400 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-500 dark:hover:bg-emerald-950/30"
                  >
                    <Smile className="h-5 w-5" />
                  </button>
                  {emojiOpen && (
                    <div className="absolute bottom-[calc(100%+10px)] right-0 z-20 w-64 rounded-[24px] border border-gray-200 bg-white p-3 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
                      <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-400">Emoji</p>
                      <div className="grid grid-cols-6 gap-2">
                        {QUICK_EMOJIS.map(emoji => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => insertEmoji(emoji)}
                            className="flex h-9 w-9 items-center justify-center rounded-[14px] text-lg transition hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                <Button
                  type="submit"
                  disabled={(!messageText.trim() && pendingAttachments.length === 0) || sendMessage.isPending}
                  className={cn(
                    'h-12 rounded-[22px] px-5 transition-all duration-300 flex-shrink-0',
                    messageText.trim() || pendingAttachments.length > 0
                      ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/20 hover:scale-[1.03] hover:shadow-xl hover:shadow-emerald-500/25 hover:from-emerald-600 hover:to-cyan-600'
                      : 'bg-gray-200 dark:bg-gray-800 text-gray-400'
                  )}
                >
                  <Send className={cn('h-5 w-5 transition-transform duration-300', (messageText.trim() || pendingAttachments.length > 0) && '-rotate-12')} />
                </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {/* New Chat Dialog - Modern Design */}
      <Dialog open={newChatOpen} onOpenChange={setNewChatOpen}>
        <DialogContent className="sm:max-w-md overflow-hidden rounded-[34px] border-0 p-0 shadow-2xl">
          <div className="bg-gradient-to-br from-[#0f172a] via-[#0f766e] to-[#0891b2] p-6 text-white">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3 text-white">
                <div className="flex h-10 w-10 items-center justify-center rounded-[18px] bg-white/20 backdrop-blur-sm shadow-lg">
                  <Plus className="h-5 w-5" />
                </div>
                <span className="text-xl font-bold">Новый диалог</span>
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4 bg-white dark:bg-gray-950">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 group-focus-within:text-emerald-500 transition-colors duration-300" />
              <Input 
                placeholder="Поиск по имени или телефону..." 
                className="h-12 rounded-[24px] border-0 bg-gray-100 dark:bg-gray-900 pl-11 pr-4
                  focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-emerald-500/20 dark:focus-visible:bg-gray-900
                  transition-all duration-300" 
                value={phoneSearch} 
                onChange={e => setPhoneSearch(e.target.value)} 
              />
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1 scrollbar-thin">
              {searchLoading && phoneSearch.length >= 2 ? (
                <div className="space-y-3 p-2">
                  {Array(3).fill(0).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-2xl">
                      <Skeleton className="h-12 w-12 rounded-xl" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchResults?.items && searchResults.items.length > 0 ? (
                searchResults.items.filter(u => u.id !== user?.id).map((u, i) => (
                  <button 
                    key={u.id} 
                    onClick={() => handleStartChat(u.id)} 
                    disabled={createConversation.isPending}
                    className="w-full flex items-center gap-3 p-3 rounded-[24px] hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition-all duration-200 text-left group"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <Avatar className="h-12 w-12 rounded-xl group-hover:scale-105 transition-transform duration-200">
                      <AvatarFallback className={`bg-gradient-to-br ${getGradient(u.id)} text-white text-sm font-bold rounded-xl`}>
                        {(u.full_name ?? u.full_name_ru ?? '?').charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{u.full_name ?? u.full_name_ru}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{u.phone}</p>
                    </div>
                    {u.store_name && <Badge variant="secondary" className="text-[10px] flex-shrink-0 bg-gray-100 dark:bg-gray-800">{u.store_name}</Badge>}
                  </button>
                ))
              ) : phoneSearch.length >= 2 ? (
                <div className="text-center py-10 text-gray-400">
                  <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-4">
                    <Search className="h-7 w-7 text-gray-300" />
                  </div>
                  <p className="text-sm font-semibold text-gray-500">Не найдено</p>
                  <p className="text-xs text-gray-400 mt-1">Попробуйте другой запрос</p>
                </div>
              ) : (
                <div className="text-center py-10 text-gray-400">
                  <div className="w-16 h-16 rounded-[24px] bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center mx-auto mb-4">
                    <Phone className="h-7 w-7 text-emerald-300 dark:text-emerald-600" />
                  </div>
                  <p className="text-sm font-semibold text-gray-500">Найдите собеседника</p>
                  <p className="text-xs text-gray-400 mt-1">Введите имя или номер телефона</p>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ConvItem({ conv, active, onClick, index, mounted }: { 
  conv: Conversation; 
  active: boolean; 
  onClick: () => void; 
  index: number;
  mounted: boolean;
}) {
  const name = getConversationName(conv)
  const avatar = getConversationAvatar(conv)
  const initial = getConversationInitial(conv)
  const isOnline = conv.conversation_type === 'direct' && conv.other_user_online

  return (
    <button onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 p-3.5 transition-all duration-300 text-left rounded-[26px] group',
        active
          ? 'bg-gradient-to-r from-emerald-50 to-cyan-50 shadow-md shadow-emerald-500/5 dark:from-emerald-950/30 dark:to-cyan-950/20'
          : 'hover:bg-gray-100/80 dark:hover:bg-gray-900/50'
      )}
      style={{ 
        animationDelay: `${index * 30}ms`,
        opacity: mounted ? 1 : 0,
        transform: mounted ? 'translateY(0)' : 'translateY(10px)',
        transition: `all 0.4s ease ${index * 30}ms`
      }}
    >
      <div className="relative flex-shrink-0">
        <Avatar className={cn(
          'h-14 w-14 rounded-2xl transition-all duration-300',
          active ? 'ring-2 ring-emerald-200 dark:ring-emerald-800 shadow-lg shadow-emerald-500/10' : 'group-hover:scale-105'
        )}>
          <AvatarImage src={avatar} />
          <AvatarFallback className={cn('text-sm font-bold text-white rounded-2xl bg-gradient-to-br', getGradient(conv.id))}>
            {initial}
          </AvatarFallback>
        </Avatar>
        {isOnline && (
          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-[3px] border-white dark:border-gray-950 rounded-full shadow-sm" />
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center gap-2">
          <p className={cn(
            'text-sm truncate transition-colors',
            conv.unread_count > 0 ? 'font-bold text-gray-900 dark:text-white' : 'font-semibold text-gray-700 dark:text-gray-300',
            active && 'text-emerald-700 dark:text-emerald-300'
          )}>{name}</p>
          {conv.last_message_at && (
            <span className={cn(
              'text-[11px] flex-shrink-0',
              conv.unread_count > 0 ? 'text-emerald-500 font-semibold' : 'text-gray-400'
            )}>
              {formatRelative(conv.last_message_at)}
            </span>
          )}
        </div>
        <p className={cn(
          'text-xs truncate mt-1 leading-relaxed',
          conv.unread_count > 0 ? 'text-gray-600 dark:text-gray-300 font-medium' : 'text-gray-400'
        )}>
          {conv.last_message_preview ?? 'Нет сообщений'}
        </p>
      </div>
      
      {conv.unread_count > 0 && (
        <span className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white text-[11px] font-bold rounded-full h-6 min-w-[24px] px-2 flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/30 animate-in zoom-in">
          {conv.unread_count > 99 ? '99+' : conv.unread_count}
        </span>
      )}
    </button>
  )
}

function MessageBubble({ msg, isOwn, showAvatar, isLast }: { msg: Message; isOwn: boolean; showAvatar: boolean; isLast: boolean }) {
  const imageAttachments = msg.attachments.filter(att => att.mime_type?.startsWith('image/'))
  const fileAttachments = msg.attachments.filter(att => !att.mime_type?.startsWith('image/'))

  return (
    <div className={cn(
      'flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300',
      isOwn && 'flex-row-reverse',
      !showAvatar && (isOwn ? 'mr-11' : 'ml-11'),
      !isLast && 'mb-1'
    )}>
      {!isOwn && showAvatar ? (
        <Avatar className="h-9 w-9 flex-shrink-0 mt-auto rounded-[14px]">
          <AvatarImage src={msg.sender_avatar ?? undefined} />
          <AvatarFallback className={`text-[10px] font-bold text-white rounded-[14px] bg-gradient-to-br ${getGradient(msg.sender_id)}`}>
            {(msg.sender_name ?? '?')[0]}
          </AvatarFallback>
        </Avatar>
      ) : isOwn && showAvatar ? (
        <div className="w-9 flex-shrink-0" />
      ) : null}
      
      <div className={cn(
        'max-w-[75%] px-4 py-3 text-[14px] leading-relaxed transition-all duration-200',
        isOwn
          ? cn(
            'bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/20',
            showAvatar && isLast ? 'rounded-[24px] rounded-br-md' : showAvatar ? 'rounded-[24px] rounded-tr-md' : isLast ? 'rounded-[24px] rounded-br-md' : 'rounded-[24px]'
          )
          : cn(
            'bg-white/92 dark:bg-gray-800 border border-white/70 dark:border-gray-700/50 shadow-md shadow-gray-500/5',
            showAvatar && isLast ? 'rounded-[24px] rounded-bl-md' : showAvatar ? 'rounded-[24px] rounded-tl-md' : isLast ? 'rounded-[24px] rounded-bl-md' : 'rounded-[24px]'
          )
      )}>
        {!isOwn && showAvatar && (
          <p className="text-[11px] font-bold mb-1 text-emerald-600 dark:text-emerald-400">{msg.sender_name}</p>
        )}
        {imageAttachments.length > 0 && (
          <div className="mb-2 grid gap-2">
            {imageAttachments.map(att => (
              <a key={att.id} href={att.file_url} target="_blank" rel="noreferrer" className="block">
                <img src={att.file_url} alt={att.file_name} className="max-h-64 w-full rounded-[18px] object-cover" />
              </a>
            ))}
          </div>
        )}
        {fileAttachments.length > 0 && (
          <div className="mb-2 grid gap-2">
            {fileAttachments.map(att => (
              <a
                key={att.id}
                href={att.file_url}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  'flex items-center gap-3 rounded-[18px] border px-3 py-2.5',
                  isOwn
                    ? 'border-white/15 bg-white/10 text-white'
                    : 'border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-900/70 dark:text-gray-200'
                )}
              >
                <div className={cn('flex h-10 w-10 items-center justify-center rounded-[14px]', isOwn ? 'bg-white/15' : 'bg-white dark:bg-gray-800')}>
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{att.file_name}</p>
                  <p className={cn('text-[11px]', isOwn ? 'text-emerald-50/80' : 'text-gray-400')}>{formatFileSize(att.file_size)}</p>
                </div>
                <Download className="h-4 w-4 flex-shrink-0" />
              </a>
            ))}
          </div>
        )}
        {msg.content && <p className="whitespace-pre-wrap break-words">{msg.content}</p>}
        <div className={cn('flex items-center gap-1.5 mt-1.5', isOwn ? 'justify-end' : '')}>
          <p className={cn('text-[11px]', isOwn ? 'text-emerald-50/80' : 'text-gray-400')}>
            {formatRelative(msg.created_at)}
          </p>
          {isOwn && (
            <CheckCheck className="h-3.5 w-3.5 text-emerald-50/70" />
          )}
        </div>
      </div>
    </div>
  )
}
