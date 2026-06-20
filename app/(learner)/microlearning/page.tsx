'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useDailyChallenge, useStreak, useLeaderboard, useTodayTip, useSubmitDailyChallenge, useMicroLessons } from '@/lib/hooks/useMicrolearning'
import type { DailyChallengeResult } from '@/lib/types/microlearning'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Zap, Play, Flame, Trophy, Lightbulb,
  BookOpen, CheckCircle, Sparkles, Clock, ArrowRight,
  Crown, Medal, Star, FileText,
} from 'lucide-react'
import { toast } from 'sonner'

const MEDAL_COLORS = ['text-amber-500', 'text-gray-400', 'text-amber-700']

function getChallengeQuestionText(question: Record<string, any>) {
  return question.question_ru ?? question.question ?? 'Вопрос'
}

function getChallengeOptions(question: Record<string, any>) {
  if (Array.isArray(question.options)) {
    return question.options.map((option: any, index: number) => ({
      value: index,
      label: option?.text_ru ?? option?.text ?? option?.label ?? `Вариант ${index + 1}`,
    }))
  }

  if (Array.isArray(question.options_ru)) {
    return question.options_ru.map((option: string, index: number) => ({
      value: index,
      label: option,
    }))
  }

  return []
}

export default function LearnerMicrolearningPage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const { data: daily } = useDailyChallenge()
  const { data: streak } = useStreak()
  const { data: leaderboard } = useLeaderboard({ period: 'week' })
  const { data: tip } = useTodayTip()
  const { data: lessonsData } = useMicroLessons({ page: 1, page_size: 20 })
  const submitMut = useSubmitDailyChallenge()
  const router = useRouter()
  const [expandedLesson, setExpandedLesson] = useState<number | null>(null)
  const [dailyAnswers, setDailyAnswers] = useState<number[]>([])
  const [dailyStartedAt, setDailyStartedAt] = useState<number | null>(null)
  const [dailyResult, setDailyResult] = useState<DailyChallengeResult | null>(null)

  const lessons = lessonsData?.items ?? []
  const dailyQuestions = daily?.questions ?? []
  const dailyAnsweredCount = dailyAnswers.filter(answer => answer >= 0).length
  const canSubmitDaily = !!daily && !daily.is_completed && dailyQuestions.length > 0 && dailyAnsweredCount === dailyQuestions.length

  useEffect(() => {
    if (!daily) {
      setDailyAnswers([])
      setDailyStartedAt(null)
      setDailyResult(null)
      return
    }

    setDailyAnswers((daily.questions ?? []).map(() => -1))
    setDailyStartedAt(Date.now())
    setDailyResult(null)
  }, [daily?.id])

  const handleSelectDailyAnswer = useCallback((questionIndex: number, answerIndex: number) => {
    setDailyAnswers(prev => {
      const next = [...prev]
      next[questionIndex] = answerIndex
      return next
    })
  }, [])

  const handleStartDaily = useCallback(() => {
    if (!daily) return
    if (daily.is_completed) {
      toast.error('Задание на сегодня уже выполнено')
      return
    }
    if (dailyQuestions.length === 0) {
      toast.error('Для задания не найдены вопросы')
      return
    }
    if (dailyAnsweredCount !== dailyQuestions.length) {
      toast.error('Ответьте на все вопросы перед отправкой')
      return
    }

    submitMut.mutate(
      {
        answers: dailyAnswers,
        time_spent_seconds: Math.max(
          1,
          Math.round((Date.now() - (dailyStartedAt ?? Date.now())) / 1000),
        ),
      },
      {
        onSuccess: (result) => {
          setDailyResult(result)
          toast.success(`Результат: ${result.score}/${result.total_questions} верно! +${result.points_earned} баллов`)
        },
        onError: () => toast.error('Ошибка при отправке задания'),
      },
    )
  }, [daily, dailyAnsweredCount, dailyAnswers, dailyQuestions.length, dailyStartedAt, submitMut])

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Hero Banner */}
      <div className={`transition-all duration-600 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 p-6 md:p-8 text-white shadow-xl shadow-amber-500/20">
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />
          <div className="absolute top-8 right-32 w-12 h-12 rounded-full bg-white/5" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-amber-100/90 text-xs font-medium flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> Быстрое обучение
                </p>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Микрообучение</h1>
              </div>
            </div>
            <p className="text-amber-100/80 text-sm max-w-md ml-[52px]">
              Ежедневные задания, микроуроки и рейтинг
            </p>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        {[
          { icon: Flame, value: streak?.current_streak ?? 0, label: 'Дней подряд', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20', gradient: 'from-orange-400 to-red-500' },
          { icon: Trophy, value: streak?.total_points_earned ?? 0, label: 'Баллов', color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', gradient: 'from-amber-400 to-yellow-500' },
          { icon: Play, value: lessons.length, label: 'Микроуроков', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', gradient: 'from-blue-400 to-indigo-500' },
          { icon: CheckCircle, value: streak?.total_challenges_completed ?? 0, label: 'Заданий выполнено', color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20', gradient: 'from-emerald-400 to-teal-500' },
        ].map((stat, i) => (
          <div
            key={stat.label}
            className="group rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-400 animate-in fade-in slide-in-from-bottom-2"
            style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
          >
            <div className={`h-1 bg-gradient-to-r ${stat.gradient}`} />
            <div className="p-4 text-center">
              <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform duration-300`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tip of the day */}
      {tip && (
        <div className={`transition-all duration-600 delay-100 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="rounded-2xl border-2 border-amber-200/50 dark:border-amber-800/30 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 shadow-sm overflow-hidden">
            <div className="p-5 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                <Lightbulb className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-0.5">Совет дня</p>
                <p className="text-sm font-semibold">{tip.title_ru}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">{tip.content_ru}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className={`transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <Tabs defaultValue="daily">
          <TabsList className="bg-white dark:bg-gray-900 border-2 border-white dark:border-gray-800 shadow-sm rounded-xl p-1 h-auto flex-wrap">
            {[
              { value: 'daily', icon: Zap, label: 'Задание дня' },
              { value: 'lessons', icon: Play, label: 'Микроуроки', count: lessons.length },
              { value: 'leaderboard', icon: Trophy, label: 'Рейтинг' },
            ].map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="rounded-lg px-3 py-2 text-xs font-medium data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-500 data-[state=active]:to-orange-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-300 flex items-center gap-1.5"
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-0.5 text-[10px] bg-black/10 data-[state=active]:bg-white/20 px-1.5 py-0.5 rounded-full font-bold">
                    {tab.count}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ── Daily Challenge ── */}
          <TabsContent value="daily" className="mt-4">
            {!daily ? (
              <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
                  <Zap className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="text-gray-400 font-medium">Задание на сегодня ещё не готово</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Загляните позже</p>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-amber-200 dark:border-amber-800/50 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-amber-400 to-orange-500" />
                <div className="p-6 space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-md shadow-amber-500/20">
                      <Zap className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-1">Задание дня</p>
                      <h3 className="font-semibold text-lg">{daily.title_ru}</h3>
                      {daily.description_ru && (
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{daily.description_ru}</p>
                      )}
                      <div className="flex items-center gap-3 mt-3 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">
                          <Star className="h-3 w-3 fill-amber-500" /> {daily.points_reward} баллов
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-gray-50 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                          <Clock className="h-3 w-3" /> {daily.time_limit_seconds}с
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-white/70 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                          <BookOpen className="h-3 w-3" /> {daily.questions_count} вопросов
                        </span>
                      </div>
                    </div>
                  </div>

                  {dailyResult ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-100">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <CheckCircle className="h-4 w-4" /> Задание выполнено
                      </div>
                      <p className="mt-2 text-sm">
                        Результат: {dailyResult.score}/{dailyResult.total_questions}. Начислено {dailyResult.points_earned} баллов.
                      </p>
                    </div>
                  ) : daily.is_completed ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-100">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <CheckCircle className="h-4 w-4" /> Задание уже выполнено
                      </div>
                      <p className="mt-2 text-sm">
                        Ваш результат: {daily.user_score ?? 0} из {daily.questions_count}.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                        <span>Ответов: {dailyAnsweredCount}/{dailyQuestions.length}</span>
                        <span>Выберите один вариант для каждого вопроса</span>
                      </div>

                      <div className="space-y-3">
                        {dailyQuestions.map((question, questionIndex) => {
                          const options = getChallengeOptions(question)

                          return (
                            <div key={`${daily.id}-${questionIndex}`} className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                              <p className="text-sm font-semibold">
                                {questionIndex + 1}. {getChallengeQuestionText(question)}
                              </p>
                              <div className="mt-3 grid gap-2">
                                {options.map(option => {
                                  const selected = dailyAnswers[questionIndex] === option.value

                                  return (
                                    <button
                                      key={`${questionIndex}-${option.value}`}
                                      type="button"
                                      className={`rounded-xl border px-3 py-2 text-left text-sm transition-all ${
                                        selected
                                          ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300'
                                          : 'border-gray-200 bg-white hover:border-amber-200 hover:bg-amber-50/60 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-amber-800'
                                      }`}
                                      onClick={() => handleSelectDailyAnswer(questionIndex, option.value)}
                                    >
                                      {option.label}
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      <Button
                        className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-500/30 hover:-translate-y-0.5 transition-all duration-300 gap-1.5"
                        onClick={handleStartDaily}
                        disabled={submitMut.isPending || !canSubmitDaily}
                      >
                        <Zap className="h-4 w-4" /> {submitMut.isPending ? 'Отправка...' : 'Отправить ответы'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          {/* ── Lessons ── */}
          <TabsContent value="lessons" className="mt-4">
            {lessons.length === 0 ? (
              <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
                  <Play className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="text-gray-400 font-medium">Нет микроуроков</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Микроуроки появятся здесь</p>
              </div>
            ) : (
              <div className="space-y-2">
                {lessons.map((lesson, i) => (
                  <div
                    key={lesson.id}
                    className={`group rounded-2xl border-2 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-xl transition-all duration-400 cursor-pointer animate-in fade-in slide-in-from-bottom-2 ${
                      expandedLesson === lesson.id
                        ? 'border-amber-300 dark:border-amber-700 shadow-md -translate-y-0.5'
                        : lesson.is_completed
                          ? 'border-emerald-100 dark:border-emerald-900/30 hover:border-emerald-200 dark:hover:border-emerald-800 hover:-translate-y-0.5'
                          : 'border-white dark:border-gray-800 hover:border-amber-200 dark:hover:border-amber-800 hover:-translate-y-0.5'
                    }`}
                    style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'both' }}
                    onClick={() => setExpandedLesson(expandedLesson === lesson.id ? null : lesson.id)}
                  >
                    <div className="p-4 flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                        lesson.is_completed
                          ? 'bg-emerald-100 dark:bg-emerald-900/30'
                          : 'bg-amber-50 dark:bg-amber-900/20'
                      }`}>
                        {lesson.is_completed ? (
                          <CheckCircle className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Play className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold truncate transition-colors duration-300 ${
                          lesson.is_completed
                            ? 'text-gray-400'
                            : 'group-hover:text-amber-600 dark:group-hover:text-amber-400'
                        }`}>
                          {lesson.title_ru}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <FileText className="h-3 w-3" /> {lesson.content_type}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {Math.ceil(lesson.duration_seconds / 60)} мин
                          </span>
                          {lesson.has_quiz && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                              С тестом
                            </span>
                          )}
                        </div>
                      </div>

                      {lesson.is_completed ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 flex-shrink-0">
                          Пройден
                        </span>
                      ) : (
                        <ArrowRight className={`h-4 w-4 text-gray-300 dark:text-gray-600 flex-shrink-0 transition-all duration-300 ${
                          expandedLesson === lesson.id ? 'rotate-90 text-amber-500' : 'group-hover:text-amber-500 group-hover:translate-x-0.5'
                        }`} />
                      )}
                    </div>

                    {expandedLesson === lesson.id && (
                      <div className="px-4 pb-4 pt-0 animate-in fade-in slide-in-from-top-1 duration-300">
                        <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
                          <Button
                            size="sm"
                            className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md shadow-amber-500/20 hover:shadow-lg transition-all duration-300 gap-1.5"
                            onClick={(e) => { e.stopPropagation(); router.push(`/microlearning/lessons/${lesson.id}`) }}
                          >
                            <Play className="h-3.5 w-3.5" /> {lesson.is_completed ? 'Пересмотреть' : 'Начать урок'}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ── Leaderboard ── */}
          <TabsContent value="leaderboard" className="mt-4">
            {!leaderboard || leaderboard.entries.length === 0 ? (
              <div className="rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
                  <Trophy className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="text-gray-400 font-medium">Нет данных</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Начните обучение, чтобы попасть в рейтинг</p>
              </div>
            ) : (
              <div className="space-y-2">
                {/* My rank card */}
                {leaderboard.my_rank && (
                  <div className="rounded-2xl border-2 border-amber-200 dark:border-amber-800/50 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                    <div className="h-1 bg-gradient-to-r from-amber-400 to-yellow-500" />
                    <div className="p-4 flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-500 flex items-center justify-center shadow-md shadow-amber-500/20">
                        <span className="text-sm font-bold text-white">#{leaderboard.my_rank}</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold">Ваша позиция</p>
                        <p className="text-xs text-gray-500 mt-0.5">Еженедельный рейтинг</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{leaderboard.my_score}</p>
                        <p className="text-[10px] text-gray-400">баллов</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Entries */}
                {leaderboard.entries.map((entry, i) => {
                  const isTop3 = entry.rank <= 3
                  const MedalIcon = entry.rank === 1 ? Crown : entry.rank <= 3 ? Medal : null

                  return (
                    <div
                      key={entry.user_id}
                      className={`group rounded-2xl border-2 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-400 animate-in fade-in slide-in-from-bottom-2 ${
                        isTop3 ? 'border-amber-100 dark:border-amber-900/30' : 'border-white dark:border-gray-800'
                      }`}
                      style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'both' }}
                    >
                      <div className="p-4 flex items-center gap-3">
                        {/* Rank */}
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                          entry.rank === 1 ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-white shadow-md shadow-amber-500/20'
                            : entry.rank === 2 ? 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                              : entry.rank === 3 ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                                : 'bg-gray-50 dark:bg-gray-800/50 text-gray-400'
                        }`}>
                          {MedalIcon ? <MedalIcon className={`h-5 w-5 ${MEDAL_COLORS[entry.rank - 1]}`} /> : `#${entry.rank}`}
                        </div>

                        {/* User */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{entry.user_name}</p>
                          {entry.store_name && (
                            <p className="text-[10px] text-gray-400 truncate">{entry.store_name}</p>
                          )}
                        </div>

                        {/* Score */}
                        <div className="text-right flex-shrink-0">
                          <p className={`text-sm font-bold ${isTop3 ? 'text-amber-600 dark:text-amber-400' : ''}`}>{entry.score}</p>
                          <p className="text-[10px] text-gray-400 flex items-center gap-0.5 justify-end">
                            <Flame className="h-2.5 w-2.5 text-orange-400" /> {entry.current_streak} дн.
                          </p>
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
