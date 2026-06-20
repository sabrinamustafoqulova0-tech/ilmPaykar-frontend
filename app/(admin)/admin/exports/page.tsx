'use client'

import { useState, useEffect } from 'react'
import { useExportTemplates, useExportJobs, useExportSchedules, useExportStats, useCreateExportTemplate, useQuickExport, useCancelExportJob } from '@/lib/hooks/useExports'
import { ExportTemplateCreate, ExportType, ExportFormat } from '@/lib/types/export'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Download, Plus, FileSpreadsheet, Clock, CheckCircle, XCircle, Calendar, 
  Loader2, Search, Filter, FileJson, FileText, X, Zap, LayoutGrid, 
  ChevronRight, Trash2
} from 'lucide-react'
import { toast } from 'sonner'
import { exportsApi } from '@/lib/api/exports'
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
      active ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 scale-105' : 'bg-white text-gray-500 hover:bg-emerald-50 border border-gray-200'
    )}>{children}</button>
  )
}

const JOB_STATUS_CONFIG: Record<string, { 
  color: string; 
  bg: string; 
  icon: typeof Clock;
  label: string;
  borderColor: string;
}> = {
  pending: { 
    color: 'text-amber-600', 
    bg: 'bg-amber-50 dark:bg-amber-900/20', 
    icon: Clock,
    label: 'Ожидание',
    borderColor: 'border-l-amber-400'
  },
  processing: { 
    color: 'text-blue-600', 
    bg: 'bg-blue-50 dark:bg-blue-900/20', 
    icon: Loader2,
    label: 'Обработка',
    borderColor: 'border-l-blue-400'
  },
  completed: { 
    color: 'text-emerald-600', 
    bg: 'bg-emerald-50 dark:bg-emerald-900/20', 
    icon: CheckCircle,
    label: 'Готово',
    borderColor: 'border-l-emerald-400'
  },
  failed: { 
    color: 'text-red-600', 
    bg: 'bg-red-50 dark:bg-red-900/20', 
    icon: XCircle,
    label: 'Ошибка',
    borderColor: 'border-l-red-400'
  },
  cancelled: { 
    color: 'text-gray-600', 
    bg: 'bg-gray-50 dark:bg-gray-900/20', 
    icon: X,
    label: 'Отменено',
    borderColor: 'border-l-gray-400'
  },
}

