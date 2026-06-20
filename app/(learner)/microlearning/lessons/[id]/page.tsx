'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Clock, Play, Star } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { resolveApiUrl } from '@/lib/api/client'
import { useCompleteMicroLesson, useMicroLesson } from '@/lib/hooks/useMicrolearning'
import type { MicroLessonCompleteResult } from '@/lib/types/microlearning'

function getQuestionText(question: Record<string, any>) {
  return question.question_ru ?? question.question ?? 'Вопрос'
}

function getQuestionOptions(question: Record<string, any>) {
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

function getEmbeddableVideoUrl(url: string) {
  try {
    const parsed = new URL(url)

    if (parsed.hostname.includes('youtube.com')) {
      const videoId = parsed.searchParams.get('v')
      return videoId ? `https://www.youtube.com/embed/${videoId}` : url
    }

    if (parsed.hostname === 'youtu.be') {
      const videoId = parsed.pathname.replace('/', '')
      return videoId ? `https://www.youtube.com/embed/${videoId}` : url
    }

    return url
  } catch {
    return resolveApiUrl(url)
  }
}

export default function MicrolearningLessonPage() {
  const params = useParams()
  const router = useRouter()
  const lessonId = Number(params.id)

  const { data: lesson, isLoading } = useMicroLesson(lessonId)
  const completeMutation = useCompleteMicroLesson()

  const [quizAnswers, setQuizAnswers] = useState<number[]>([])
  const [completionResult, setCompletionResult] = useState<MicroLessonCompleteResult | null>(null)

  const quizQuestions = lesson?.quiz_questions ?? []
  const requiresQuiz = lesson?.has_quiz && quizQuestions.length > 0
  const answeredQuestions = quizAnswers.filter(answer => answer >= 0).length
  const canComplete = !!lesson && (!requiresQuiz || answeredQuestions === quizQuestions.length)

  useEffect(() => {
    if (!lesson) {
      setQuizAnswers([])
      setCompletionResult(null)
      return
    }

    setQuizAnswers((lesson.quiz_questions ?? []).map(() => -1))
    setCompletionResult(null)
  }, [lesson?.id])

  const handleSelectAnswer = (questionIndex: number, answerIndex: number) => {
    setQuizAnswers(prev => {
      const next = [...prev]
      next[questionIndex] = answerIndex
      return next
    })
  }

  const handleCompleteLesson = () => {
    if (!lesson) return
    if (requiresQuiz && answeredQuestions !== quizQuestions.length) {
      toast.error('Ответьте на все вопросы перед завершением урока')
      return
    }

    completeMutation.mutate(
      {
        lessonId,
        data: requiresQuiz ? { answers: quizAnswers } : undefined,
      },
      {
        onSuccess: result => {
          setCompletionResult(result)
          toast.success(`Урок завершён. Начислено ${result.points_earned} баллов.`)
        },
        onError: () => toast.error('Не удалось завершить микроурок'),
      },
    )
  }

  if (!Number.isFinite(lessonId) || lessonId <= 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Button variant="outline" className="rounded-xl" onClick={() => router.push('/microlearning')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Назад к микрообучению
        </Button>
        <div className="rounded-2xl border bg-white p-8 text-center shadow-sm dark:bg-gray-900">
          Некорректный идентификатор урока.
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton className="h-12 rounded-2xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    )
  }

  if (!lesson) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Button variant="outline" className="rounded-xl" onClick={() => router.push('/microlearning')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Назад к микрообучению
        </Button>
        <div className="rounded-2xl border bg-white p-8 text-center shadow-sm dark:bg-gray-900">
          Микроурок не найден.
        </div>
      </div>
    )
  }

  const videoUrl = lesson.video_url ? getEmbeddableVideoUrl(lesson.video_url) : null
  const isDirectVideoFile = Boolean(lesson.video_url && /\.(mp4|webm|ogg)$/i.test(lesson.video_url))
  const imageUrl = lesson.image_url ? resolveApiUrl(lesson.image_url) : null
  const thumbnailUrl = lesson.thumbnail_url ? resolveApiUrl(lesson.thumbnail_url) : null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="outline" className="rounded-xl" onClick={() => router.push('/microlearning')}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Назад к микрообучению
      </Button>

      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-sky-500 to-cyan-500 p-6 text-white shadow-xl shadow-sky-500/15">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-100/80">Микроурок</p>
            <h1 className="mt-2 text-3xl font-bold">{lesson.title_ru}</h1>
            {lesson.description_ru && (
              <p className="mt-2 max-w-2xl text-sm text-sky-100/85">{lesson.description_ru}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm md:w-80">
            <div className="rounded-2xl bg-white/12 p-3 backdrop-blur-sm">
              <p className="text-sky-100/75">Длительность</p>
              <p className="mt-1 flex items-center gap-2 text-xl font-bold">
                <Clock className="h-4 w-4" /> {Math.ceil(lesson.duration_seconds / 60)} мин
              </p>
            </div>
            <div className="rounded-2xl bg-white/12 p-3 backdrop-blur-sm">
              <p className="text-sky-100/75">Формат</p>
              <p className="mt-1 text-xl font-bold">{lesson.content_type}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Статус прохождения</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {completionResult?.is_completed || lesson.is_completed ? 'Урок завершён' : 'Урок ещё не завершён'}
            </p>
          </div>
          <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-900/20 dark:text-sky-300">
            {completionResult?.is_completed || lesson.is_completed ? '100%' : `${lesson.watch_percent}%`}
          </span>
        </div>
        <Progress value={completionResult?.is_completed || lesson.is_completed ? 100 : lesson.watch_percent} className="mt-3 h-2 bg-sky-100 dark:bg-sky-950" />
      </div>

      <div className="space-y-5 rounded-[2rem] border bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        {thumbnailUrl && (
          <img src={thumbnailUrl} alt={lesson.title_ru} className="max-h-80 w-full rounded-[1.5rem] object-cover" />
        )}

        {lesson.content_type === 'video' && videoUrl && (
          isDirectVideoFile ? (
            <video controls className="aspect-video w-full rounded-[1.5rem]" src={resolveApiUrl(lesson.video_url!)} />
          ) : (
            <div className="overflow-hidden rounded-[1.5rem] border dark:border-gray-800">
              <iframe
                src={videoUrl}
                title={lesson.title_ru}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="aspect-video w-full"
              />
            </div>
          )
        )}

        {lesson.content_type === 'audio' && lesson.video_url && (
          <audio controls className="w-full" src={resolveApiUrl(lesson.video_url)}>
            Ваш браузер не поддерживает аудио.
          </audio>
        )}

        {imageUrl && lesson.content_type !== 'video' && (
          <img src={imageUrl} alt={lesson.title_ru} className="max-h-96 w-full rounded-[1.5rem] object-cover" />
        )}

        {lesson.content_ru ? (
          <div
            className="prose max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 dark:prose-headings:text-gray-100 dark:prose-p:text-gray-300"
            dangerouslySetInnerHTML={{ __html: lesson.content_ru }}
          />
        ) : (
          <div className="rounded-2xl border border-dashed p-5 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
            Для этого урока не добавлено текстовое содержимое.
          </div>
        )}
      </div>

      {requiresQuiz && !(completionResult?.is_completed || lesson.is_completed) && (
        <div className="space-y-4 rounded-[2rem] border bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-lg font-semibold">Проверка после урока</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Ответов: {answeredQuestions}/{quizQuestions.length}
              </p>
            </div>
            <div className="rounded-2xl bg-blue-50 p-3 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
              <Play className="h-5 w-5" />
            </div>
          </div>

          <div className="space-y-3">
            {quizQuestions.map((question, questionIndex) => (
              <div key={`${lesson.id}-${questionIndex}`} className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                <p className="text-sm font-semibold">
                  {questionIndex + 1}. {getQuestionText(question)}
                </p>
                <div className="mt-3 grid gap-2">
                  {getQuestionOptions(question).map(option => {
                    const selected = quizAnswers[questionIndex] === option.value

                    return (
                      <button
                        key={`${questionIndex}-${option.value}`}
                        type="button"
                        className={`rounded-xl border px-3 py-2 text-left text-sm transition-all ${
                          selected
                            ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-900/20 dark:text-sky-300'
                            : 'border-gray-200 bg-white hover:border-sky-200 hover:bg-sky-50/60 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-sky-800'
                        }`}
                        onClick={() => handleSelectAnswer(questionIndex, option.value)}
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {completionResult ? (
        <div className="rounded-[2rem] border border-emerald-200 bg-emerald-50 p-6 text-emerald-950 shadow-sm dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-50">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="h-5 w-5" /> Микроурок завершён
          </div>
          <p className="mt-3 text-sm">
            Начислено {completionResult.points_earned} баллов.
            {completionResult.quiz_score !== null ? ` Результат теста: ${completionResult.quiz_score}%.` : ''}
          </p>
        </div>
      ) : lesson.is_completed ? (
        <div className="rounded-[2rem] border border-emerald-200 bg-emerald-50 p-6 text-emerald-950 shadow-sm dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-50">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="h-5 w-5" /> Этот урок уже завершён
          </div>
          <p className="mt-3 text-sm">
            {lesson.quiz_score !== null ? `Последний результат теста: ${lesson.quiz_score}%.` : 'Можно открыть урок повторно в любое время.'}
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {requiresQuiz ? 'Для завершения урока ответьте на все вопросы.' : 'После изучения материала отметьте урок как завершённый.'}
        </div>
        <Button
          className="rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 text-white hover:from-sky-600 hover:to-cyan-600"
          disabled={completeMutation.isPending || !canComplete || lesson.is_completed}
          onClick={handleCompleteLesson}
        >
          <Star className="mr-2 h-4 w-4" />
          {completeMutation.isPending ? 'Сохранение...' : 'Завершить урок'}
        </Button>
      </div>
    </div>
  )
}
