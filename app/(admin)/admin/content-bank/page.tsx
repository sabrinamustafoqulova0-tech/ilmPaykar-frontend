'use client'

import { useState, useEffect, useRef } from 'react'
import { useContentBank, useUploadContent, useDeleteContent } from '@/lib/hooks/useContentBank'
import { ContentType, ContentBankListItem } from '@/lib/types/content-bank'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Database, Upload, Search, Trash2, Film, Music, FileText, Image,
  File, Package, Play, Eye, ChevronLeft, ChevronRight, CloudUpload,
  HardDrive, Clock, Layers, Sparkles, LayoutGrid, List, X,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

/* ── Animated counter ── */
function useCountUp(target: number, duration = 1200) {
  const [val, setVal] = useState(0)
  const ref = useRef(0)
  useEffect(() => {
    const start = ref.current
    const diff = target - start
    if (diff === 0) return
    const startTime = performance.now()
    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(start + diff * eased)
      setVal(current)
      ref.current = current
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration])
  return val
}

/* ── Stagger fade-in ── */
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div className={cn(
      'transition-all duration-500',
      show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
      className,
    )}>
      {children}
    </div>
  )
}

/* ── Type config ── */
const TYPE_CONFIG: Record<ContentType, { label: string; icon: React.ElementType; color: string; bg: string; gradient: string }> = {
  video:    { label: 'Видео',       icon: Film,     color: 'text-rose-500',    bg: 'bg-rose-50 dark:bg-rose-900/20',    gradient: 'from-rose-500 to-pink-500' },
  audio:    { label: 'Аудио',       icon: Music,    color: 'text-violet-500',  bg: 'bg-violet-50 dark:bg-violet-900/20', gradient: 'from-violet-500 to-purple-500' },
  pdf:      { label: 'PDF',         icon: FileText, color: 'text-red-500',     bg: 'bg-red-50 dark:bg-red-900/20',      gradient: 'from-red-500 to-orange-500' },
  image:    { label: 'Изображение', icon: Image,    color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20', gradient: 'from-emerald-500 to-teal-500' },
  scorm_12: { label: 'SCORM',       icon: Package,  color: 'text-blue-500',    bg: 'bg-blue-50 dark:bg-blue-900/20',    gradient: 'from-blue-500 to-indigo-500' },
  h5p:      { label: 'H5P',         icon: Play,     color: 'text-cyan-500',    bg: 'bg-cyan-50 dark:bg-cyan-900/20',    gradient: 'from-cyan-500 to-sky-500' },
  document: { label: 'Документ',    icon: File,     color: 'text-amber-500',   bg: 'bg-amber-50 dark:bg-amber-900/20',  gradient: 'from-amber-500 to-yellow-500' },
  other:    { label: 'Другое',      icon: File,     color: 'text-gray-500',    bg: 'bg-gray-50 dark:bg-gray-900/20',    gradient: 'from-gray-500 to-slate-500' },
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins} мин. назад`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ч. назад`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} дн. назад`
  return `${Math.floor(days / 30)} мес. назад`
}

/* ── Content Card (Grid) ── */
function ContentCard({ item, onDelete, delay }: { item: ContentBankListItem; onDelete: (id: number) => Promise<void>; delay: number }) {
  const cfg = TYPE_CONFIG[item.content_type] ?? TYPE_CONFIG.other
  const TypeIcon = cfg.icon
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  return (
    <FadeIn delay={delay}>
      <Card className="group rounded-2xl border-0 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden">
        {/* Thumbnail area */}
        <div className="aspect-[4/3] relative overflow-hidden bg-gray-50 dark:bg-gray-800/50">
          {item.thumbnail_url ? (
            <img src={item.thumbnail_url} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className={cn('w-full h-full flex flex-col items-center justify-center gap-2', cfg.bg)}>
              <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center bg-white/60 dark:bg-black/20 shadow-sm transition-transform duration-300 group-hover:scale-110')}>
                <TypeIcon className={cn('h-7 w-7', cfg.color)} />
              </div>
              <Badge className={cn('text-[10px] border-0', cfg.bg, cfg.color)}>{cfg.label}</Badge>
            </div>
          )}

          {/* Overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-end justify-between p-3">
            <div className="flex items-center gap-2">
              {item.duration_seconds && (
                <Badge className="bg-black/50 text-white border-0 backdrop-blur-sm text-[10px]">
                  <Clock className="h-2.5 w-2.5 mr-0.5" /> {formatDuration(item.duration_seconds)}
                </Badge>
              )}
            </div>
            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-white/80 hover:text-red-400 hover:bg-white/10 rounded-lg"
              onClick={(e) => { e.stopPropagation(); setConfirmDelete(true) }}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Type badge top-left */}
          {item.thumbnail_url && (
            <div className="absolute top-2 left-2">
              <Badge className={cn('text-[10px] border-0 shadow-sm', cfg.bg, cfg.color)}>{cfg.label}</Badge>
            </div>
          )}
        </div>

        {/* Info */}
        <CardContent className="p-3.5">
          <p className="text-sm font-medium truncate group-hover:text-blue-600 transition-colors">{item.title_ru}</p>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-[11px] text-gray-400 flex items-center gap-1">
              <HardDrive className="h-3 w-3" /> {formatSize(item.file_size)}
            </span>
            <span className="text-[11px] text-gray-400">{timeAgo(item.created_at)}</span>
          </div>
        </CardContent>

        {/* Delete confirm / loading inline */}
        {(confirmDelete || deleting) && (
          <div className="absolute inset-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-10 animate-in fade-in duration-200">
            {deleting ? (
              <>
                <div className="w-10 h-10 border-3 border-red-200 border-t-red-500 rounded-full animate-spin" />
                <p className="text-sm font-medium text-gray-500">Удаление...</p>
              </>
            ) : (
              <>
                <Trash2 className="h-8 w-8 text-red-400" />
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Удалить?</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs" onClick={() => setConfirmDelete(false)}>Нет</Button>
                  <Button size="sm" variant="destructive" className="h-8 rounded-lg text-xs" onClick={async () => {
                    setConfirmDelete(false)
                    setDeleting(true)
                    await onDelete(item.id)
                    setDeleting(false)
                  }}>Да, удалить</Button>
                </div>
              </>
            )}
          </div>
        )}
      </Card>
    </FadeIn>
  )
}

/* ── Type filter pill ── */
function TypePill({ type, label, icon: Icon, active, onClick, count }: {
  type: string; label: string; icon: React.ElementType; active: boolean; onClick: () => void; count: number
}) {
  return (
    <button onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 whitespace-nowrap',
        active
          ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700',
      )}>
      <Icon className="h-3.5 w-3.5" />
      {label}
      {count > 0 && <span className={cn('ml-0.5', active ? 'text-white/70' : 'text-gray-400')}>{count}</span>}
    </button>
  )
}

export default function AdminContentBankPage() {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [showUpload, setShowUpload] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [uploadForm, setUploadForm] = useState({ title_ru: '', title_tj: '', content_type: '' as string })
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const params = {
    page,
    page_size: 24,
    content_type: typeFilter !== 'all' ? typeFilter : undefined,
    search: search || undefined,
  }

  const { data, isLoading } = useContentBank(params)
  const uploadMut = useUploadContent()
  const deleteMut = useDeleteContent()

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / 24)

  // Count by type from current data
  const allItems = data?.items ?? []
  const totalSize = allItems.reduce((sum, i) => sum + i.file_size, 0)

  const cTotal = useCountUp(total)
  const cSize = useCountUp(Math.round(totalSize / (1024 * 1024)))

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) selectFile(f)
  }

  const selectFile = (f: File) => {
    setFile(f)
    if (!uploadForm.title_ru) setUploadForm(prev => ({ ...prev, title_ru: f.name.replace(/\.[^.]+$/, '') }))
    const ext = f.name.split('.').pop()?.toLowerCase()
    if (['mp4', 'webm', 'mov', 'avi'].includes(ext ?? '')) setUploadForm(prev => ({ ...prev, content_type: 'video' }))
    else if (['mp3', 'wav', 'ogg'].includes(ext ?? '')) setUploadForm(prev => ({ ...prev, content_type: 'audio' }))
    else if (ext === 'pdf') setUploadForm(prev => ({ ...prev, content_type: 'pdf' }))
    else if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext ?? '')) setUploadForm(prev => ({ ...prev, content_type: 'image' }))
    else if (ext === 'h5p') setUploadForm(prev => ({ ...prev, content_type: 'h5p' }))
    else if (ext === 'zip') setUploadForm(prev => ({ ...prev, content_type: 'scorm_12' }))
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files?.[0]
    if (f) { selectFile(f); setShowUpload(true) }
  }

  const handleUpload = async () => {
    if (!file || !uploadForm.title_ru.trim()) return toast.error('Выберите файл и укажите название')
    try {
      await uploadMut.mutateAsync({
        file,
        params: {
          title_ru: uploadForm.title_ru,
          title_tj: uploadForm.title_tj || undefined,
          content_type: uploadForm.content_type || undefined,
        },
      })
      toast.success('Контент загружен')
      setShowUpload(false)
      setFile(null)
      setUploadForm({ title_ru: '', title_tj: '', content_type: '' })
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка загрузки')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteMut.mutateAsync(id)
      toast.success('Контент удалён')
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка удаления')
    }
  }

  return (
    <div className="space-y-6"
      onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}>

      {/* Drag overlay */}
      {dragOver && (
        <div className="fixed inset-0 z-50 bg-blue-600/10 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="bg-white dark:bg-gray-900 rounded-3xl p-12 shadow-2xl text-center border-2 border-dashed border-blue-400">
            <CloudUpload className="h-16 w-16 text-blue-500 mx-auto mb-4 animate-bounce" />
            <p className="text-lg font-semibold text-gray-700 dark:text-gray-200">Отпустите файл для загрузки</p>
          </div>
        </div>
      )}

      {/* ── Hero Banner ── */}
      <FadeIn>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 p-8 text-white">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/10 rounded-full blur-xl animate-pulse [animation-delay:1s]" />
          <div className="absolute top-1/2 right-1/3 w-24 h-24 bg-white/5 rounded-full blur-lg animate-pulse [animation-delay:0.5s]" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <Database className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Контент-банк</h1>
                <p className="text-white/70 text-sm">Медиабиблиотека: видео, документы, SCORM, H5P</p>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-8">
              <div className="text-center">
                <p className="text-2xl font-bold">{cTotal}</p>
                <p className="text-white/60 text-xs">Файлов</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{cSize} <span className="text-sm font-normal text-white/60">MB</span></p>
                <p className="text-white/60 text-xs">На странице</p>
              </div>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* ── Type Pills ── */}
      <FadeIn delay={100}>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <TypePill type="all" label="Все" icon={Layers} active={typeFilter === 'all'}
            onClick={() => { setTypeFilter('all'); setPage(1) }} count={0} />
          {(Object.entries(TYPE_CONFIG) as [ContentType, typeof TYPE_CONFIG['video']][])
            .filter(([k]) => k !== 'other')
            .map(([key, cfg]) => (
            <TypePill key={key} type={key} label={cfg.label} icon={cfg.icon}
              active={typeFilter === key} onClick={() => { setTypeFilter(key); setPage(1) }} count={0} />
          ))}
        </div>
      </FadeIn>

      {/* ── Toolbar ── */}
      <FadeIn delay={200}>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Поиск по названию..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="pl-10 rounded-xl h-11 border-gray-200 focus:border-blue-400 focus:ring-blue-400/20" />
            {search && (
              <button onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button onClick={() => setShowUpload(true)}
            className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 rounded-xl h-11 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all">
            <Upload className="h-4 w-4 mr-1.5" /> Загрузить
          </Button>
        </div>
      </FadeIn>

      {/* ── Content Grid ── */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array(10).fill(0).map((_, i) => (
            <div key={i} className="rounded-2xl overflow-hidden">
              <Skeleton className="aspect-[4/3]" />
              <div className="p-3 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-3xl border-0 shadow-sm">
            <CardContent className="py-20 text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
                <Database className="h-10 w-10 text-gray-200" />
              </div>
              <p className="text-gray-400 font-medium">Контент не найден</p>
              <p className="text-gray-300 text-sm mt-1">
                {search ? 'Попробуйте изменить поисковый запрос' : 'Загрузите первый файл в библиотеку'}
              </p>
              {!search && (
                <Button onClick={() => setShowUpload(true)} className="mt-4 bg-blue-600 hover:bg-blue-700 rounded-xl">
                  <Upload className="h-4 w-4 mr-1" /> Загрузить файл
                </Button>
              )}
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {items.map((item, i) => (
              <ContentCard key={item.id} item={item} onDelete={handleDelete} delay={300 + i * 40} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <FadeIn delay={600}>
              <div className="flex items-center justify-center gap-3 pt-2">
                <Button variant="outline" size="sm" disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                  className="rounded-xl h-9 w-9 p-0">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                    let pageNum: number
                    if (totalPages <= 7) {
                      pageNum = i + 1
                    } else if (page <= 4) {
                      pageNum = i + 1
                    } else if (page >= totalPages - 3) {
                      pageNum = totalPages - 6 + i
                    } else {
                      pageNum = page - 3 + i
                    }
                    return (
                      <button key={pageNum} onClick={() => setPage(pageNum)}
                        className={cn(
                          'h-9 w-9 rounded-xl text-sm font-medium transition-all duration-200',
                          page === pageNum
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                            : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800',
                        )}>
                        {pageNum}
                      </button>
                    )
                  })}
                </div>
                <Button variant="outline" size="sm" disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="rounded-xl h-9 w-9 p-0">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </FadeIn>
          )}
        </>
      )}

      {/* ── Upload Dialog ── */}
      <Dialog open={showUpload} onOpenChange={(v) => { setShowUpload(v); if (!v) { setFile(null); setUploadForm({ title_ru: '', title_tj: '', content_type: '' }) } }}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
                <CloudUpload className="h-5 w-5 text-white" />
              </div>
              Загрузить контент
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Dropzone */}
            <div>
              <input ref={fileRef} type="file" onChange={handleFileSelect} className="hidden" />
              <div onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) selectFile(f) }}
                className={cn(
                  'border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300',
                  file ? 'border-blue-400 bg-blue-50/50 dark:bg-blue-900/10' : 'border-gray-200 hover:border-blue-400 hover:bg-blue-50/30',
                )}>
                {file ? (
                  <div className="space-y-2">
                    {(() => {
                      const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
                      const detectedType = uploadForm.content_type as ContentType
                      const cfg = TYPE_CONFIG[detectedType] ?? TYPE_CONFIG.other
                      const Icon = cfg.icon
                      return (
                        <div className={cn('w-14 h-14 mx-auto rounded-2xl flex items-center justify-center', cfg.bg)}>
                          <Icon className={cn('h-7 w-7', cfg.color)} />
                        </div>
                      )
                    })()}
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{file.name}</p>
                    <p className="text-xs text-gray-400">{formatSize(file.size)}</p>
                    <button onClick={(e) => { e.stopPropagation(); setFile(null) }}
                      className="text-xs text-red-500 hover:underline">Удалить файл</button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                      <CloudUpload className="h-7 w-7 text-gray-300" />
                    </div>
                    <p className="text-sm text-gray-500">Перетащите файл или нажмите для выбора</p>
                    <p className="text-xs text-gray-400">Видео, аудио, PDF, SCORM, H5P, изображения</p>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-600">Название (RU) *</label>
                <Input value={uploadForm.title_ru} onChange={e => setUploadForm(f => ({ ...f, title_ru: e.target.value }))}
                  className="rounded-xl mt-1" placeholder="Название файла..." />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Название (TJ)</label>
                <Input value={uploadForm.title_tj} onChange={e => setUploadForm(f => ({ ...f, title_tj: e.target.value }))}
                  className="rounded-xl mt-1" placeholder="Номи файл..." />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600">Тип контента</label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {(['video', 'audio', 'pdf', 'image', 'scorm_12', 'h5p', 'document', 'other'] as ContentType[]).map(t => {
                  const cfg = TYPE_CONFIG[t]
                  const Icon = cfg.icon
                  const active = uploadForm.content_type === t
                  return (
                    <button key={t} onClick={() => setUploadForm(f => ({ ...f, content_type: t }))}
                      className={cn(
                        'p-2 rounded-xl border-2 text-center transition-all duration-200',
                        active ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-sm' : 'border-gray-100 dark:border-gray-800 hover:border-gray-200',
                      )}>
                      <Icon className={cn('h-4 w-4 mx-auto mb-0.5', active ? cfg.color : 'text-gray-400')} />
                      <p className={cn('text-[10px] font-medium', active ? 'text-blue-700' : 'text-gray-500')}>{cfg.label}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUpload(false)} className="rounded-xl">Отмена</Button>
            <Button onClick={handleUpload} disabled={uploadMut.isPending}
              className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 rounded-xl">
              {uploadMut.isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Загрузка...
                </span>
              ) : 'Загрузить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
