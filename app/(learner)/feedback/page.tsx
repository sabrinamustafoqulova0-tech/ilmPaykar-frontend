'use client'

import { useState, useEffect } from 'react'
import { useCreatePlatformFeedback, useActiveNPS, useRespondNPS } from '@/lib/hooks/useFeedback'
import { PlatformFeedbackCreate, FeedbackType } from '@/lib/types/feedback'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  MessageCircle, Send, CheckCircle2,
  Bug, Lightbulb, TrendingUp, AlertTriangle, Heart, HelpCircle,
  Sparkles, Star, ArrowLeft
} from 'lucide-react'
import { toast } from 'sonner'

const FEEDBACK_TYPES: { value: FeedbackType; label: string; icon: React.ReactNode; color: string; selectedBg: string }[] = [
  { value: 'bug', label: 'Ошибка', icon: <Bug className="h-5 w-5" />, color: 'text-red-500', selectedBg: 'bg-red-500' },
  { value: 'feature', label: 'Новая функция', icon: <Lightbulb className="h-5 w-5" />, color: 'text-amber-500', selectedBg: 'bg-amber-500' },
  { value: 'improvement', label: 'Улучшение', icon: <TrendingUp className="h-5 w-5" />, color: 'text-blue-500', selectedBg: 'bg-blue-500' },
  { value: 'complaint', label: 'Жалоба', icon: <AlertTriangle className="h-5 w-5" />, color: 'text-orange-500', selectedBg: 'bg-orange-500' },
  { value: 'praise', label: 'Благодарность', icon: <Heart className="h-5 w-5" />, color: 'text-pink-500', selectedBg: 'bg-pink-500' },
  { value: 'other', label: 'Другое', icon: <HelpCircle className="h-5 w-5" />, color: 'text-gray-500', selectedBg: 'bg-gray-500' },
]

