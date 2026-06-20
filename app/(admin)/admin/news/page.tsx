'use client'

import { useEffect, useMemo, useState } from 'react'
import { useNews } from '@/lib/hooks/useNews'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import { newsApi } from '@/lib/api/news'
import { DataTable, Column } from '@/components/admin/DataTable'
import { NewsPost } from '@/lib/types/news'
import { useRouter } from 'next/navigation'
import { formatDate } from '@/lib/utils/format'
import { CheckCircle2, Eye, Newspaper, Pin, Plus, Sparkles, Trash2, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const STATUS_COLORS: Record<string, string> = {
  published: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  draft: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
  archived: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

const STATUS_LABELS: Record<string, string> = {
  published: 'Опубликован',
  draft: 'Черновик',
  archived: 'Архив',
}

function SurfaceCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[30px] border border-white/70 bg-white/90 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.22)] backdrop-blur dark:border-gray-800/80 dark:bg-gray-900/90 ${className}`}>
      {children}
    </div>
  )
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string
  value: string
  icon: React.ElementType
  tone: string
}) {
  return (
    <div className={`relative overflow-hidden rounded-[26px] border border-white/70 bg-gradient-to-br ${tone} p-4 shadow-[0_18px_45px_-28px_rgba(15,23,42,0.45)] dark:border-white/10`}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500/80 dark:text-white/70">{label}</p>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-white/80 shadow-sm dark:bg-white/10">
          <Icon className="h-5 w-5 text-gray-700 dark:text-white" />
        </div>
      </div>
    </div>
  )
}

export default function AdminNewsPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const [mounted, setMounted] = useState(false)
  const [status, setStatus] = useState<string | undefined>()
  const [page, setPage] = useState(1)

  const { data, isLoading } = useNews({ status, page, page_size: 20 })

  useEffect(() => {
    setMounted(true)
  }, [])

  const publishMutation = useMutation({
    mutationFn: (id: number) => newsApi.publish(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['news'] }); toast.success('Пост опубликован') },
    onError: () => toast.error('Ошибка публикации'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => newsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['news'] }); toast.success('Пост удалён') },
    onError: () => toast.error('Ошибка удаления'),
  })

  const stats = useMemo(() => {
    const items = data?.items ?? []
    return {
      total: data?.total ?? 0,
      drafts: items.filter(item => item.status === 'draft').length,
      pinned: items.filter(item => item.is_pinned).length,
      views: items.reduce((sum, item) => sum + (item.views_count ?? 0), 0),
    }
  }, [data])

  const columns: Column<NewsPost>[] = [
    { key: 'id', header: '#', className: 'w-12 text-gray-400' },
    {
      key: 'title_ru',
      header: 'Заголовок',
      render: row => (
        <div className="flex items-center gap-2">
          {row.is_pinned && <Pin className="h-3 w-3 flex-shrink-0 text-amber-500" />}
          <span className="max-w-xs truncate font-medium text-gray-900 dark:text-white">{row.title_ru}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Категория',
      render: row => (
        <span className="text-sm text-gray-500 dark:text-gray-400">{row.category?.name_ru ?? '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Статус',
      render: row => (
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[row.status] ?? ''}`}>
          {STATUS_LABELS[row.status] ?? row.status}
        </span>
      ),
    },
    {
      key: 'views_count',
      header: 'Просмотры',
      render: row => (
        <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{row.views_count ?? 0}</span>
      ),
    },
    {
      key: 'published_at',
      header: 'Дата',
      render: row => (
        <span className="text-sm text-gray-400">{formatDate(row.published_at)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: row => (
        <div className="flex gap-2" onClick={e => e.stopPropagation()}>
          {row.status === 'draft' && (
            <button
              onClick={() => publishMutation.mutate(row.id)}
              className="inline-flex items-center gap-1.5 rounded-[14px] bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
            >
              <CheckCircle2 className="h-3 w-3" /> Опубликовать
            </button>
          )}
          <button
            onClick={() => {
              if (confirm('Удалить пост?')) deleteMutation.mutate(row.id)
            }}
            className="inline-flex items-center gap-1.5 rounded-[14px] bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="max-w-7xl space-y-6 pb-8">
      <section className={`relative overflow-hidden rounded-[34px] border border-emerald-100 bg-gradient-to-br from-[#f6fffb] via-white to-[#eefaf4] p-6 shadow-[0_30px_90px_-40px_rgba(16,185,129,0.3)] transition-all duration-700 dark:border-emerald-900/30 dark:from-[#091914] dark:via-[#101826] dark:to-[#10211b] ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'}`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(14,165,233,0.10),transparent_20%)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xl shadow-emerald-500/25">
                <Newspaper className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-950 dark:text-white">Новости</h1>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Управление новостной лентой, публикацией и видимостью материалов</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <FileText className="h-3.5 w-3.5 text-emerald-500" />
                {stats.total} постов
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                {stats.drafts} черновиков на странице
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:bg-gray-800/80 dark:text-gray-200">
                <Pin className="h-3.5 w-3.5 text-amber-500" />
                {stats.pinned} закреплено
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <div className="rounded-[24px] border border-white/70 bg-white/85 px-4 py-3 text-sm text-gray-600 shadow-sm dark:border-white/10 dark:bg-gray-800/75 dark:text-gray-300">
              Контент-поток с быстрым фильтром, публикацией и переходом в редактирование.
            </div>
            <button
              onClick={() => router.push('/admin/news/create')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-[18px] bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" /> Создать пост
            </button>
          </div>
        </div>
      </section>

      <div className={`grid gap-3 sm:grid-cols-2 xl:grid-cols-4 transition-all duration-700 delay-100 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
        <StatCard label="Всего" value={`${stats.total}`} icon={Newspaper} tone="from-emerald-50 via-white to-teal-100/70 dark:from-emerald-950/20 dark:via-gray-900 dark:to-teal-900/10" />
        <StatCard label="Черновики" value={`${stats.drafts}`} icon={FileText} tone="from-gray-50 via-white to-slate-100/70 dark:from-slate-950/20 dark:via-gray-900 dark:to-slate-900/10" />
        <StatCard label="Закреплено" value={`${stats.pinned}`} icon={Pin} tone="from-amber-50 via-white to-orange-100/70 dark:from-amber-950/20 dark:via-gray-900 dark:to-orange-900/10" />
        <StatCard label="Просмотры" value={`${stats.views}`} icon={Eye} tone="from-sky-50 via-white to-cyan-100/70 dark:from-sky-950/20 dark:via-gray-900 dark:to-cyan-900/10" />
      </div>

      <SurfaceCard className={`transition-all duration-700 delay-150 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Фильтры</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Отбирайте публикации по статусу и управляйте лентой без лишнего шума.</p>
          </div>
          <Select value={status ?? 'all'} onValueChange={v => { setStatus(v === 'all' ? undefined : v); setPage(1) }}>
            <SelectTrigger className="h-11 w-full rounded-[18px] border-gray-200 sm:w-52 dark:border-gray-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </SurfaceCard>

      <SurfaceCard className={`transition-all duration-700 delay-200 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
        <div className="border-b border-gray-100 px-5 py-4 dark:border-gray-800">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">Список публикаций</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Нажмите на строку, чтобы открыть пост. Из таблицы доступны публикация черновика и удаление.</p>
        </div>
        <div className="p-2">
          <DataTable
            columns={columns}
            data={data?.items}
            isLoading={isLoading}
            total={data?.total}
            page={page}
            pageSize={20}
            onPageChange={setPage}
            onRowClick={row => router.push(`/admin/news/${row.id}`)}
          />
        </div>
      </SurfaceCard>
    </div>
  )
}
