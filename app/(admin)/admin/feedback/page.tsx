'use client'

import { useState, useEffect } from 'react'
import { usePendingReviews, usePlatformFeedback, useFeedbackStats, useNPSSurveys, useModerateReview } from '@/lib/hooks/useFeedback'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  MessageCircle, Star, AlertCircle, ThumbsUp, CheckCircle, XCircle, Clock,
  TrendingUp, Bug, Lightbulb, Heart, AlertTriangle, HelpCircle, BarChart3,
  User, Calendar, ArrowUpRight, Inbox, Megaphone
} from 'lucide-react'
import { toast } from 'sonner'

const STATUS_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  new: { label: 'Новый', color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300', dot: 'bg-blue-500' },
  in_progress: { label: 'В работе', color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', dot: 'bg-amber-500' },
  resolved: { label: 'Решён', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', dot: 'bg-emerald-500' },
  closed: { label: 'Закрыт', color: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400', dot: 'bg-gray-400' },
}

const TYPE_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  bug: { label: 'Ошибка', icon: <Bug className="h-3.5 w-3.5" />, color: 'text-red-500' },
  feature: { label: 'Функция', icon: <Lightbulb className="h-3.5 w-3.5" />, color: 'text-amber-500' },
  improvement: { label: 'Улучшение', icon: <TrendingUp className="h-3.5 w-3.5" />, color: 'text-blue-500' },
  complaint: { label: 'Жалоба', icon: <AlertTriangle className="h-3.5 w-3.5" />, color: 'text-orange-500' },
  praise: { label: 'Благодарность', icon: <Heart className="h-3.5 w-3.5" />, color: 'text-pink-500' },
  other: { label: 'Другое', icon: <HelpCircle className="h-3.5 w-3.5" />, color: 'text-gray-500' },
}

function AnimatedNumber({ value }: { value: number | string }) {
  return <span className="tabular-nums">{value}</span>
}

export default function AdminFeedbackPage() {
  const [mounted, setMounted] = useState(false)
  const [tab, setTab] = useState('reviews')

  useEffect(() => { setMounted(true) }, [])

  const { data: pendingReviews, isLoading: loadingReviews } = usePendingReviews({ limit: 50 })
  const { data: platformFeedback, isLoading: loadingFeedback } = usePlatformFeedback({ limit: 50 })
  const { data: stats } = useFeedbackStats()
  const { data: npsSurveys } = useNPSSurveys()
  const moderateMut = useModerateReview()

  const handleModerate = async (id: number, status: string) => {
    try {
      await moderateMut.mutateAsync({ id, data: { status } })
      toast.success(status === 'approved' ? 'Отзыв одобрен' : 'Отзыв отклонён')
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const statCards = [
    { label: 'Всего обращений', value: stats?.total_feedback ?? 0, icon: MessageCircle, gradient: 'from-fuchsia-500 to-purple-600', shadow: 'shadow-fuchsia-200 dark:shadow-fuchsia-900/20' },
    { label: 'Ожидают ответа', value: stats?.pending_count ?? 0, icon: Clock, gradient: 'from-amber-400 to-orange-500', shadow: 'shadow-amber-200 dark:shadow-amber-900/20' },
    { label: 'Решено сегодня', value: stats?.resolved_today ?? 0, icon: CheckCircle, gradient: 'from-emerald-400 to-teal-500', shadow: 'shadow-emerald-200 dark:shadow-emerald-900/20' },
    { label: 'Ср. время (ч)', value: stats?.avg_resolution_hours?.toFixed(1) ?? '—', icon: BarChart3, gradient: 'from-blue-400 to-indigo-500', shadow: 'shadow-blue-200 dark:shadow-blue-900/20' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`transition-all duration-600 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-700 p-6 text-white shadow-xl">
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Отзывы и обратная связь</h1>
                <p className="text-white/70 text-sm">Модерация отзывов, обратная связь, NPS-опросы</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className={`grid grid-cols-2 lg:grid-cols-4 gap-3 transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        {statCards.map((s, i) => (
          <div
            key={s.label}
            className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 hover:shadow-lg ${s.shadow} transition-all duration-500 hover:-translate-y-0.5`}
            style={{ transitionDelay: `${i * 50}ms` }}
          >
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.gradient} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}>
                <s.icon className="h-5 w-5 text-white" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-gray-300 dark:text-gray-600 group-hover:text-gray-400 transition-colors" />
            </div>
            <p className="text-2xl font-bold"><AnimatedNumber value={s.value} /></p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className={`transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-gray-100/80 dark:bg-gray-800/80 backdrop-blur rounded-xl p-1 h-auto">
            <TabsTrigger value="reviews" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-900 data-[state=active]:shadow-sm px-4 py-2 gap-2 transition-all">
              <Star className="h-4 w-4" />
              <span>Отзывы</span>
              {pendingReviews && pendingReviews.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                  {pendingReviews.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="platform" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-900 data-[state=active]:shadow-sm px-4 py-2 gap-2 transition-all">
              <Megaphone className="h-4 w-4" />
              <span>Обратная связь</span>
              {platformFeedback && platformFeedback.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                  {platformFeedback.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="nps" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-900 data-[state=active]:shadow-sm px-4 py-2 gap-2 transition-all">
              <ThumbsUp className="h-4 w-4" />
              <span>NPS</span>
              {npsSurveys && npsSurveys.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300">
                  {npsSurveys.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Reviews Tab */}
          <TabsContent value="reviews" className="mt-4">
            {loadingReviews ? (
              <div className="space-y-3">
                {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
              </div>
            ) : !pendingReviews || pendingReviews.length === 0 ? (
              <EmptyState icon={<Star className="h-12 w-12" />} title="Нет отзывов на модерации" description="Все отзывы проверены" />
            ) : (
              <div className="space-y-3">
                {pendingReviews.map((review, i) => (
                  <div
                    key={review.id}
                    className="group rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 hover:shadow-md transition-all duration-300 hover:border-gray-200 dark:hover:border-gray-700 animate-in fade-in slide-in-from-bottom-2"
                    style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 flex items-center justify-center shrink-0">
                        <Star className="h-5 w-5 text-amber-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <p className="font-semibold">{review.course_title ?? `Курс #${review.course_id}`}</p>
                          <div className="flex gap-0.5">
                            {Array(5).fill(0).map((_, si) => (
                              <Star key={si} className={`h-3.5 w-3.5 transition-colors ${si < review.overall_rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 dark:text-gray-700'}`} />
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                          <User className="h-3 w-3" />
                          <span>{review.user_name ?? 'Аноним'}</span>
                          <span className="text-gray-300 dark:text-gray-600">·</span>
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(review.created_at).toLocaleDateString('ru')}</span>
                        </div>
                        {review.title && <p className="text-sm font-medium mb-1">{review.title}</p>}
                        {review.review_text && <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{review.review_text}</p>}
                        {(review.pros || review.cons) && (
                          <div className="mt-2 flex gap-4 text-xs">
                            {review.pros && <span className="text-emerald-600 dark:text-emerald-400">+ {review.pros}</span>}
                            {review.cons && <span className="text-red-500 dark:text-red-400">− {review.cons}</span>}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          onClick={() => handleModerate(review.id, 'approved')}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-600 dark:bg-emerald-950/30 dark:hover:bg-emerald-900/50 dark:text-emerald-400 rounded-xl h-9 w-9 p-0 transition-all duration-300 hover:scale-110"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleModerate(review.id, 'rejected')}
                          className="bg-red-50 hover:bg-red-100 text-red-500 dark:bg-red-950/30 dark:hover:bg-red-900/50 dark:text-red-400 rounded-xl h-9 w-9 p-0 transition-all duration-300 hover:scale-110"
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Platform Feedback Tab */}
          <TabsContent value="platform" className="mt-4">
            {loadingFeedback ? (
              <div className="space-y-3">
                {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
              </div>
            ) : !platformFeedback || platformFeedback.length === 0 ? (
              <EmptyState icon={<AlertCircle className="h-12 w-12" />} title="Нет обращений" description="Пока никто не отправил обратную связь" />
            ) : (
              <div className="space-y-3">
                {platformFeedback.map((fb, i) => {
                  const typeInfo = TYPE_CONFIG[fb.feedback_type] || TYPE_CONFIG.other
                  const statusInfo = STATUS_CONFIG[fb.status] || STATUS_CONFIG.new

                  return (
                    <div
                      key={fb.id}
                      className="group rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 hover:shadow-md transition-all duration-300 hover:border-gray-200 dark:hover:border-gray-700 animate-in fade-in slide-in-from-bottom-2"
                      style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-gray-50 dark:bg-gray-800 ${typeInfo.color} transition-transform duration-300 group-hover:scale-110`}>
                          {typeInfo.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3 mb-1">
                            <p className="font-semibold">{fb.subject}</p>
                            <Badge className={`${statusInfo.color} border-0 rounded-lg text-[10px] font-semibold px-2 py-0.5 shrink-0 flex items-center gap-1`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                              {statusInfo.label}
                            </Badge>
                          </div>
                          {fb.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-2 mb-2">{fb.description}</p>
                          )}
                          <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                            <span className={`flex items-center gap-1 ${typeInfo.color}`}>
                              {typeInfo.icon}
                              {typeInfo.label}
                            </span>
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {fb.user_name ?? 'Пользователь'}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(fb.created_at).toLocaleDateString('ru')}
                            </span>
                            {fb.resolution_note && (
                              <span className="flex items-center gap-1 text-emerald-500">
                                <CheckCircle className="h-3 w-3" />
                                Есть ответ
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* NPS Tab */}
          <TabsContent value="nps" className="mt-4">
            {!npsSurveys || npsSurveys.length === 0 ? (
              <EmptyState icon={<ThumbsUp className="h-12 w-12" />} title="Нет NPS-опросов" description="Создайте первый NPS-опрос для оценки лояльности" />
            ) : (
              <div className="space-y-3">
                {npsSurveys.map((s, i) => {
                  const npsColor = s.nps_score !== null
                    ? s.nps_score >= 50 ? 'text-emerald-500' : s.nps_score >= 0 ? 'text-amber-500' : 'text-red-500'
                    : 'text-gray-400'
                  const npsBg = s.nps_score !== null
                    ? s.nps_score >= 50 ? 'from-emerald-400 to-teal-500' : s.nps_score >= 0 ? 'from-amber-400 to-orange-500' : 'from-red-400 to-rose-500'
                    : 'from-gray-300 to-gray-400'

                  return (
                    <div
                      key={s.id}
                      className="group rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 hover:shadow-md transition-all duration-300 hover:border-gray-200 dark:hover:border-gray-700 animate-in fade-in slide-in-from-bottom-2"
                      style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${npsBg} flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform duration-300`}>
                          <span className="text-xl font-bold text-white">{s.nps_score?.toFixed(0) ?? '—'}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold">{s.name}</p>
                            {s.is_active ? (
                              <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-0 rounded-lg text-[10px] font-semibold px-2 py-0.5 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Активен
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400 border-0 rounded-lg text-[10px] font-semibold px-2 py-0.5">
                                Неактивен
                              </Badge>
                            )}
                          </div>
                          {s.description && (
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1.5 line-clamp-1">{s.description}</p>
                          )}
                          <div className="flex items-center gap-3 text-xs text-gray-400">
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {s.total_responses} ответов
                            </span>
                            {s.start_date && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(s.start_date).toLocaleDateString('ru')}
                                {s.end_date && ` — ${new Date(s.end_date).toLocaleDateString('ru')}`}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className={`text-2xl font-bold ${npsColor}`}>{s.nps_score?.toFixed(0) ?? '—'}</p>
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider">NPS</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 animate-in fade-in duration-500">
      <div className="w-20 h-20 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mb-4 text-gray-300 dark:text-gray-600">
        {icon}
      </div>
      <p className="font-semibold text-gray-500 dark:text-gray-400 mb-1">{title}</p>
      <p className="text-sm text-gray-400 dark:text-gray-500">{description}</p>
    </div>
  )
}
