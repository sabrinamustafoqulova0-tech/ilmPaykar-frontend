'use client'

import { useState, useEffect } from 'react'
import { useMicroLessons, useCreateMicroLesson } from '@/lib/hooks/useMicrolearning'
import { MicroLessonCreate } from '@/lib/types/microlearning'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Zap, Plus, Search, Play, Clock, Eye, CheckCircle, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

/* ───── animated counter ───── */
function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!target) { setV(0); return }
    let start = 0
    const step = Math.ceil(target / (ms / 16))
    const id = setInterval(() => { start += step; if (start >= target) { setV(target); clearInterval(id) } else setV(start) }, 16)
    return () => clearInterval(id)
  }, [target, ms])
  return v
}

/* ───── stagger wrapper ───── */
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t) }, [delay])
  return <div className={cn('transition-all duration-500', show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4', className)}>{children}</div>
}

/* ───── filter pill ───── */
function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn(
      'px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-300',
      active ? 'bg-amber-600 text-white shadow-lg shadow-amber-200 scale-105' : 'bg-white text-gray-500 hover:bg-amber-50 border border-gray-200'
    )}>{children}</button>
  )
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; borderColor: string; label: string }> = {
  draft: { color: 'text-gray-600', bg: 'bg-gray-50', borderColor: 'border-l-gray-300', label: 'Черновик' },
  published: { color: 'text-emerald-600', bg: 'bg-emerald-50', borderColor: 'border-l-emerald-400', label: 'Опубликован' },
  archived: { color: 'text-amber-600', bg: 'bg-amber-50', borderColor: 'border-l-amber-400', label: 'В архиве' },
}

const CONTENT_TYPE_LABELS: Record<string, string> = {
  text: 'Текст',
  video: 'Видео',
  audio: 'Аудио',
  quiz: 'Викторина',
}

type LessonFilterType = 'all' | 'published' | 'draft'

