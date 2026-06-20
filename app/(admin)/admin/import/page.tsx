'use client'

import { useState, useRef, useCallback, useMemo } from 'react'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { cn } from '@/lib/utils'
import { importsApi } from '@/lib/api/imports'
import type {
  ValidationResult,
  ImportResponse,
  ImportHistoryItem,
  ImportErrorDetail,
} from '@/lib/types/import'
import {
  Upload, FileSpreadsheet, Download, CheckCircle2,
  XCircle, AlertTriangle, RefreshCw, X,
  Users, SkipForward, Eye, Clock, BarChart2, Info,
  Layers, FileCheck, Sparkles, Calendar, History as HistoryIcon
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { formatDate } from '@/lib/utils/format'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

/* ─── Labels ─────────────────────────────────────────── */
const L = {
  title:           { ru: 'Импорт сотрудников', tj: 'Воридоти кормандон' },
  subtitle:        { ru: 'Массовое добавление персонала через Excel', tj: 'Илова кардани гурӯҳии кормандон тавассути Excel' },
  download_tpl:    { ru: 'Шаблон файла', tj: 'Шаблони файл' },
  drop_hint:       { ru: 'Перетащите .xlsx файл сюда', tj: 'Файли .xlsx-ро ин ҷо кашед' },
  drop_hint_sub:   { ru: 'или кликните для выбора (до 50 МБ)', tj: 'ё барои интихоб клик кунед (то 50 МБ)' },
  change_file:     { ru: 'Выбрать другой файл', tj: 'Файли дигарро интихоб кунед' },
  validate_btn:    { ru: 'Проверить данные', tj: 'Санҷиши маълумот' },
  validating:      { ru: 'Анализ...', tj: 'Таҳлил...' },
  import_btn:      { ru: 'Запустить импорт', tj: 'Оғози воридот' },
  importing:       { ru: 'Загрузка...', tj: 'Боргирӣ...' },
  skip_dupes:      { ru: 'Игнорировать дубликаты', tj: 'Такрорӣҳоро сарфи назар кунед' },
  validation_res:  { ru: 'Результаты анализа', tj: 'Натиҷаҳои таҳлил' },
  import_res:      { ru: 'Итоги операции', tj: 'Натиҷаҳои амалиёт' },
  total:           { ru: 'Всего', tj: 'Ҷамъ' },
  valid:           { ru: 'ОК', tj: 'ОК' },
  dup_phones:      { ru: 'Дубли', tj: 'Такрорӣ' },
  errors:          { ru: 'Ошибки', tj: 'Хатоҳо' },
  warnings:        { ru: 'Замечания', tj: 'Огоҳиҳо' },
  row:             { ru: 'Стр.', tj: 'Сатр' },
  column:          { ru: 'Кол.', tj: 'Сутун' },
  message:         { ru: 'Описание', tj: 'Тавсиф' },
  file_valid:      { ru: 'Готов к импорту', tj: 'Барои воридот омода аст' },
  file_invalid:    { ru: 'Исправьте ошибки', tj: 'Хатоҳоро ислоҳ куед' },
  success_count:   { ru: 'Успешно', tj: 'Муваффақ' },
  error_count:     { ru: 'Сбои', tj: 'Хатоҳо' },
  skip_count:      { ru: 'Пропуски', tj: 'Гузариш' },
  reset:           { ru: 'Новый файл', tj: 'Файли нав' },
  hist_title:      { ru: 'Журнал операций', tj: 'Журнали амалиёт' },
  hist_empty:      { ru: 'Записей пока нет', tj: 'Ҳанӯз сабт нест' },
  hist_file:       { ru: 'Файл', tj: 'Файл' },
  hist_date:       { ru: 'Время', tj: 'Вақт' },
  hist_status:     { ru: 'Статус', tj: 'Ҳолат' },
  hist_rows:       { ru: 'Всего', tj: 'Ҷамъ' },
  hist_ok:         { ru: 'ОК', tj: 'ОК' },
  hist_err:        { ru: 'Fail', tj: 'Fail' },
  details:         { ru: 'Подробнее', tj: 'Муфассал' },
  close:           { ru: 'Понятно', tj: 'Фаҳмо' },
  no_errors:       { ru: 'Ошибок нет', tj: 'Хатоҳо нест' },
  no_warnings:     { ru: 'Предупреждений нет', tj: 'Огоҳиҳо нест' },
}

type Step = 'upload' | 'validated' | 'done'

/* ─── Status badge ───────────────────────────────────── */
const STATUS_MAP: Record<string, { label: { ru: string; tj: string }; color: string; icon: any }> = {
  completed:  { label: { ru: 'Завершён', tj: 'Анҷом ёфт' }, color: 'emerald', icon: CheckCircle2 },
  partial:    { label: { ru: 'Частично', tj: 'Қисман' },   color: 'amber',   icon: AlertTriangle },
  failed:     { label: { ru: 'Ошибка',   tj: 'Хато' },     color: 'red',     icon: XCircle },
  processing: { label: { ru: 'В процессе', tj: 'Раванд' }, color: 'sky',     icon: RefreshCw },
  pending:    { label: { ru: 'Ожидание', tj: 'Интизор' },  color: 'gray',    icon: Clock },
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/* ─── Error table ─────────────────────────────────────── */
function ErrorTable({ items, lang }: { items: ImportErrorDetail[]; lang: 'ru' | 'tj' }) {
  if (!items.length) return (
    <div className="flex flex-col items-center py-6 text-gray-400">
       <CheckCircle2 className="w-8 h-8 opacity-20 mb-2" />
       <p className="text-xs font-medium uppercase tracking-wider">{t(L.no_errors, lang)}</p>
    </div>
  )
  return (
    <div className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-gray-50/80 dark:bg-gray-800/80 border-b border-gray-100 dark:border-gray-800">
            <tr>
              <th className="px-4 py-3 text-left font-bold text-gray-400 uppercase tracking-tighter w-16">{t(L.row, lang)}</th>
              <th className="px-4 py-3 text-left font-bold text-gray-400 uppercase tracking-tighter w-24">{t(L.column, lang)}</th>
              <th className="px-4 py-3 text-left font-bold text-gray-400 uppercase tracking-tighter">{t(L.message, lang)}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-gray-800/60">
            {items.map((e, i) => (
              <tr key={i} className="hover:bg-red-50/30 dark:hover:bg-red-950/10 transition-colors">
                <td className="px-4 py-2.5 tabular-nums font-mono text-gray-500">{e.row}</td>
                <td className="px-4 py-2.5 font-medium text-gray-600 dark:text-gray-400">{e.column ?? '—'}</td>
                <td className="px-4 py-2.5 text-gray-700 dark:text-gray-300 font-medium leading-snug">{e.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ─── Detail modal ───────────────────────────────────── */
function DetailModal({
  id, lang, onClose,
}: { id: number; lang: 'ru' | 'tj'; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['import-detail', id],
    queryFn: () => importsApi.detail(id),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-md animate-in fade-in duration-300">
      <Card className="w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden border-none shadow-2xl rounded-[2.5rem] bg-white dark:bg-gray-900 animate-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between px-8 py-6 border-b border-gray-50 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <BarChart2 className="w-5 h-5 text-emerald-500" />
             </div>
             <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">{t(L.details, lang)}</h3>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <RefreshCw className="h-10 w-10 text-emerald-500 animate-spin" />
              <p className="text-sm font-bold text-gray-400 uppercase tracking-widest animate-pulse">Загрузка данных...</p>
            </div>
          ) : data ? (
            <>
              <div className="grid grid-cols-3 gap-6">
                {[
                  { label: t(L.success_count, lang), value: data.success_count, color: 'emerald', icon: CheckCircle2 },
                  { label: t(L.error_count,   lang), value: data.error_count,   color: 'red',     icon: XCircle },
                  { label: t(L.skip_count,    lang), value: data.skip_count,    color: 'amber',   icon: SkipForward },
                ].map(s => (
                  <div key={s.label} className={cn(
                    "rounded-[1.5rem] p-5 text-center relative overflow-hidden group border transition-all duration-300",
                    s.color === 'emerald' ? "bg-emerald-50/50 border-emerald-100/50" : 
                    s.color === 'red' ? "bg-red-50/50 border-red-100/50" : "bg-amber-50/50 border-amber-100/50"
                  )}>
                    <s.icon className={cn("absolute -right-2 -top-2 w-16 h-16 opacity-[0.03] group-hover:scale-110 transition-transform", 
                      s.color === 'emerald' ? "text-emerald-500" : s.color === 'red' ? "text-red-500" : "text-amber-500"
                    )} />
                    <p className={cn('text-3xl font-black tabular-nums tracking-tighter', 
                      s.color === 'emerald' ? "text-emerald-600" : s.color === 'red' ? "text-red-600" : "text-amber-600"
                    )}>{s.value}</p>
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-red-500" />
                    <p className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight">{t(L.errors, lang)}</p>
                  </div>
                  {data.errors.length > 0 && <Badge variant="secondary" className="bg-red-50 text-red-600 font-bold">{data.errors.length}</Badge>}
                </div>
                <ErrorTable items={data.errors} lang={lang} />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <p className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight">{t(L.warnings, lang)}</p>
                  </div>
                  {data.warnings.length > 0 && <Badge variant="secondary" className="bg-amber-50 text-amber-600 font-bold">{data.warnings.length}</Badge>}
                </div>
                <ErrorTable items={data.warnings} lang={lang} />
              </div>
            </>
          ) : null}
        </div>

        <div className="px-8 py-6 border-t border-gray-50 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-800/30 flex justify-end">
          <Button
            onClick={onClose}
            className="rounded-2xl h-11 px-8 font-bold uppercase tracking-widest text-xs"
          >
            {t(L.close, lang)}
          </Button>
        </div>
      </Card>
    </div>
  )
}

/* ─── Stat chip ──────────────────────────────────────── */
function StatChip({ icon, label, value, color }: {
  icon: React.ReactNode; label: string; value: number; color: 'gray' | 'emerald' | 'red' | 'amber' | 'sky'
}) {
  const colors = {
    gray: 'bg-gray-100 text-gray-500',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
  }
  return (
    <div className="flex-1 min-w-[100px] flex flex-col items-center gap-1 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 transition-transform hover:scale-[1.02] duration-200">
      <div className={cn('p-2 rounded-xl mb-1', colors[color])}>{icon}</div>
      <p className="text-2xl font-black text-gray-900 dark:text-white tabular-nums tracking-tighter">{value}</p>
      <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 text-center uppercase tracking-widest leading-none">{label}</p>
    </div>
  )
}

/* ─── Main page ──────────────────────────────────────── */
export default function ImportPage() {
  const { lang } = useLang()
  const qc = useQueryClient()

  const [step, setStep]     = useState<Step>('upload')
  const [file, setFile]     = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [skipDupes, setSkipDupes] = useState(true)
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [result, setResult] = useState<ImportResponse | null>(null)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [histPage, setHistPage] = useState(1)

  const inputRef = useRef<HTMLInputElement>(null)

  /* History query — always enabled */
  const { data: history, isLoading: histLoading } = useQuery({
    queryKey: ['import-history', histPage],
    queryFn: () => importsApi.history({ page: histPage, page_size: 10 }),
  })

  /* Validate mutation */
  const validateMut = useMutation({
    mutationFn: (f: File) => importsApi.validate(f),
    onSuccess: (data) => {
      setValidation(data)
      setStep('validated')
    },
  })

  /* Import mutation */
  const importMut = useMutation({
    mutationFn: (f: File) => importsApi.importEmployees(f, skipDupes),
    onSuccess: (data) => {
      setResult(data)
      setStep('done')
      qc.invalidateQueries({ queryKey: ['import-history'] })
    },
  })

  /* Download template */
  const [downloading, setDownloading] = useState(false)
  const handleDownload = async () => {
    setDownloading(true)
    try { await importsApi.downloadTemplate() } finally { setDownloading(false) }
  }

  /* File selection */
  const handleFile = (f: File) => {
    setFile(f)
    setValidation(null)
    setResult(null)
    setStep('upload')
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) handleFile(f)
  }

  const reset = () => {
    setFile(null); setValidation(null); setResult(null); setStep('upload')
    validateMut.reset(); importMut.reset()
  }

  /* Progress Steps indicator */
  const progressSteps = [
    { id: 'upload', icon: Upload, label: { ru: 'Загрузка', tj: 'Боргирӣ' } },
    { id: 'validated', icon: FileCheck, label: { ru: 'Проверка', tj: 'Санҷиш' } },
    { id: 'done', icon: CheckCircle2, label: { ru: 'Готово', tj: 'Тайёр' } },
  ]

  /* ── Render ── */
  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-20 animate-in fade-in duration-700">

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex items-center gap-5 group">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-xl shadow-emerald-500/20 group-hover:scale-105 transition-transform duration-300">
            <Layers className="h-7 w-7 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white uppercase italic">
                Импорт <span className="text-emerald-500 not-italic">Персонала</span>
              </h1>
              <Badge variant="outline" className="border-emerald-200 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 font-bold uppercase tracking-tighter text-[10px]">
                Excel Tools
              </Badge>
            </div>
            <p className="text-gray-500 text-sm mt-1 font-medium flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              {t(L.subtitle, lang)}
            </p>
          </div>
        </div>

        <Button 
          variant="outline" 
          onClick={handleDownload}
          disabled={downloading}
          className="h-11 px-6 rounded-xl border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-all duration-300 font-bold uppercase tracking-widest text-[10px]"
        >
          {downloading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2 text-emerald-500" />}
          {t(L.download_tpl, lang)}
        </Button>
      </div>

      {/* ── Progress Indicator ── */}
      <div className="flex items-center justify-center max-w-3xl mx-auto px-4 py-4">
        {progressSteps.map((s, i) => {
          const isActive = step === s.id
          const isActuallyDone = (step === 'validated' && s.id === 'upload') || 
                                 (step === 'done' && (s.id === 'upload' || s.id === 'validated' || s.id === 'done'))

          return (
            <div key={s.id} className="flex items-center">
              {/* Step Item */}
              <div className="flex flex-col items-center gap-3 relative">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 z-10 border-4 border-background",
                  isActive ? "bg-emerald-500 text-white shadow-xl shadow-emerald-500/30 scale-110" : 
                  isActuallyDone ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40" : "bg-gray-100 dark:bg-gray-800 text-gray-400"
                )}>
                  {isActuallyDone && s.id !== step ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-6 h-6" />}
                </div>
                <span className={cn(
                  "text-[10px] font-black uppercase tracking-widest transition-colors duration-300 whitespace-nowrap absolute -bottom-7",
                  isActive ? "text-emerald-500" : "text-gray-400"
                )}>
                  {t(s.label, lang)}
                </span>
              </div>
              
              {/* Connector Line */}
              {i < progressSteps.length - 1 && (
                <div className="w-16 sm:w-24 h-1.5 mx-[-2px] bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden relative -translate-y-5">
                   <div className={cn(
                     "absolute inset-0 bg-emerald-500 transition-transform duration-700 origin-left ease-in-out",
                     (i === 0 && (step === 'validated' || step === 'done')) || (i === 1 && step === 'done') ? "scale-x-100" : "scale-x-0"
                   )} />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── Import section ── */}
      <div className="grid lg:grid-cols-2 gap-8">

        {/* Left: upload zone */}
        <div className="space-y-6">
          <div
            onClick={() => { if (step !== 'done') inputRef.current?.click() }}
            onDragOver={e => { e.preventDefault(); if (step !== 'done') setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={step !== 'done' ? onDrop : undefined}
            className={cn(
              'relative rounded-[2.5rem] border-2 border-dashed p-10 text-center min-h-[320px] flex flex-col items-center justify-center',
              'transition-all duration-500 cursor-pointer overflow-hidden group',
              dragOver
                ? 'border-emerald-400 bg-emerald-50/50 scale-[1.02] shadow-2xl shadow-emerald-500/10'
                : file
                  ? 'border-emerald-500 bg-emerald-50/20 shadow-xl shadow-emerald-500/5'
                  : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900/50 hover:border-emerald-300 hover:bg-gray-50/50',
              step === 'done' && 'opacity-60 cursor-default grayscale-[0.5]',
            )}
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/5 to-teal-500/5 rounded-[2.5rem] blur-2xl opacity-0 group-hover:opacity-100 transition duration-1000" />
            
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={onInputChange}
            />

            {file ? (
              <div className="space-y-4 relative">
                <div className="w-20 h-20 rounded-[1.5rem] bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/20 animate-in zoom-in-50 duration-500">
                  <FileSpreadsheet className="h-10 w-10" />
                </div>
                <div>
                  <p className="font-black text-gray-900 dark:text-white text-lg truncate max-w-[280px] leading-tight uppercase tracking-tight">{file.name}</p>
                  <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-1 bg-emerald-100 px-2 py-0.5 rounded-md inline-block">
                    {formatBytes(file.size)}
                  </p>
                </div>
                {step !== 'done' && (
                  <div className="flex items-center justify-center gap-1.5 text-[10px] font-black text-gray-400 group-hover:text-emerald-500 uppercase tracking-widest transition-colors">
                    <RefreshCw className="w-3.5 h-3.5" />
                    {t(L.change_file, lang)}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4 relative">
                <div className="w-20 h-20 rounded-[1.5rem] bg-gray-50 dark:bg-gray-800 text-gray-200 dark:text-gray-700 flex items-center justify-center mx-auto group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500 group-hover:shadow-xl group-hover:shadow-emerald-500/20">
                  <Upload className="h-10 w-10 group-hover:scale-110 transition-transform duration-500" />
                </div>
                <div className="space-y-1">
                  <p className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">{t(L.drop_hint, lang)}</p>
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">{t(L.drop_hint_sub, lang)}</p>
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          {file && step !== 'done' && (
            <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
              {/* Skip duplicates toggle */}
              <label className="flex items-center justify-between p-5 rounded-[1.5rem] bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm hover:border-emerald-100 transition-colors cursor-pointer group">
                <div className="flex items-center gap-3">
                  <div className={cn("p-2 rounded-xl transition-colors", skipDupes ? "bg-emerald-50 text-emerald-500" : "bg-gray-50 text-gray-400")}>
                    <Layers className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-tight">{t(L.skip_dupes, lang)}</span>
                </div>
                <div
                  onClick={() => setSkipDupes(v => !v)}
                  className={cn(
                    'relative w-12 h-6 rounded-full transition-colors duration-300 flex-shrink-0',
                    skipDupes ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-gray-700',
                  )}
                >
                  <span className={cn(
                    'absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow-lg transition-transform duration-300',
                    skipDupes && 'translate-x-6',
                  )} />
                </div>
              </label>

              {/* Action Buttons */}
              <div className="flex flex-col gap-3">
                {step === 'upload' && (
                  <Button
                    onClick={() => validateMut.mutate(file)}
                    disabled={validateMut.isPending}
                    className="w-full h-14 rounded-[1.5rem] bg-gradient-to-r from-emerald-500 to-teal-600 hover:scale-[1.02] active:scale-[0.98] text-white font-black uppercase tracking-widest text-xs shadow-xl shadow-emerald-500/20 transition-all duration-300"
                  >
                    {validateMut.isPending
                      ? <><RefreshCw className="h-5 w-5 mr-3 animate-spin" />{t(L.validating, lang)}</>
                      : <><CheckCircle2 className="h-5 w-5 mr-3" />{t(L.validate_btn, lang)}</>}
                  </Button>
                )}

                {step === 'validated' && validation?.is_valid && (
                  <Button
                    onClick={() => importMut.mutate(file)}
                    disabled={importMut.isPending}
                    className="w-full h-14 rounded-[1.5rem] bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.02] active:scale-[0.98] text-white font-black uppercase tracking-widest text-xs shadow-xl shadow-emerald-600/20 transition-all duration-300"
                  >
                    {importMut.isPending
                      ? <><RefreshCw className="h-5 w-5 mr-3 animate-spin" />{t(L.importing, lang)}</>
                      : <><Users className="h-5 w-5 mr-3" />{t(L.import_btn, lang)}</>}
                  </Button>
                )}

                {step === 'validated' && !validation?.is_valid && (
                  <Button
                    variant="secondary"
                    onClick={() => { setStep('upload'); setValidation(null) }}
                    className="w-full h-14 rounded-[1.5rem] bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white font-black uppercase tracking-widest text-xs transition-all"
                  >
                    <RefreshCw className="h-5 w-5 mr-3" />{t(L.change_file, lang)}
                  </Button>
                )}
              </div>
            </div>
          )}

          {step === 'done' && (
            <Button
              variant="outline"
              onClick={reset}
              className="w-full h-14 rounded-[1.5rem] border-emerald-200 text-emerald-600 font-black uppercase tracking-widest text-xs hover:bg-emerald-50 animate-in slide-in-from-bottom-4 duration-500"
            >
              <RefreshCw className="h-5 w-5 mr-3" />{t(L.reset, lang)}
            </Button>
          )}

          {/* API errors */}
          {(validateMut.error || importMut.error) && (
            <div className="rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 p-4 text-sm text-red-600 dark:text-red-400 flex items-start gap-3 animate-in fade-in zoom-in-95 duration-300">
              <XCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold uppercase tracking-tight">Ошибка сервера</p>
                <p className="font-medium opacity-80">{(validateMut.error || importMut.error as any)?.response?.data?.detail ?? 'Произошла ошибка при обработке запроса'}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: results panel */}
        <div className="space-y-6">

          {/* ── Validation results ── */}
          {validation && step !== 'done' && (
            <Card className="border-none shadow-2xl shadow-gray-200/50 dark:shadow-none bg-white dark:bg-gray-900 rounded-[2.5rem] overflow-hidden animate-in slide-in-from-right-8 duration-500">
              <div className={cn(
                'flex items-center gap-4 px-8 py-5 border-b border-gray-50 dark:border-gray-800',
                validation.is_valid ? 'bg-emerald-50/50' : 'bg-red-50/50',
              )}>
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center",
                  validation.is_valid ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
                )}>
                  {validation.is_valid ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                </div>
                <div>
                  <p className={cn('font-black text-sm uppercase tracking-tight', validation.is_valid ? 'text-emerald-700' : 'text-red-700')}>
                    {t(validation.is_valid ? L.file_valid : L.file_invalid, lang)}
                  </p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t(L.validation_res, lang)}</p>
                </div>
              </div>

              <div className="p-8 space-y-8">
                <div className="flex flex-wrap gap-4">
                  <StatChip icon={<BarChart2 className="h-4 w-4" />}  label={t(L.total, lang)}     value={validation.total_rows}       color="gray" />
                  <StatChip icon={<CheckCircle2 className="h-4 w-4" />} label={t(L.valid, lang)} value={validation.valid_rows}       color="emerald" />
                  <StatChip icon={<XCircle className="h-4 w-4" />}      label={t(L.errors, lang)}    value={validation.errors.length}    color="red" />
                  <StatChip icon={<AlertTriangle className="h-4 w-4" />} label={t(L.warnings, lang)} value={validation.warnings.length} color="amber" />
                </div>

                {validation.errors.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-red-500" />
                      <p className="text-xs font-black text-gray-900 dark:text-white uppercase tracking-widest">{t(L.errors, lang)} ({validation.errors.length})</p>
                    </div>
                    <ErrorTable items={validation.errors.slice(0, 20)} lang={lang} />
                  </div>
                )}

                {validation.warnings.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                      <p className="text-xs font-black text-gray-900 dark:text-white uppercase tracking-widest">{t(L.warnings, lang)} ({validation.warnings.length})</p>
                    </div>
                    <ErrorTable items={validation.warnings.slice(0, 10)} lang={lang} />
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* ── Import result ── */}
          {result && step === 'done' && (
            <Card className="border-none shadow-2xl shadow-emerald-200/20 dark:shadow-none bg-white dark:bg-gray-900 rounded-[2.5rem] overflow-hidden animate-in zoom-in-95 duration-500">
              <div className={cn(
                'flex items-center gap-4 px-8 py-5 border-b border-gray-50 dark:border-gray-800',
                result.success ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white',
              )}>
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  {result.success ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                </div>
                <div>
                  <p className="font-black text-sm uppercase tracking-tight">{result.message}</p>
                  <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest">{t(L.import_res, lang)}</p>
                </div>
              </div>

              <div className="p-8 space-y-8">
                <div className="flex flex-wrap gap-4">
                  <StatChip icon={<BarChart2 className="h-4 w-4" />}      label={t(L.total, lang)}         value={result.total_rows}    color="gray" />
                  <StatChip icon={<Users className="h-4 w-4" />}        label={t(L.success_count, lang)} value={result.success_count} color="emerald" />
                  <StatChip icon={<XCircle className="h-4 w-4" />}          label={t(L.error_count, lang)}   value={result.error_count}   color="red" />
                  <StatChip icon={<SkipForward className="h-4 w-4" />}    label={t(L.skip_count, lang)}    value={result.skip_count}    color="amber" />
                </div>

                {result.errors.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-red-500" />
                      <p className="text-xs font-black text-gray-900 dark:text-white uppercase tracking-widest">{t(L.errors, lang)} ({result.errors.length})</p>
                    </div>
                    <ErrorTable items={result.errors.slice(0, 20)} lang={lang} />
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* ── Empty state ── */}
          {!validation && !result && (
            <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center rounded-[2.5rem] border border-gray-50 dark:border-gray-800 bg-white/30 dark:bg-gray-900/30 p-10 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:rotate-12 transition-transform duration-1000">
                <FileSpreadsheet className="w-40 h-40 text-emerald-500" />
              </div>
              <div className="w-20 h-20 rounded-[1.5rem] bg-gray-50 dark:bg-gray-800 flex items-center justify-center mb-6 shadow-inner">
                <Info className="h-8 w-8 text-gray-300 dark:text-gray-600" />
              </div>
              <div className="space-y-2 relative">
                <p className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight italic">
                  Ожидание <span className="text-emerald-500 not-italic">файла</span>
                </p>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest max-w-[200px] leading-relaxed">
                  {t({ ru: 'Загрузите данные и мы проведем мгновенную валидацию', tj: 'Маълумотро бор кунед ва мо санҷиши фавриро мегузаронем' }, lang)}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── History section ── */}
      <Card className="bg-white dark:bg-gray-900 rounded-[2.5rem] border-none shadow-2xl shadow-gray-200/50 dark:shadow-none overflow-hidden group">
        <div className="flex items-center justify-between px-8 py-6 border-b border-gray-50 dark:border-gray-800 bg-gray-50/20 dark:bg-gray-800/20">
          <div className="flex items-center gap-4">
             <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <HistoryIcon className="w-5 h-5" />
             </div>
             <h2 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">{t(L.hist_title, lang)}</h2>
          </div>
          <div className="flex gap-2">
             <div className="h-8 px-3 rounded-lg bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest flex items-center">
                Log Monitor
             </div>
          </div>
        </div>

        {histLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <RefreshCw className="h-10 w-10 text-emerald-400 animate-spin" />
            <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest animate-pulse">Запрос к истории...</p>
          </div>
        ) : !history?.items.length ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
            <div className="w-16 h-16 rounded-[1.5rem] bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
              <Layers className="h-8 w-8 text-gray-200" />
            </div>
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest">{t(L.hist_empty, lang)}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-50 dark:border-gray-800">
                  <tr>
                    {[L.hist_file, L.hist_date, L.hist_status, L.hist_rows, L.hist_ok, L.hist_err, { ru: '', tj: '' }].map((h, i) => (
                      <th key={i} className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">
                        {t(h, lang)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50/50 dark:divide-gray-800/50">
                  {history.items.map((item: ImportHistoryItem) => {
                    const statusInfo = STATUS_MAP[item.status] ?? STATUS_MAP.pending
                    return (
                      <tr key={item.id} className="group/row hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center group-hover/row:scale-110 transition-transform shadow-sm">
                               <FileSpreadsheet className="h-5 w-5" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight max-w-[200px] truncate" title={item.file_name}>
                                {item.file_name}
                              </span>
                              <span className="text-[10px] font-bold text-gray-400 mt-0.5">{formatBytes(item.file_size)}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex flex-col text-[11px] font-bold">
                            <span className="text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                               <Calendar className="w-3.5 h-3.5 text-gray-400" />
                               {formatDate(item.created_at)}
                            </span>
                            <span className="text-gray-400 font-mono mt-0.5 ml-5">
                               {new Date(item.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest',
                            statusInfo.color === 'emerald' ? 'bg-emerald-50 text-emerald-600' :
                            statusInfo.color === 'amber' ? 'bg-amber-50 text-amber-600' :
                            statusInfo.color === 'red' ? 'bg-red-50 text-red-600' :
                            statusInfo.color === 'sky' ? 'bg-sky-50 text-sky-600' : 'bg-gray-50 text-gray-500'
                          )}>
                            <statusInfo.icon className="w-3 h-3" />
                            {t(statusInfo.label, lang)}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                           <div className="flex flex-col">
                              <span className="text-sm font-black text-gray-900 dark:text-white tabular-nums">{item.total_rows}</span>
                              <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Стр.</span>
                           </div>
                        </td>
                        <td className="px-6 py-5">
                           <div className="flex flex-col">
                              <span className="text-sm font-black text-emerald-600 tabular-nums">+{item.success_count}</span>
                              <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">ОК</span>
                           </div>
                        </td>
                        <td className="px-6 py-5">
                           <div className="flex flex-col">
                              <span className="text-sm font-black text-red-600 tabular-nums">{item.error_count}</span>
                              <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">FAIL</span>
                           </div>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailId(item.id)}
                            className="h-9 px-4 rounded-xl text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-black uppercase tracking-widest text-[10px] transition-all"
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            {t(L.details, lang)}
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {history.pages > 1 && (
              <div className="flex items-center justify-between px-8 py-5 border-t border-gray-50 dark:border-gray-800 bg-gray-50/10">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{history.total} записей в базе</p>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: history.pages }, (_, i) => i + 1).map(p => (
                    <button
                      key={p}
                      onClick={() => setHistPage(p)}
                      className={cn(
                        'w-8 h-8 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300',
                        p === histPage
                          ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                          : 'text-gray-400 hover:bg-emerald-50 hover:text-emerald-500',
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Detail modal */}
      {detailId !== null && (
        <DetailModal id={detailId} lang={lang} onClose={() => setDetailId(null)} />
      )}
    </div>
  )
}