export default function LearnerFeedbackPage() {
  const [form, setForm] = useState<Partial<PlatformFeedbackCreate>>({ feedback_type: 'other' })
  const [npsScore, setNpsScore] = useState<number | null>(null)
  const [npsReason, setNpsReason] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [npsSubmitted, setNpsSubmitted] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const { data: npsData } = useActiveNPS()
  const createFeedbackMut = useCreatePlatformFeedback()
  const npsRespondMut = useRespondNPS()

  const handleSubmit = async () => {
    if (!form.subject || !form.description) return toast.error('Заполните тему и описание')
    try {
      await createFeedbackMut.mutateAsync(form as PlatformFeedbackCreate)
      toast.success('Отзыв отправлен')
      setForm({ feedback_type: 'other' })
      setSubmitted(true)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleNPS = async () => {
    if (npsScore === null || !npsData?.survey) return
    try {
      await npsRespondMut.mutateAsync({ surveyId: npsData.survey.id, data: { score: npsScore, reason: npsReason || undefined } })
      toast.success('Спасибо за ответ!')
      setNpsSubmitted(true)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const npsLabel = (score: number | null) => {
    if (score === null) return null
    if (score <= 6) return { text: 'Критик', color: 'text-red-500' }
    if (score <= 8) return { text: 'Нейтрал', color: 'text-amber-500' }
    return { text: 'Промоутер', color: 'text-emerald-500' }
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto flex items-center justify-center min-h-[60vh]">
        <div className="text-center animate-in fade-in zoom-in-95 duration-500">
          <div className="relative inline-block mb-6">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-xl shadow-emerald-200/50 dark:shadow-emerald-900/30">
              <CheckCircle2 className="h-12 w-12 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center animate-bounce">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-bold mb-2">Спасибо за обратную связь!</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-sm mx-auto">
            Ваш отзыв поможет нам сделать платформу лучше. Мы обязательно рассмотрим ваше обращение.
          </p>
          <Button
            onClick={() => setSubmitted(false)}
            variant="outline"
            className="rounded-xl gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Отправить ещё один отзыв
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto pb-10">
      {/* Header */}
      <div className={`mb-8 transition-all duration-600 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center shadow-lg shadow-fuchsia-200 dark:shadow-fuchsia-900/30">
            <MessageCircle className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Обратная связь</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Помогите нам улучшить платформу</p>
          </div>
        </div>
      </div>

      {/* NPS Survey */}
      {npsData?.survey && !npsSubmitted && (
        <div className={`mb-10 transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-2 mb-3">
            <Star className="h-4 w-4 text-fuchsia-500" />
            <h2 className="font-semibold">
              {npsData.survey.question ?? 'Насколько вероятно, что вы порекомендуете платформу?'}
            </h2>
          </div>
          <p className="text-xs text-gray-400 mb-3">Выберите оценку от 0 до 10</p>

          <div className="grid grid-cols-11 gap-1.5 mb-1">
            {Array(11).fill(0).map((_, i) => {
              const isSelected = npsScore === i
              let hoverColor = 'hover:border-red-300 hover:bg-red-50 dark:hover:bg-red-950/20'
              let selectedColor = 'bg-gradient-to-br from-red-400 to-red-500 border-red-400'
              if (i >= 7 && i <= 8) {
                hoverColor = 'hover:border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/20'
                selectedColor = 'bg-gradient-to-br from-amber-400 to-amber-500 border-amber-400'
              } else if (i >= 9) {
                hoverColor = 'hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'
                selectedColor = 'bg-gradient-to-br from-emerald-400 to-emerald-500 border-emerald-400'
              }

              return (
                <button
                  key={i}
                  onClick={() => setNpsScore(i)}
                  className={`aspect-square rounded-xl text-sm font-bold border-2 transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? `${selectedColor} text-white shadow-lg scale-110 -translate-y-1`
                      : `bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 ${hoverColor}`
                  }`}
                >
                  {i}
                </button>
              )
            })}
          </div>
          <div className="flex justify-between text-[10px] text-gray-400 px-1">
            <span>Точно нет</span><span>Точно да</span>
          </div>

          {npsScore !== null && (
            <div className="text-center mt-1">
              <span className={`text-xs font-medium ${npsLabel(npsScore)?.color}`}>
                {npsLabel(npsScore)?.text} ({npsScore}/10)
              </span>
            </div>
          )}

          <div className={`overflow-hidden transition-all duration-500 ease-out ${
            npsScore !== null ? 'max-h-60 opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0'
          }`}>
            <Textarea
              placeholder="Расскажите, почему вы поставили эту оценку (необязательно)"
              value={npsReason}
              onChange={e => setNpsReason(e.target.value)}
              rows={2}
              className="rounded-xl border-gray-200 dark:border-gray-700 focus:border-fuchsia-400 transition-colors mb-3"
            />
            <Button
              onClick={handleNPS}
              disabled={npsRespondMut.isPending}
              className="bg-gradient-to-r from-fuchsia-500 to-purple-600 hover:from-fuchsia-600 hover:to-purple-700 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 h-10"
            >
              {npsRespondMut.isPending ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Отправка...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Send className="h-4 w-4" />
                  Отправить оценку
                </span>
              )}
            </Button>
          </div>

          <div className="mt-6 border-b border-gray-100 dark:border-gray-800" />
        </div>
      )}

      {/* NPS submitted */}
      {npsSubmitted && (
        <div className="mb-10 animate-in fade-in slide-in-from-bottom-2 duration-400">
          <div className="flex items-center gap-3 py-3 px-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Спасибо за оценку! Ваш ответ учтён.</p>
          </div>
          <div className="mt-6 border-b border-gray-100 dark:border-gray-800" />
        </div>
      )}

      {/* Feedback type */}
      <div className={`mb-6 transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 block">
          Тип обращения
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {FEEDBACK_TYPES.map(ft => {
            const isActive = form.feedback_type === ft.value
            return (
              <button
                key={ft.value}
                onClick={() => setForm(f => ({ ...f, feedback_type: ft.value }))}
                className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all duration-300 cursor-pointer group ${
                  isActive
                    ? 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-400 text-white shadow-lg shadow-emerald-200/50 dark:shadow-emerald-900/30 scale-[1.05]'
                    : 'border-white dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 hover:shadow-md hover:-translate-y-0.5'
                }`}
              >
                <div className={`transition-all duration-300 ${isActive ? 'scale-110 text-white' : `group-hover:scale-115 group-hover:text-emerald-500 ${ft.color}`}`}>
                  {ft.icon}
                </div>
                <span className={`text-[11px] font-medium leading-tight text-center transition-colors duration-300 ${isActive ? 'text-white' : 'text-gray-500 dark:text-gray-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'}`}>
                  {ft.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Subject */}
      <div className={`mb-5 transition-all duration-600 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center justify-between">
          <span>Тема <span className="text-red-400">*</span></span>
          <span className={`text-[10px] tabular-nums transition-colors ${
            (form.subject?.length ?? 0) > 180 ? 'text-amber-500' : 'text-gray-400'
          }`}>
            {form.subject?.length ?? 0}/200
          </span>
        </label>
        <Input
          value={form.subject ?? ''}
          onChange={e => setForm(f => ({ ...f, subject: e.target.value.slice(0, 200) }))}
          placeholder="Кратко опишите тему обращения"
          maxLength={200}
          className="rounded-xl h-11 border-white dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm focus:border-emerald-400 focus:ring-emerald-400/20 focus:ring-2 transition-all duration-300 hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800"
        />
      </div>

      {/* Description */}
      <div className={`mb-6 transition-all duration-600 delay-[250ms] ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center justify-between">
          <span>Описание <span className="text-red-400">*</span></span>
          <span className={`text-[10px] tabular-nums transition-colors ${
            (form.description?.length ?? 0) > 1800 ? 'text-amber-500' : 'text-gray-400'
          }`}>
            {form.description?.length ?? 0}/2000
          </span>
        </label>
        <Textarea
          value={form.description ?? ''}
          onChange={e => setForm(f => ({ ...f, description: e.target.value.slice(0, 2000) }))}
          rows={5}
          placeholder="Опишите подробнее..."
          maxLength={2000}
          className="rounded-xl border-white dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm focus:border-emerald-400 focus:ring-emerald-400/20 focus:ring-2 transition-all duration-300 hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 resize-none"
        />
      </div>

      {/* Submit */}
      <div className={`mb-10 transition-all duration-600 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <Button
          onClick={handleSubmit}
          disabled={createFeedbackMut.isPending || !form.subject || !form.description}
          className="w-full bg-gradient-to-r from-fuchsia-500 to-purple-600 hover:from-fuchsia-600 hover:to-purple-700 disabled:from-gray-300 disabled:to-gray-400 dark:disabled:from-gray-700 dark:disabled:to-gray-800 rounded-xl shadow-md hover:shadow-lg disabled:shadow-none transition-all duration-300 h-12 text-base font-medium cursor-pointer"
        >
          {createFeedbackMut.isPending ? (
            <span className="flex items-center gap-2">
              <span className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Отправка...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Отправить отзыв
            </span>
          )}
        </Button>
      </div>

      {/* Tips */}
      <div className={`transition-all duration-600 delay-[350ms] ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { icon: <Bug className="h-4 w-4" />, title: 'Нашли ошибку?', desc: 'Опишите шаги для воспроизведения', color: 'from-red-400 to-rose-500' },
            { icon: <Lightbulb className="h-4 w-4" />, title: 'Есть идея?', desc: 'Расскажите, что можно добавить', color: 'from-amber-400 to-orange-500' },
            { icon: <Heart className="h-4 w-4" />, title: 'Нравится?', desc: 'Поделитесь положительным опытом', color: 'from-pink-400 to-rose-500' },
          ].map((tip, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-3.5 rounded-xl border-2 border-white dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 hover:-translate-y-0.5 transition-all duration-300 group"
            >
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${tip.color} flex items-center justify-center shrink-0 text-white shadow-sm group-hover:scale-110 transition-transform duration-300`}>
                {tip.icon}
              </div>
              <div>
                <p className="text-sm font-medium group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors duration-300">{tip.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 group-hover:text-emerald-600/70 dark:group-hover:text-emerald-400/70 transition-colors duration-300">{tip.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