export default function AdminMicrolearningPage() {
  const [search, setSearch] = useState('')
  const [lessonFilter, setLessonFilter] = useState<LessonFilterType>('all')
  const [showLesson, setShowLesson] = useState(false)
  const [lessonForm, setLessonForm] = useState<Partial<MicroLessonCreate>>({ content_type: 'text', duration_seconds: 60, publish_now: true })

  const { data: lessonsData, isLoading: loadingLessons } = useMicroLessons({ page: 1, page_size: 100 })
  const createLessonMut = useCreateMicroLesson()

  const lessons = lessonsData?.items ?? []

  // Animated counters
  const cLessons = useCountUp(lessons.length)
  const cPublished = useCountUp(lessons.filter(l => l.status === 'published').length)
  const cDrafts = useCountUp(lessons.filter(l => l.status === 'draft').length)

  // Filter lessons
  const filteredLessons = lessons.filter(l => {
    if (lessonFilter === 'all') return true
    return l.status === lessonFilter
  }).filter(l => {
    if (!search) return true
    const searchLower = search.toLowerCase()
    return l.title_ru.toLowerCase().includes(searchLower)
  })

  const publishedCount = lessons.filter(l => l.status === 'published').length
  const draftCount = lessons.filter(l => l.status === 'draft').length

  const handleCreateLesson = async () => {
    if (!lessonForm.title_ru || !lessonForm.title_tj) return toast.error('Заполните обязательные поля')
    try {
      await createLessonMut.mutateAsync(lessonForm as MicroLessonCreate)
      toast.success('Микроурок создан')
      setShowLesson(false)
      setLessonForm({ content_type: 'text', duration_seconds: 60, publish_now: true })
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  return (
    <div className="space-y-6">
      {/* ═══ Hero Banner ═══ */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-600 via-yellow-500 to-orange-600 p-8 text-white">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-yellow-400/15 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-orange-400/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Zap className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Микрообучение</h1>
                <p className="text-white/70 text-sm">Микроуроки и ежедневные задания</p>
              </div>
            </div>
          </div>
          <Button
            onClick={() => setShowLesson(true)}
            className="bg-white/20 backdrop-blur-sm hover:bg-white/30 border border-white/20 text-white shadow-lg"
          >
            <Plus className="h-4 w-4 mr-2" /> Новый микроурок
          </Button>
        </div>

        {/* KPI row */}
        <div className="relative grid grid-cols-3 gap-4 mt-6">
          {[
            { label: 'Микроуроков', value: cLessons, icon: Play },
            { label: 'Опубликовано', value: cPublished, icon: CheckCircle },
            { label: 'Черновиков', value: cDrafts, icon: Clock },
          ].map((s, i) => (
            <FadeIn key={s.label} delay={i * 100}>
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
                <s.icon className="h-5 w-5 text-white/60 mb-1" />
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-white/60">{s.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>

      {/* ═══ Search & Filters ═══ */}
      <FadeIn delay={200}>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Поиск микроуроков..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 rounded-xl border-gray-200"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <FilterPill active={lessonFilter === 'all'} onClick={() => setLessonFilter('all')}>Все ({lessons.length})</FilterPill>
            <FilterPill active={lessonFilter === 'published'} onClick={() => setLessonFilter('published')}>Опубликовано ({publishedCount})</FilterPill>
            <FilterPill active={lessonFilter === 'draft'} onClick={() => setLessonFilter('draft')}>Черновики ({draftCount})</FilterPill>
          </div>
        </div>
      </FadeIn>

      {/* ═══ Lessons List ═══ */}
      {loadingLessons ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : filteredLessons.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-4">
                <Play className="h-8 w-8 text-amber-300" />
              </div>
              <p className="text-gray-400 font-medium">
                {search || lessonFilter !== 'all' ? 'Микроуроки не найдены' : 'Нет микроуроков'}
              </p>
              <p className="text-xs text-gray-300 mt-1">
                {search || lessonFilter !== 'all' ? 'Попробуйте изменить фильтры' : 'Создайте первый микроурок'}
              </p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {filteredLessons.map((lesson, idx) => {
            const cfg = STATUS_CONFIG[lesson.status] ?? STATUS_CONFIG.draft
            const durationMin = Math.ceil(lesson.duration_seconds / 60)
            
            return (
              <FadeIn key={lesson.id} delay={150 + idx * 60}>
                <Card className={cn(
                  'group rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5',
                  'border-l-4',
                  cfg.borderColor,
                  'hover:shadow-amber-100'
                )}>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className={cn(
                      'w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110',
                      cfg.bg
                    )}>
                      <Play className={cn('h-6 w-6', cfg.color)} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm truncate">{lesson.title_ru}</p>
                        <Badge className={cn('text-[10px] font-medium', cfg.bg, cfg.color, 'border-0')}>
                          {cfg.label}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] bg-gray-50 border-gray-200">
                          {CONTENT_TYPE_LABELS[lesson.content_type] ?? lesson.content_type}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {durationMin} мин
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {lesson.views_count} просмотров
                        </span>
                        {lesson.completions_count > 0 && (
                          <span className="flex items-center gap-1 text-emerald-600">
                            <CheckCircle className="h-3 w-3" />
                            {lesson.completions_count} прошли
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
                        <ChevronRight className="h-4 w-4 text-amber-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </FadeIn>
            )
          })}
        </div>
      )}

      {/* ═══ Create Lesson Dialog ═══ */}
      <Dialog open={showLesson} onOpenChange={setShowLesson}>
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-600 via-yellow-500 to-orange-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Play className="h-5 w-5" />
                </div>
                Новый микроурок
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Название (RU) *</label>
              <Input 
                value={lessonForm.title_ru ?? ''} 
                onChange={e => setLessonForm(f => ({ ...f, title_ru: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Название (TJ) *</label>
              <Input 
                value={lessonForm.title_tj ?? ''} 
                onChange={e => setLessonForm(f => ({ ...f, title_tj: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Тип контента</label>
                <Select 
                  value={lessonForm.content_type ?? 'text'} 
                  onValueChange={(v: string) => setLessonForm(f => ({ ...f, content_type: v }))}
                >
                  <SelectTrigger className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Текст</SelectItem>
                    <SelectItem value="video">Видео</SelectItem>
                    <SelectItem value="audio">Аудио</SelectItem>
                    <SelectItem value="quiz">Викторина</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Длительность (сек)</label>
                <Input 
                  type="number" 
                  value={lessonForm.duration_seconds ?? 60} 
                  onChange={e => setLessonForm(f => ({ ...f, duration_seconds: Number(e.target.value) }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">URL видео</label>
              <Input 
                value={lessonForm.video_url ?? ''} 
                onChange={e => setLessonForm(f => ({ ...f, video_url: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button variant="outline" onClick={() => setShowLesson(false)} className="rounded-xl">Отмена</Button>
            <Button 
              onClick={handleCreateLesson} 
              disabled={createLessonMut.isPending}
              className="rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700"
            >
              {createLessonMut.isPending ? 'Создание...' : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
