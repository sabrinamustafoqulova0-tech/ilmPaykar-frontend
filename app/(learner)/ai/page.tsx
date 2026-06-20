'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useChatHistory, useConversation, useAIQuota, useSendMessage, useDeleteConversation } from '@/lib/hooks/useAI'
import { Button } from '@/components/ui/button'
import {
  Bot, Send, Plus, Trash2, MessageSquare, Zap, Sparkles,
  BookOpen, Lightbulb, HelpCircle, Clock, PanelLeftClose, PanelLeft,
} from 'lucide-react'
import { toast } from 'sonner'

interface LocalMessage {
  id: string | number
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

const SUGGESTED_PROMPTS = [
  { icon: BookOpen, text: 'Какие курсы мне подойдут?', color: 'from-blue-500 to-cyan-500' },
  { icon: Lightbulb, text: 'Помоги понять последнюю тему', color: 'from-amber-500 to-orange-500' },
  { icon: HelpCircle, text: 'Как подготовиться к экзамену?', color: 'from-violet-500 to-purple-500' },
  { icon: Zap, text: 'Составь план обучения', color: 'from-emerald-500 to-teal-500' },
]

export default function LearnerAIPage() {
  const [message, setMessage] = useState('')
  const [activeConvId, setActiveConvId] = useState<number | null>(null)
  const [localMessages, setLocalMessages] = useState<LocalMessage[]>([])
  const [sending, setSending] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mounted, setMounted] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setMounted(true) }, [])

  const { data: history } = useChatHistory({ limit: 30 })
  const { data: conversation } = useConversation(activeConvId ?? 0)
  const { data: quota } = useAIQuota()
  const sendMut = useSendMessage()
  const deleteMut = useDeleteConversation()

  const serverMessages: LocalMessage[] = (conversation?.messages ?? []).map((m: any) => ({
    id: m.id, role: m.role, content: m.content, created_at: m.created_at,
  }))
  const displayMessages = serverMessages.length > 0 ? serverMessages : localMessages

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [displayMessages.length, sending])

  useEffect(() => {
    if (serverMessages.length > 0) setLocalMessages([])
  }, [serverMessages.length])

  const handleSend = useCallback(async (text?: string) => {
    const msg = (text ?? message).trim()
    if (!msg || sending) return

    const userMsg: LocalMessage = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: msg,
      created_at: new Date().toISOString(),
    }

    setMessage('')
    setSending(true)
    setLocalMessages(prev => [...prev, userMsg])

    try {
      const res = await sendMut.mutateAsync({ message: msg, conversation_id: activeConvId ?? undefined })
      setActiveConvId(res.conversation_id)
      if (res.message) {
        setLocalMessages(prev => [...prev, {
          id: `local-ai-${Date.now()}`,
          role: 'assistant',
          content: res.message,
          created_at: new Date().toISOString(),
        }])
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка отправки сообщения')
      setLocalMessages(prev => prev.filter(m => m.id !== userMsg.id))
      setMessage(msg)
    } finally {
      setSending(false)
    }
  }, [message, sending, activeConvId, sendMut])

  const handleNewChat = () => {
    setActiveConvId(null)
    setLocalMessages([])
  }

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation()
    try {
      await deleteMut.mutateAsync(id)
      if (activeConvId === id) {
        setActiveConvId(null)
        setLocalMessages([])
      }
    } catch {}
  }

  const handleSelectConv = (id: number) => {
    setActiveConvId(id)
    setLocalMessages([])
  }

  const historyList = Array.isArray(history) ? history : (history as any)?.items ?? []
  const quotaUsed = quota?.daily_messages_used ?? 0
  const quotaLimit = quota?.daily_messages_limit ?? 50
  const quotaPct = Math.min(100, (quotaUsed / quotaLimit) * 100)

  return (
    <div className={`flex h-[calc(100vh-6rem)] gap-0 max-w-6xl mx-auto transition-all duration-600 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
      {/* Sidebar */}
      <div className={`flex-shrink-0 hidden md:flex flex-col transition-all duration-400 overflow-hidden ${sidebarOpen ? 'w-72 pr-3' : 'w-0 pr-0'}`}>
        <Button
          onClick={handleNewChat}
          className="w-full mb-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:shadow-emerald-500/30 hover:-translate-y-0.5 rounded-xl h-11 transition-all duration-300"
        >
          <Plus className="h-4 w-4 mr-2" /> Новый чат
        </Button>

        {/* Quota */}
        {quota && (
          <div className="mb-3 p-3 rounded-xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-gray-400 flex items-center gap-1"><Zap className="h-3 w-3 text-emerald-500" /> Лимит</span>
              <span className="font-semibold text-gray-600 dark:text-gray-300">{quotaUsed}/{quotaLimit}</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  quotaPct > 80 ? 'bg-gradient-to-r from-red-400 to-orange-500'
                    : quotaPct > 50 ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
                      : 'bg-gradient-to-r from-emerald-400 to-teal-500'
                }`}
                style={{ width: `${quotaPct}%` }}
              />
            </div>
          </div>
        )}

        {/* History */}
        <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2 px-1">История</p>
        <div className="flex-1 overflow-y-auto space-y-0.5">
          {historyList.length === 0 && (
            <div className="text-center py-6">
              <MessageSquare className="h-6 w-6 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
              <p className="text-xs text-gray-400">Нет чатов</p>
            </div>
          )}
          {historyList.map((conv: any, i: number) => (
            <div
              key={conv.id}
              className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer text-sm transition-all duration-300 animate-in fade-in slide-in-from-left-2 ${
                activeConvId === conv.id
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-2 border-emerald-200 dark:border-emerald-800/50 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 border-2 border-transparent hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:border-gray-100 dark:hover:border-gray-800'
              }`}
              style={{ animationDelay: `${i * 30}ms`, animationFillMode: 'both' }}
              onClick={() => handleSelectConv(conv.id)}
            >
              <MessageSquare className={`h-3.5 w-3.5 flex-shrink-0 ${activeConvId === conv.id ? 'text-emerald-500' : 'opacity-40'}`} />
              <span className="flex-1 truncate text-[13px]">{conv.title ?? `Чат #${conv.id}`}</span>
              <button
                onClick={e => handleDelete(e, conv.id)}
                className="opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all duration-200 p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-0">
        {/* Chat header bar */}
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden md:flex items-center justify-center w-9 h-9 rounded-xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all duration-300 text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">AI Помощник</h2>
              <p className="text-[10px] text-gray-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Онлайн
              </p>
            </div>
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
          {displayMessages.length === 0 && !sending ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center h-full px-6 py-12">
              <div className="relative mb-6 animate-in fade-in zoom-in-50 duration-500">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 flex items-center justify-center shadow-2xl shadow-emerald-500/30">
                  <Sparkles className="h-10 w-10 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-green-400 border-2 border-white dark:border-gray-900 animate-pulse" />
              </div>

              <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent animate-in fade-in slide-in-from-bottom-2 duration-500 delay-100" style={{ animationFillMode: 'both' }}>
                AI Помощник
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mt-2 text-center max-w-md text-sm animate-in fade-in slide-in-from-bottom-2 duration-500 delay-150" style={{ animationFillMode: 'both' }}>
                Я помогу вам с обучением: подберу курсы, объясню темы, составлю план подготовки
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8 max-w-lg w-full">
                {SUGGESTED_PROMPTS.map((prompt, i) => {
                  const Icon = prompt.icon
                  return (
                    <button
                      key={i}
                      onClick={() => handleSend(prompt.text)}
                      className="group flex items-center gap-3 p-4 rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-xl hover:border-emerald-200 dark:hover:border-emerald-800 hover:-translate-y-0.5 transition-all duration-300 text-left animate-in fade-in slide-in-from-bottom-2"
                      style={{ animationDelay: `${200 + i * 80}ms`, animationFillMode: 'both' }}
                    >
                      <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${prompt.color} flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-110 transition-transform duration-300`}>
                        <Icon className="h-4 w-4 text-white" />
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-300 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors duration-300 leading-tight">
                        {prompt.text}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            /* Message thread */
            <div className="p-4 space-y-4">
              {displayMessages.map((msg, i) => (
                <div
                  key={msg.id}
                  className={`flex animate-in fade-in duration-300 ${msg.role === 'user' ? 'justify-end slide-in-from-right-2' : 'justify-start slide-in-from-left-2'}`}
                  style={{ animationDelay: `${i * 30}ms`, animationFillMode: 'both' }}
                >
                  <div className={`flex items-end gap-2 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
                        : 'bg-gradient-to-br from-emerald-400 to-teal-600'
                    }`}>
                      {msg.role === 'user'
                        ? <span className="text-white text-xs font-bold">Я</span>
                        : <Bot className="h-3.5 w-3.5 text-white" />
                      }
                    </div>
                    <div className={`rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-br-md shadow-md shadow-emerald-500/10'
                        : 'bg-gray-50 dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700 rounded-bl-md'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      <p className={`text-[10px] mt-1.5 flex items-center gap-0.5 ${msg.role === 'user' ? 'text-white/40' : 'text-gray-400'}`}>
                        <Clock className="h-2.5 w-2.5" />
                        {new Date(msg.created_at).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {sending && (
                <div className="flex justify-start animate-in fade-in slide-in-from-left-2 duration-300">
                  <div className="flex items-end gap-2 max-w-[80%]">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                      <Bot className="h-3.5 w-3.5 text-white" />
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700 rounded-2xl rounded-bl-md px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="mt-3">
          {quota?.can_use === false && (
            <div className="flex items-center gap-2 mb-2 p-3 rounded-xl border-2 border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-900/20">
              <Zap className="h-4 w-4 text-red-500 flex-shrink-0" />
              <p className="text-xs text-red-600 dark:text-red-400">
                Лимит сообщений исчерпан. Обновление: {quota.resets_at ? new Date(quota.resets_at).toLocaleString('ru') : 'скоро'}
              </p>
            </div>
          )}
          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <input
                className="w-full h-12 pl-4 pr-4 rounded-xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/20 focus:border-emerald-300 dark:focus:border-emerald-700 hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 transition-all duration-300 placeholder:text-gray-400"
                placeholder={quota?.can_use === false ? 'Лимит исчерпан...' : 'Введите сообщение...'}
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                disabled={quota?.can_use === false || sending}
              />
            </div>
            <Button
              onClick={() => handleSend()}
              disabled={sending || !message.trim() || quota?.can_use === false}
              className="h-12 w-12 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:shadow-emerald-500/30 hover:-translate-y-0.5 disabled:opacity-50 disabled:shadow-none disabled:translate-y-0 transition-all duration-300"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
