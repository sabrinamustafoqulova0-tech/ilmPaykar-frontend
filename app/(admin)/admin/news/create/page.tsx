'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { newsApi } from '@/lib/api/news'
import { useNewsCategories } from '@/lib/hooks/useNews'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ArrowLeft, FileText, Newspaper, Pin, Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

const schema = z.object({
  title_ru: z.string().min(3, 'Минимум 3 символа'),
  title_tj: z.string().optional(),
  content_ru: z.string().min(10, 'Минимум 10 символов'),
  content_tj: z.string().optional(),
  category_id: z.string().optional(),
  is_pinned: z.boolean(),
  publish_now: z.boolean(),
})

type FormData = z.infer<typeof schema>

function SurfaceCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[30px] border border-white/70 bg-white/90 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.22)] backdrop-blur dark:border-gray-800/80 dark:bg-gray-900/90 ${className}`}>
      {children}
    </div>
  )
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <SurfaceCard>
      <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="h-9 w-1.5 rounded-full bg-gradient-to-b from-emerald-500 to-teal-500" />
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h3>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>
          </div>
        </div>
      </div>
      <div className="space-y-5 px-6 py-6">{children}</div>
    </SurfaceCard>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1.5 text-xs text-red-500">{message}</p>
}

export default function CreateNewsPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const { data: categories } = useNewsCategories()
  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { is_pinned: false, publish_now: true },
  })

  useEffect(() => {
    setMounted(true)
  }, [])

  const isPinned = watch('is_pinned')
  const publishNow = watch('publish_now')

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      await newsApi.create({
        ...data,
        category_id: data.category_id ? Number(data.category_id) : undefined,
        publish_now: data.publish_now,
      })
      qc.invalidateQueries({ queryKey: ['news'] })
      toast.success(data.publish_now ? 'Пост создан и опубликован' : 'Пост создан как черновик')
      router.push('/admin/news')
    } catch {
      toast.error('Ошибка создания поста')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-6xl space-y-6 pb-8">
      <section className={`relative overflow-hidden rounded-[34px] border border-emerald-100 bg-gradient-to-br from-[#f6fffb] via-white to-[#eefaf4] p-6 shadow-[0_30px_90px_-40px_rgba(16,185,129,0.3)] transition-all duration-700 dark:border-emerald-900/30 dark:from-[#091914] dark:via-[#101826] dark:to-[#10211b] ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'}`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(14,165,233,0.10),transparent_20%)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm transition-colors hover:text-emerald-600 dark:bg-gray-800/80 dark:text-gray-300 dark:hover:text-emerald-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              К списку новостей
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xl shadow-emerald-500/25">
                <Newspaper className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-950 dark:text-white">Создать новость</h1>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Соберите заголовок, контент и параметры публикации в одном современном экране</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <FileText className="h-3.5 w-3.5 text-emerald-500" />
                RU + TJ контент
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <Pin className="h-3.5 w-3.5 text-amber-500" />
                Возможность закрепить
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                Категория и метаданные
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
            <div className="rounded-[26px] border border-white/70 bg-white/85 p-4 shadow-sm dark:border-white/10 dark:bg-gray-800/75">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-400">Форма</p>
              <p className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">Чистая структура</p>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Поля сгруппированы по смыслу, чтобы быстрее собрать материал.</p>
            </div>
            <div className="rounded-[26px] border border-white/70 bg-gray-950 p-4 text-white shadow-[0_20px_50px_-34px_rgba(15,23,42,0.7)] dark:border-white/10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">Подача</p>
              <p className="mt-2 text-lg font-semibold">С акцентом на контент</p>
              <p className="mt-1 text-sm text-white/60">Основные поля занимают больше пространства, вторичные настройки вынесены отдельно.</p>
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className={`space-y-6 transition-all duration-700 delay-100 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
          <Section title="Заголовки" subtitle="Основные названия для русской и таджикской версии публикации">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <Label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Заголовок (рус.)</Label>
                <Input
                  {...register('title_ru')}
                  placeholder="Заголовок на русском"
                  className="mt-2 h-12 rounded-[18px] border-gray-200 dark:border-gray-700"
                />
                <FieldError message={errors.title_ru?.message} />
              </div>
              <div>
                <Label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Заголовок (тадж.)</Label>
                <Input
                  {...register('title_tj')}
                  placeholder="Заголовок на таджикском"
                  className="mt-2 h-12 rounded-[18px] border-gray-200 dark:border-gray-700"
                />
              </div>
            </div>
          </Section>

          <Section title="Контент" subtitle="Основной текст новости для обеих языковых версий">
            <div>
              <Label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Содержание (рус.)</Label>
              <Textarea
                {...register('content_ru')}
                rows={10}
                placeholder="Текст новости на русском..."
                className="mt-2 min-h-[240px] rounded-[22px] border-gray-200 leading-6 dark:border-gray-700"
              />
              <FieldError message={errors.content_ru?.message} />
            </div>
            <div>
              <Label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Содержание (тадж.)</Label>
              <Textarea
                {...register('content_tj')}
                rows={7}
                placeholder="Текст на таджикском..."
                className="mt-2 rounded-[22px] border-gray-200 leading-6 dark:border-gray-700"
              />
            </div>
          </Section>
        </div>

        <div className={`space-y-6 transition-all duration-700 delay-150 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
          <Section title="Параметры" subtitle="Категория, закрепление и готовность к публикации">
            {categories && (
              <div>
                <Label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Категория</Label>
                <Select onValueChange={v => setValue('category_id', v)}>
                  <SelectTrigger className="mt-2 h-12 rounded-[18px] border-gray-200 dark:border-gray-700">
                    <SelectValue placeholder="Выберите категорию" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={String(cat.id)}>{cat.name_ru}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="rounded-[22px] border border-gray-100 bg-gradient-to-r from-gray-50 to-emerald-50/60 p-4 dark:border-gray-800 dark:from-gray-900 dark:to-emerald-950/10">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">Закрепить пост</p>
                  <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">Закреплённый материал будет показан в начале ленты и получит больший визуальный приоритет.</p>
                </div>
                <Switch checked={isPinned} onCheckedChange={v => setValue('is_pinned', v)} />
              </div>
            </div>

            <div className="rounded-[22px] border border-gray-100 bg-gradient-to-r from-sky-50 to-white p-4 dark:border-gray-800 dark:from-sky-950/20 dark:to-gray-900">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">Опубликовать сразу</p>
                  <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">Если выключить, пост останется в черновиках и не появится в ленте `/news` до ручной публикации.</p>
                </div>
                <Switch checked={publishNow} onCheckedChange={v => setValue('publish_now', v)} />
              </div>
            </div>
          </Section>

          <SurfaceCard>
            <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Действия</h3>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {publishNow
                  ? 'После создания пост сразу появится в списке новостей и в публичной ленте.'
                  : 'После создания пост сохранится в черновиках и будет виден только в админке.'}
              </p>
            </div>
            <div className="space-y-3 px-6 py-6">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[18px] bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-emerald-700 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {loading ? 'Создание...' : publishNow ? 'Создать и опубликовать' : 'Создать черновик'}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex h-12 w-full items-center justify-center rounded-[18px] border border-gray-200 px-5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Отмена
              </button>
            </div>
          </SurfaceCard>
        </div>
      </form>
    </div>
  )
}
