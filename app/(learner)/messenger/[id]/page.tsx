'use client'

import { useState, useEffect, useRef, use } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { messengerApi } from '@/lib/api/messenger'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/stores/auth'
import { formatRelative } from '@/lib/utils/format'
import { Send, ArrowLeft, Users, Smile, Plus, Video, CheckCheck, Paperclip, X, FileText, Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Conversation, Message } from '@/lib/types/messenger'
import { toast } from 'sonner'
import Link from 'next/link'

// Enhanced gradient palette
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

export default function MessengerConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idStr } = use(params)
  const conversationId = Number(idStr)
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [messageText, setMessageText] = useState('')
  const [mounted, setMounted] = useState(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setMounted(true) }, [])

  const { data: conversation, isLoading: convLoading } = useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: () => messengerApi.conversation(conversationId),
    enabled: !!conversationId,
  })

  const { data: messages, isLoading: msgLoading } = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messengerApi.messages(conversationId, { limit: 50 }),
    enabled: !!conversationId,
    refetchInterval: 5000,
  })

  const sendMessage = useMutation({
    mutationFn: async ({ content, files }: { content: string; files: File[] }) => {
      if (files.length > 0) {
        const uploaded = []
        for (const file of files) {
          uploaded.push(await messengerApi.uploadAttachment(conversationId, file))
        }
        return messengerApi.sendWithAttachments(conversationId, {
          content: content || undefined,
          attachment_ids: uploaded.map(item => item.id),
        })
      }
      return messengerApi.send(conversationId, content)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messages', conversationId] })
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

  const markRead = useMutation({
    mutationFn: (id: number) => messengerApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  })

  useEffect(() => {
    if (conversationId) {
      markRead.mutate(conversationId)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [conversationId])

  const prevMessageCountRef = useRef<number>(0)
  useEffect(() => {
    const currentCount = messages?.length ?? 0
    if (currentCount !== prevMessageCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: prevMessageCountRef.current === 0 ? 'auto' : 'smooth' })
      prevMessageCountRef.current = currentCount
    }
  }, [messages])

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = messageText.trim()
    if ((!trimmed && pendingAttachments.length === 0) || !conversationId) return
    sendMessage.mutate({ content: trimmed, files: pendingAttachments.map(item => item.file) })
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

  const convName = conversation ? getConversationName(conversation) : 'Диалог'
  const convAvatar = conversation ? getConversationAvatar(conversation) : undefined
  const convInitial = conversation ? getConversationInitial(conversation) : 'Д'
  const isOnline = conversation?.conversation_type === 'direct' && conversation?.other_user_online

  return (
    <div className={cn(
      "flex flex-col h-[calc(100vh-5rem)] overflow-hidden rounded-[38px]",
      "bg-white/90 dark:bg-gray-950/90 backdrop-blur-xl",
      "border border-white/70 dark:border-gray-800/70",
      "shadow-[0_34px_90px_-40px_rgba(15,23,42,0.35)]",
      "-m-4 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.08),transparent_30%),linear-gradient(180deg,#f7faf9_0%,#eef6f4_55%,#f8fafc_100%)] lg:-m-6 transition-all duration-500 dark:bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.14),transparent_24%),linear-gradient(180deg,#071411_0%,#0b1720_40%,#111827_100%)]",
      mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
    )}>
      {/* Modern Header */}
      <div className="h-[5rem] border-b border-gray-100/80 dark:border-gray-800 flex items-center px-5 gap-4 flex-shrink-0 bg-white/88 dark:bg-gray-950/90 backdrop-blur-xl">
        <Link
          href="/messenger"
          className="w-11 h-11 rounded-[18px] bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all duration-200 hover:scale-[1.02]"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        
        {convLoading ? (
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-2xl" />
            <div className="space-y-2.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ) : (
          <>
            <div className="relative">
              <Avatar className="h-12 w-12 rounded-[20px] ring-2 ring-emerald-100 dark:ring-emerald-900/30 transition-transform hover:scale-105 duration-300">
                <AvatarImage src={convAvatar} />
                <AvatarFallback className={`text-sm font-bold text-white rounded-2xl bg-gradient-to-br ${conversation ? getGradient(conversation.id) : 'from-gray-400 to-gray-500'}`}>
                  {convInitial}
                </AvatarFallback>
              </Avatar>
              {isOnline && (
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-[3px] border-white dark:border-gray-950 rounded-full shadow-sm" />
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="font-bold text-base truncate">{convName}</p>
              {conversation?.conversation_type === 'group' ? (
                <p className="text-xs text-gray-400 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" /> Групповой чат
                </p>
              ) : isOnline ? (
                <p className="text-xs text-emerald-500 font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> В сети
                </p>
              ) : (
                <p className="text-xs text-gray-400">Не в сети</p>
              )}
            </div>

            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="w-11 h-11 rounded-[18px] hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <Video className="h-5 w-5 text-gray-500" />
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Messages Area */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-5 py-6 space-y-5 scrollbar-thin"
        style={{ 
          background: 'radial-gradient(circle at top, rgba(16,185,129,0.08), transparent 30%), linear-gradient(135deg, #f8fafc 0%, #eef7f4 48%, #ffffff 100%)',
        }}
      >
        {msgLoading ? (
          <div className="space-y-5">
            {Array(5).fill(0).map((_, i) => (
              <div key={i} className={`flex gap-3 ${i % 2 === 0 ? '' : 'flex-row-reverse'}`}>
                <Skeleton className="h-9 w-9 rounded-full flex-shrink-0" />
                <Skeleton className={`h-16 rounded-2xl ${i % 2 === 0 ? 'w-56 rounded-tl-md' : 'w-64 rounded-tr-md'}`} />
              </div>
            ))}
          </div>
        ) : !messages || messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="w-24 h-24 rounded-[30px] bg-gradient-to-br from-emerald-50 to-cyan-50 dark:from-emerald-950/30 dark:to-cyan-950/20 flex items-center justify-center mb-5 shadow-xl shadow-emerald-500/5">
              <Send className="h-10 w-10 text-emerald-300 dark:text-emerald-600" />
            </div>
            <h3 className="font-bold text-lg text-gray-700 dark:text-gray-200">Начните общение</h3>
            <p className="text-gray-400 text-sm mt-2 text-center max-w-xs">Отправьте первое сообщение, чтобы начать разговор</p>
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
      <form onSubmit={handleSend} className="p-4 border-t border-gray-100/80 dark:border-gray-800 bg-white/88 dark:bg-gray-950/90 backdrop-blur-xl flex flex-col gap-3 flex-shrink-0">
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
          className="w-12 h-12 rounded-[20px] bg-gray-100/80 hover:bg-gray-200 dark:bg-gray-800/80 dark:hover:bg-gray-700 transition-colors flex-shrink-0"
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
            className="pr-12 pl-4 bg-gray-100 dark:bg-gray-900 border-0 rounded-[24px] h-12 
              focus-visible:ring-2 focus-visible:ring-emerald-500/20 focus-visible:bg-white dark:focus-visible:bg-gray-900
              transition-all duration-300 placeholder:text-gray-400"
          />
          <button 
            type="button" 
            onClick={() => setEmojiOpen(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-[14px] text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-all duration-200"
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
            'rounded-[22px] h-12 px-5 transition-all duration-300 flex-shrink-0',
            messageText.trim() || pendingAttachments.length > 0
              ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 hover:scale-[1.03]'
              : 'bg-gray-200 dark:bg-gray-800 text-gray-400'
          )}
        >
          <Send className={cn('h-5 w-5 transition-transform duration-300', (messageText.trim() || pendingAttachments.length > 0) && '-rotate-12')} />
        </Button>
        </div>
      </form>
    </div>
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