const FORMAT_CONFIG: Record<string, { icon: typeof FileSpreadsheet; color: string; bg: string }> = {
  xlsx: { icon: FileSpreadsheet, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
  csv: { icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
  json: { icon: FileJson, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
}

const EXPORT_TYPE_LABELS: Record<string, string> = {
  users: 'Пользователи',
  courses: 'Курсы',
  progress: 'Прогресс',
  certificates: 'Сертификаты',
  audit: 'Аудит',
}

const FREQ_LABELS: Record<string, string> = { 
  daily: 'Ежедневно', 
  weekly: 'Еженедельно', 
  monthly: 'Ежемесячно' 
}

type JobFilterType = 'all' | 'pending' | 'processing' | 'completed' | 'failed'

const formatSize = (bytes: number | null) => {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} Б`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`
}

export default function AdminExportsPage() {
  const [jobFilter, setJobFilter] = useState<JobFilterType>('all')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [showQuick, setShowQuick] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const [showSchedules, setShowSchedules] = useState(false)
  const [form, setForm] = useState<Partial<ExportTemplateCreate>>({ export_type: 'users', default_format: 'xlsx' })
  const [quickType, setQuickType] = useState<ExportType>('users')
  const [quickFormat, setQuickFormat] = useState<ExportFormat>('xlsx')

  const { data: templates, isLoading: loadingTemplates } = useExportTemplates()
  const { data: jobs, isLoading: loadingJobs } = useExportJobs({ limit: 50 })
  const { data: schedules } = useExportSchedules()
  const { data: stats } = useExportStats()
  const createTemplateMut = useCreateExportTemplate()
  const quickExportMut = useQuickExport()
  const cancelJobMut = useCancelExportJob()

  // Animated counters
  const cTotal = useCountUp(jobs?.length ?? 0)
  const cCompleted = useCountUp(jobs?.filter(j => j.status === 'completed').length ?? 0)
  const cProcessing = useCountUp(jobs?.filter(j => j.status === 'processing').length ?? 0)

  // Filter jobs
  const filteredJobs = jobs?.filter(job => {
    if (jobFilter === 'all') return true
    if (jobFilter === 'pending') return job.status === 'pending'
    if (jobFilter === 'processing') return job.status === 'processing'
    if (jobFilter === 'completed') return job.status === 'completed'
    if (jobFilter === 'failed') return job.status === 'failed'
    return true
  }).filter(job => {
    if (!search) return true
    const searchLower = search.toLowerCase()
    return (
      job.export_type.toLowerCase().includes(searchLower) ||
      (job.file_name?.toLowerCase().includes(searchLower) ?? false)
    )
  })

  // Stats for filters
  const pendingCount = jobs?.filter(j => j.status === 'pending').length ?? 0
  const processingCount = jobs?.filter(j => j.status === 'processing').length ?? 0
  const completedCount = jobs?.filter(j => j.status === 'completed').length ?? 0
  const failedCount = jobs?.filter(j => j.status === 'failed').length ?? 0

  const handleCreateTemplate = async () => {
    if (!form.name || !form.export_type) return toast.error('Заполните обязательные поля')
    try {
      await createTemplateMut.mutateAsync(form as ExportTemplateCreate)
      toast.success('Шаблон создан')
      setShowCreate(false)
      setForm({ export_type: 'users', default_format: 'xlsx' })
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleQuickExport = async () => {
    try {
      await quickExportMut.mutateAsync({ export_type: quickType, export_format: quickFormat })
      toast.success('Экспорт запущен')
      setShowQuick(false)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleDownload = async (jobId: number) => {
    try {
      const info = await exportsApi.downloadJob(jobId)
      window.open(info.file_url, '_blank')
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка скачивания') }
  }

  return (
    <div className="space-y-6">
      {/* ═══ Hero Banner ═══ */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-green-600 to-teal-700 p-8 text-white">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-emerald-400/15 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-teal-400/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Download className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Центр экспорта</h1>
                <p className="text-white/70 text-sm">Управление заданиями, шаблонами и расписаниями экспорта</p>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setShowQuick(true)}
              className="bg-white/20 backdrop-blur-sm hover:bg-white/30 border border-white/20 text-white shadow-lg"
            >
              <Zap className="h-4 w-4 mr-2" /> Быстрый экспорт
            </Button>
          </div>
        </div>

        {/* KPI row */}
        <div className="relative grid grid-cols-3 gap-4 mt-6">
          {[
            { label: 'Всего заданий', value: cTotal, icon: Download },
            { label: 'Выполнено', value: cCompleted, icon: CheckCircle },
            { label: 'В обработке', value: cProcessing, icon: Loader2 },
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
              placeholder="Поиск по типу или названию файла..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 rounded-xl border-gray-200"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <FilterPill active={jobFilter === 'all'} onClick={() => setJobFilter('all')}>Все ({jobs?.length ?? 0})</FilterPill>
            <FilterPill active={jobFilter === 'pending'} onClick={() => setJobFilter('pending')}>Ожидание ({pendingCount})</FilterPill>
            <FilterPill active={jobFilter === 'processing'} onClick={() => setJobFilter('processing')}>Обработка ({processingCount})</FilterPill>
            <FilterPill active={jobFilter === 'completed'} onClick={() => setJobFilter('completed')}>Готово ({completedCount})</FilterPill>
            <FilterPill active={jobFilter === 'failed'} onClick={() => setJobFilter('failed')}>Ошибка ({failedCount})</FilterPill>
          </div>
        </div>
      </FadeIn>

      {/* ═══ Quick Actions Row ═══ */}
      <FadeIn delay={250}>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setShowTemplates(true)}
            className="rounded-xl border-gray-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
          >
            <LayoutGrid className="h-4 w-4 mr-2" /> Шаблоны ({templates?.length ?? 0})
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowSchedules(true)}
            className="rounded-xl border-gray-200 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200"
          >
            <Calendar className="h-4 w-4 mr-2" /> Расписания ({schedules?.length ?? 0})
          </Button>
        </div>
      </FadeIn>

      {/* ═══ Jobs List ═══ */}
      {loadingJobs ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : !filteredJobs || filteredJobs.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                <Download className="h-8 w-8 text-emerald-300" />
              </div>
              <p className="text-gray-400 font-medium">
                {search || jobFilter !== 'all' ? 'Задания не найдены' : 'Нет заданий экспорта'}
              </p>
              <p className="text-xs text-gray-300 mt-1">
                {search || jobFilter !== 'all' ? 'Попробуйте изменить фильтры' : 'Создайте быстрый экспорт для начала'}
              </p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {filteredJobs.map((job, idx) => {
            const cfg = JOB_STATUS_CONFIG[job.status] ?? JOB_STATUS_CONFIG.pending
            const StatusIcon = cfg.icon
            
            return (
              <FadeIn key={job.id} delay={150 + idx * 60}>
                <Card className={cn(
                  'group rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5',
                  'border-l-4',
                  cfg.borderColor,
                  'hover:shadow-emerald-100'
                )}>
                  <CardContent className="p-5 flex items-center gap-4">
                    {/* Status Icon */}
                    <div className={cn(
                      'w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110',
                      cfg.bg
                    )}>
                      <StatusIcon className={cn('h-6 w-6', job.status === 'processing' && 'animate-spin', cfg.color)} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={cn(
                          'text-[10px] font-medium',
                          job.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          job.status === 'failed' ? 'bg-red-50 text-red-700 border-red-200' :
                          job.status === 'processing' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                          'bg-amber-50 text-amber-700 border-amber-200'
                        )} variant="outline">
                          {cfg.label}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] bg-gray-50 border-gray-200">
                          {EXPORT_TYPE_LABELS[job.export_type] ?? job.export_type}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-mono bg-gray-50 border-gray-200">
                          {job.export_format.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
                        {job.file_name && <span className="truncate max-w-[200px]">{job.file_name}</span>}
                        {job.rows_count !== null && (
                          <span className="flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            {job.rows_count.toLocaleString('ru')} строк
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Download className="h-3 w-3" />
                          {formatSize(job.file_size)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(job.created_at).toLocaleString('ru')}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      {job.status === 'completed' && job.file_url && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownload(job.id)}
                          className="text-xs rounded-xl h-9 px-3 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                        >
                          <Download className="h-4 w-4 mr-1" /> Скачать
                        </Button>
                      )}
                      {(job.status === 'pending' || job.status === 'processing') && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => cancelJobMut.mutate(job.id)}
                          disabled={cancelJobMut.isPending}
                          className="text-xs rounded-xl h-9 px-3 hover:bg-red-50 hover:text-red-600"
                        >
                          <X className="h-4 w-4 mr-1" /> Отмена
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </FadeIn>
            )
          })}
        </div>
      )}

      {/* ═══ Quick Export Dialog ═══ */}
      <Dialog open={showQuick} onOpenChange={setShowQuick}>
        <DialogContent className="max-w-sm rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Zap className="h-5 w-5" />
                </div>
                Быстрый экспорт
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Тип данных</label>
              <Select value={quickType} onValueChange={(v: ExportType) => setQuickType(v)}>
                <SelectTrigger className="mt-1 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="users">
                    <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-blue-500" /> Пользователи</div>
                  </SelectItem>
                  <SelectItem value="courses">
                    <div className="flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-emerald-500" /> Курсы</div>
                  </SelectItem>
                  <SelectItem value="progress">
                    <div className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-violet-500" /> Прогресс</div>
                  </SelectItem>
                  <SelectItem value="certificates">
                    <div className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500" /> Сертификаты</div>
                  </SelectItem>
                  <SelectItem value="audit">
                    <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-gray-500" /> Аудит</div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Формат</label>
              <Select value={quickFormat} onValueChange={(v: ExportFormat) => setQuickFormat(v)}>
                <SelectTrigger className="mt-1 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="xlsx">
                    <div className="flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-emerald-500" /> XLSX (Excel)</div>
                  </SelectItem>
                  <SelectItem value="csv">
                    <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-blue-500" /> CSV</div>
                  </SelectItem>
                  <SelectItem value="json">
                    <div className="flex items-center gap-2"><FileJson className="h-4 w-4 text-amber-500" /> JSON</div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button variant="outline" onClick={() => setShowQuick(false)} className="rounded-xl">Отмена</Button>
            <Button 
              onClick={handleQuickExport} 
              disabled={quickExportMut.isPending}
              className="rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
            >
              {quickExportMut.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
              {quickExportMut.isPending ? 'Запуск...' : 'Экспортировать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══ Templates Dialog ═══ */}
      <Dialog open={showTemplates} onOpenChange={setShowTemplates}>
        <DialogContent className="max-w-2xl rounded-2xl p-0 overflow-hidden max-h-[80vh] overflow-y-auto">
          <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 p-6 text-white sticky top-0 z-10">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center justify-between text-lg">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                    <LayoutGrid className="h-5 w-5" />
                  </div>
                  Шаблоны экспорта
                </div>
                <Button
                  size="sm"
                  onClick={() => { setShowTemplates(false); setShowCreate(true) }}
                  className="bg-white/20 hover:bg-white/30 border border-white/20 text-white"
                >
                  <Plus className="h-4 w-4 mr-1" /> Создать
                </Button>
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6">
            {loadingTemplates ? (
              <div className="space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
            ) : !templates || templates.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                  <FileSpreadsheet className="h-8 w-8 text-emerald-300" />
                </div>
                <p className="text-gray-400 font-medium">Нет шаблонов</p>
                <p className="text-xs text-gray-300 mt-1">Создайте шаблон для быстрого экспорта</p>
              </div>
            ) : (
              <div className="space-y-3">
                {templates.map((tmpl) => {
                  const formatCfg = FORMAT_CONFIG[tmpl.default_format] ?? FORMAT_CONFIG.xlsx
                  const FormatIcon = formatCfg.icon
                  
                  return (
                    <Card key={tmpl.id} className="rounded-2xl border-l-4 border-l-emerald-400 hover:shadow-md transition-all">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', formatCfg.bg)}>
                          <FormatIcon className={cn('h-5 w-5', formatCfg.color)} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-sm truncate">{tmpl.name}</p>
                            {tmpl.is_public && (
                              <Badge variant="secondary" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200">
                                Публичный
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="outline" className="text-[10px] bg-gray-50 border-gray-200">
                              {EXPORT_TYPE_LABELS[tmpl.export_type] ?? tmpl.export_type}
                            </Badge>
                            <Badge variant="outline" className="text-[10px] font-mono bg-gray-50 border-gray-200">
                              {tmpl.default_format.toUpperCase()}
                            </Badge>
                            <Badge className={cn(
                              'text-[10px] font-medium',
                              tmpl.is_active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-gray-100 text-gray-500 border-gray-200'
                            )} variant="outline">
                              {tmpl.is_active ? 'Активен' : 'Неактивен'}
                            </Badge>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setQuickType(tmpl.export_type as ExportType)
                            setQuickFormat(tmpl.default_format as ExportFormat)
                            setShowTemplates(false)
                            setShowQuick(true)
                          }}
                          className="text-xs rounded-xl h-8 px-3 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                        >
                          <Zap className="h-3.5 w-3.5 mr-1" /> Использовать
                        </Button>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══ Schedules Dialog ═══ */}
      <Dialog open={showSchedules} onOpenChange={setShowSchedules}>
        <DialogContent className="max-w-2xl rounded-2xl p-0 overflow-hidden max-h-[80vh] overflow-y-auto">
          <div className="bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 p-6 text-white sticky top-0 z-10">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Calendar className="h-5 w-5" />
                </div>
                Расписания экспорта
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6">
            {!schedules || schedules.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="h-8 w-8 text-blue-300" />
                </div>
                <p className="text-gray-400 font-medium">Нет расписаний</p>
                <p className="text-xs text-gray-300 mt-1">Создайте расписание для автоматического экспорта</p>
              </div>
            ) : (
              <div className="space-y-3">
                {schedules.map((sched) => (
                  <Card key={sched.id} className="rounded-2xl border-l-4 border-l-blue-400 hover:shadow-md transition-all">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center flex-shrink-0">
                        <Clock className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-sm truncate">{sched.name}</p>
                          <Badge className={cn(
                            'text-[10px] font-medium',
                            sched.is_active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-gray-100 text-gray-500 border-gray-200'
                          )} variant="outline">
                            {sched.is_active ? 'Активно' : 'Неактивно'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {FREQ_LABELS[sched.frequency] ?? sched.frequency}
                          </span>
                          <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded">
                            {String(sched.hour).padStart(2, '0')}:{String(sched.minute).padStart(2, '0')}
                          </span>
                          <span className="flex items-center gap-1">
                            <FileSpreadsheet className="h-3 w-3" />
                            {sched.recipients.length} получателей
                          </span>
                          {sched.next_run_at && (
                            <span className="text-emerald-600">
                              Следующий: {new Date(sched.next_run_at).toLocaleString('ru')}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══ Create Template Dialog ═══ */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Plus className="h-5 w-5" />
                </div>
                Новый шаблон экспорта
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Название *</label>
              <Input 
                value={form.name ?? ''} 
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} 
                placeholder="Например: Ежемесячный отчет"
                className="mt-1 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Тип данных</label>
                <Select 
                  value={form.export_type ?? 'users'} 
                  onValueChange={(v: ExportType) => setForm(f => ({ ...f, export_type: v }))}
                >
                  <SelectTrigger className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="users">Пользователи</SelectItem>
                    <SelectItem value="courses">Курсы</SelectItem>
                    <SelectItem value="progress">Прогресс</SelectItem>
                    <SelectItem value="certificates">Сертификаты</SelectItem>
                    <SelectItem value="audit">Аудит</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Формат</label>
                <Select 
                  value={form.default_format ?? 'xlsx'} 
                  onValueChange={(v: ExportFormat) => setForm(f => ({ ...f, default_format: v }))}
                >
                  <SelectTrigger className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="xlsx">XLSX</SelectItem>
                    <SelectItem value="csv">CSV</SelectItem>
                    <SelectItem value="json">JSON</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Описание</label>
              <Input 
                value={form.description ?? ''} 
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} 
                placeholder="Описание шаблона (необязательно)"
                className="mt-1 rounded-xl"
              />
            </div>
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button variant="outline" onClick={() => setShowCreate(false)} className="rounded-xl">Отмена</Button>
            <Button 
              onClick={handleCreateTemplate} 
              disabled={createTemplateMut.isPending}
              className="rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
            >
              {createTemplateMut.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              {createTemplateMut.isPending ? 'Создание...' : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
