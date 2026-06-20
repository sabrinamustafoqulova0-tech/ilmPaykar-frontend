'use client'

import { use, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNewsPost, useNewsCategories } from '@/lib/hooks/useNews'
import { newsApi } from '@/lib/api/news'
import { formatDate, formatRelative } from '@/lib/utils/format'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  ArrowLeft, Newspaper, Pencil, Trash2, CheckCircle2, Archive,
  Eye, MessageSquare, Heart, Calendar, User, Image as ImageIcon,
  X, Upload,
} from 'lucide-react'
import { toast } from 'sonner'

// ── Constants ────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  published: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  draft:     'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
  archived:  'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

const STATUS_LABELS: Record<string, string> = {
  published: 'Опубликован',
  draft:     'Черновик',
  archived:  'Архив',
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 border-t-[3px] border-t-emerald-400 shadow-sm overflow-hidden ${className}`}>
      {children}
    </div>
  )
}

function CardHeader({ title, extra }: { title: string; extra?: React.ReactNode }) {
  return (
    <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
      <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-600 rounded-full flex-shrink-0" />
      <h2 className="font-semibold text-gray-800 dark:text-white flex-1">{title}</h2>
      {extra}
    </div>
  )
}

// ── Edit Dialog ──────────────────────────────────────────────────────────────

function EditNewsDialog({
  postId,
  initial,
  open,
  onClose,
}: {
  postId: number
  initial: {
    title_ru: string
    title_tj: string | null
    content_ru: string
    content_tj: string | null
    category_id: number | null
  }
  open: boolean
  onClose: () => void
}) {
  const qc = useQueryClient()
  const { data: categories = [] } = useNewsCategories()
  const [form, setForm] = useState(initial)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)

  const updateMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('title_ru', form.title_ru)
      if (form.title_tj) fd.append('title_tj', form.title_tj)
      fd.append('content_ru', form.content_ru)
      if (form.content_tj) fd.append('content_tj', form.content_tj)
      if (form.category_id) fd.append('category_id', String(form.category_id))
      if (coverFile) fd.append('cover_image', coverFile)
      return newsApi.update(postId, fd)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['news', postId] })
      qc.invalidateQueries({ queryKey: ['news'] })
      toast.success('Пост обновлён')
      onClose()
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка обновления'),
  })

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setCoverFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setCoverPreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-xl w-full p-0 gap-0 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-md">
              <Pencil className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-gray-900 dark:text-white">
                Редактировать пост
              </DialogTitle>
              <p className="text-xs text-gray-400 mt-0.5">Изменение параметров новости</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 overflow-y-auto max-h-[70vh]">
          <Tabs defaultValue="ru">
            <TabsList className="mb-3">
              <TabsTrigger value="ru">Русский</TabsTrigger>
              <TabsTrigger value="tj">Тоджики</TabsTrigger>
            </TabsList>

            <TabsContent value="ru" className="space-y-4">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Заголовок (RU)</p>
                <Input
                  className="rounded-xl border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30"
                  placeholder="Заголовок на русском *"
                  value={form.title_ru}
                  onChange={e => setForm(f => ({ ...f, title_ru: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Содержание (RU)</p>
                <Textarea
                  className="rounded-xl border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30 min-h-[160px]"
                  placeholder="Текст поста на русском..."
                  value={form.content_ru}
                  onChange={e => setForm(f => ({ ...f, content_ru: e.target.value }))}
                />
              </div>
            </TabsContent>

            <TabsContent value="tj" className="space-y-4">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Заголовок (TJ)</p>
                <Input
                  className="rounded-xl border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30"
                  placeholder="Унвон ба тоҷикӣ"
                  value={form.title_tj ?? ''}
                  onChange={e => setForm(f => ({ ...f, title_tj: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Содержание (TJ)</p>
                <Textarea
                  className="rounded-xl border-gray-200 dark:border-gray-600 focus-visible:ring-emerald-400/30 min-h-[160px]"
                  placeholder="Матн ба тоҷикӣ..."
                  value={form.content_tj ?? ''}
                  onChange={e => setForm(f => ({ ...f, content_tj: e.target.value }))}
                />
              </div>
            </TabsContent>
          </Tabs>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Категория</p>
            <Select
              value={form.category_id ? String(form.category_id) : 'none'}
              onValueChange={v => setForm(f => ({ ...f, category_id: v === 'none' ? null : Number(v) }))}
            >
              <SelectTrigger className="rounded-xl border-gray-200 dark:border-gray-600">
                <SelectValue placeholder="Без категории" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="none">Без категории</SelectItem>
                {categories.map(c => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name_ru}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">Обложка</p>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleCoverSelect}
            />
            {coverPreview ? (
              <div className="relative">
                <img src={coverPreview} alt="Preview" className="w-full h-32 object-cover rounded-xl" />
                <button
                  type="button"
                  onClick={() => { setCoverPreview(null); setCoverFile(null) }}
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-xl gap-2 h-20 border-dashed"
                onClick={() => coverInputRef.current?.click()}
              >
                <ImageIcon className="h-5 w-5 text-gray-400" />
                <span className="text-gray-400">Нажмите чтобы выбрать изображение</span>
              </Button>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-700 flex items-center gap-3 bg-gray-50/50 dark:bg-gray-800/50">
          <Button
            className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl h-10 font-medium shadow-sm shadow-emerald-500/20"
            onClick={() => updateMutation.mutate()}
            disabled={updateMutation.isPending || !form.title_ru.trim()}
          >
            {updateMutation.isPending ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Сохранение...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Pencil className="h-4 w-4" /> Сохранить
              </span>
            )}
          </Button>
          <Button variant="outline" className="rounded-xl h-10 px-5" onClick={onClose}>
            Отмена
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function AdminNewsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const postId = Number(id)
  const router = useRouter()
  const qc = useQueryClient()

  const [editOpen, setEditOpen] = useState(false)

  const { data: post, isLoading } = useNewsPost(postId)

  const publishMutation = useMutation({
    mutationFn: () => newsApi.publish(postId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['news', postId] })
      qc.invalidateQueries({ queryKey: ['news'] })
      toast.success('Пост опубликован')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка публикации'),
  })

  const archiveMutation = useMutation({
    mutationFn: () => newsApi.update(postId, { status: 'archived' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['news', postId] })
      qc.invalidateQueries({ queryKey: ['news'] })
      toast.success('Пост архивирован')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка архивации'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => newsApi.delete(postId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['news'] })
      qc.removeQueries({ queryKey: ['news', postId] })
      toast.success('Пост удалён')
      router.push('/admin/news')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail ?? 'Ошибка удаления'),
  })

  // ── Loading ──────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-5 max-w-4xl">
        <Skeleton className="h-8 w-64 rounded-xl" />
        <div className="grid md:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="flex items-center gap-3 text-gray-400 py-8">
        <Newspaper className="h-5 w-5" /> Пост не найден
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">

      {/* ── Back + title + status ── */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-gray-400"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white flex-1 truncate">
          {post.title_ru}
        </h1>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${STATUS_COLORS[post.status] ?? ''}`}>
          {STATUS_LABELS[post.status] ?? post.status}
        </span>
      </div>

      {/* ── Action buttons ── */}
      <div className="flex gap-2 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 rounded-xl"
          onClick={() => setEditOpen(true)}
        >
          <Pencil className="h-3.5 w-3.5" /> Редактировать
        </Button>

        {(post.status === 'draft' || post.status === 'archived') && (
          <Button
            size="sm"
            className="gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white"
            onClick={() => publishMutation.mutate()}
            disabled={publishMutation.isPending}
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Опубликовать
          </Button>
        )}

        {post.status === 'published' && (
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 rounded-xl border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-600 dark:text-amber-400 dark:hover:bg-amber-900/20"
            onClick={() => archiveMutation.mutate()}
            disabled={archiveMutation.isPending}
          >
            <Archive className="h-3.5 w-3.5" /> Архивировать
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 rounded-xl border-red-300 text-red-600 hover:bg-red-50 dark:border-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
          onClick={() => {
            if (confirm('Удалить пост? Это действие необратимо.')) {
              deleteMutation.mutate()
            }
          }}
          disabled={deleteMutation.isPending}
        >
          <Trash2 className="h-3.5 w-3.5" /> Удалить
        </Button>
      </div>

      {/* ── Stats row ── */}
      <div className="grid md:grid-cols-4 gap-3">
        {[
          { icon: Eye,            label: 'Просмотры',    value: String(post.views_count ?? 0),     color: 'from-sky-400 to-blue-500',     shadow: 'shadow-sky-500/20' },
          { icon: MessageSquare,  label: 'Комментарии',  value: String(post.comments_count ?? 0),  color: 'from-violet-400 to-purple-500', shadow: 'shadow-violet-500/20' },
          { icon: Heart,          label: 'Реакции',       value: String(post.reactions_count ?? 0), color: 'from-rose-400 to-pink-500',    shadow: 'shadow-rose-500/20' },
          { icon: Calendar,       label: 'Опубликован',   value: formatDate(post.published_at),     color: 'from-amber-400 to-orange-500', shadow: 'shadow-amber-500/20' },
        ].map(({ icon: Icon, label, value, color, shadow }) => (
          <div key={label} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${color} shadow-lg ${shadow} flex items-center justify-center flex-shrink-0`}>
              <Icon className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-base font-bold text-gray-800 dark:text-white truncate">{value}</p>
              <p className="text-xs text-gray-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Cover image ── */}
      {post.cover_image_url && (
        <Card>
          <CardHeader title="Обложка" />
          <div className="px-6 py-4">
            <img src={post.cover_image_url} alt="Обложка поста" className="w-full max-h-64 object-cover rounded-xl" />
          </div>
        </Card>
      )}

      {/* ── Meta info ── */}
      <Card>
        <CardHeader title="Информация" />
        <div className="px-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Автор</p>
              <div className="flex items-center gap-2">
                {post.author_avatar ? (
                  <img src={post.author_avatar} alt="" className="w-6 h-6 rounded-full" />
                ) : (
                  <User className="h-4 w-4 text-gray-400" />
                )}
                <span className="text-sm text-gray-700 dark:text-gray-300">{post.author_name}</span>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Категория</p>
              <span className="text-sm text-gray-700 dark:text-gray-300">{post.category?.name_ru ?? '—'}</span>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Создан</p>
              <span className="text-sm text-gray-700 dark:text-gray-300">{formatDate(post.created_at, 'dd.MM.yyyy HH:mm')}</span>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Опубликован</p>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {post.published_at ? formatDate(post.published_at, 'dd.MM.yyyy HH:mm') : '—'}
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Закреплён</p>
              <Badge variant={post.is_pinned ? 'default' : 'secondary'}>
                {post.is_pinned ? 'Да' : 'Нет'}
              </Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* ── Content ── */}
      <Card>
        <CardHeader title="Содержание" />
        <div className="px-6 py-4">
          <Tabs defaultValue="ru">
            <TabsList className="mb-4">
              <TabsTrigger value="ru">Русский</TabsTrigger>
              <TabsTrigger value="tj">Тоджики</TabsTrigger>
            </TabsList>
            <TabsContent value="ru">
              <div className="prose prose-sm dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 leading-relaxed">
                {post.content_ru ? (
                  <div dangerouslySetInnerHTML={{ __html: post.content_ru }} />
                ) : (
                  <p className="text-gray-400 italic">Содержание отсутствует</p>
                )}
              </div>
            </TabsContent>
            <TabsContent value="tj">
              <div className="prose prose-sm dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 leading-relaxed">
                {post.content_tj ? (
                  <div dangerouslySetInnerHTML={{ __html: post.content_tj }} />
                ) : (
                  <p className="text-gray-400 italic">Мундариҷа мавҷуд нест</p>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </Card>

      {/* ── Reactions breakdown ── */}
      {post.reactions_count > 0 && (
        <Card>
          <CardHeader title="Реакции" />
          <div className="px-6 py-4">
            <div className="flex flex-wrap gap-3">
              {Object.entries(post.reactions ?? Object.fromEntries((post.reactions_summary ?? []).map(item => [item.reaction_type, item.count]))).map(([type, count]) =>
                count > 0 ? (
                  <div
                    key={type}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-50 dark:bg-gray-700 text-sm"
                  >
                    <span className="capitalize text-gray-600 dark:text-gray-300">{type}</span>
                    <span className="font-bold text-gray-800 dark:text-white">{count}</span>
                  </div>
                ) : null
              )}
            </div>
          </div>
        </Card>
      )}

      {/* ── Edit dialog ── */}
      {post && editOpen && (
        <EditNewsDialog
          postId={postId}
          initial={{
            title_ru: post.title_ru,
            title_tj: post.title_tj,
            content_ru: post.content_ru,
            content_tj: post.content_tj,
            category_id: post.category?.id ?? null,
          }}
          open={editOpen}
          onClose={() => setEditOpen(false)}
        />
      )}
    </div>
  )
}
