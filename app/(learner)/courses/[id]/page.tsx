'use client'

import { use, useState, useCallback, useEffect, useRef, type SyntheticEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useCourse, useCourseProgress } from '@/lib/hooks/useCourses'
import { coursesApi } from '@/lib/api/courses'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { useLang } from '@/app/providers'
import { t, Lang } from '@/lib/utils/locale'
import {
  BookOpen, Clock, CheckCircle, Circle, ArrowLeft, Loader2,
  FileText, PlayCircle, Brain, ClipboardList, PenTool, Download,
  ChevronDown, ChevronRight, Trophy, XCircle, Send, AlertCircle,
  Timer, Award, Play, Layers, GraduationCap, Sparkles, Target,
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { CourseModule, getCourseModuleActivityKey } from '@/lib/types/course'

// ── Type definitions ──────────────────────────────────────────────────────────

interface QuizQuestion {
  id: number
  question_ru: string
  question_tj: string
  question_type: string
  points: number
  time_limit_seconds: number | null
  image_url: string | null
  options: { id: number; text_ru: string; text_tj: string }[]
}

interface QuizAttempt {
  attempt_id: number
  quiz_id: number
  attempt_number: number
  total_questions: number
  total_points: number
  time_limit_minutes: number | null
  started_at: string
  questions: QuizQuestion[]
}

interface QuizResult {
  attempt_id: number
  total_questions: number
  answered_questions: number
  correct_answers: number
  total_points: number
  earned_points: number
  score_percent: number
  passed: boolean
  time_spent_seconds: number
}

interface QuizAttemptSummary {
  id: number
  attempt_number: number
  status: string
  total_questions: number
  answered_questions: number
  correct_answers: number
  total_points: number
  earned_points: number
  score_percent: number
  passed: boolean | null
  time_spent_seconds: number
}

interface CompleteModuleOptions {
  score?: number
  passed?: boolean
  completion_source?: 'manual' | 'runtime' | 'assessment' | 'system'
  successMessage?: string | null
}

function hasModuleAnswer(value: unknown): boolean {
  if (value == null) {
    return false
  }
  if (typeof value === 'string') {
    return value.trim().length > 0
  }
  if (Array.isArray(value)) {
    return value.length > 0
  }
  if (typeof value === 'object') {
    return Object.keys(value as Record<string, unknown>).length > 0
  }
  return true
}

interface H5PResizeMessage {
  context: 'h5p'
  action: string
  scrollHeight?: number
  clientHeight?: number
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const MODULE_ICONS: Record<string, typeof FileText> = {
  text: FileText, video: PlayCircle, quiz: Brain, survey: ClipboardList,
  assignment: PenTool, file: Download, scorm: BookOpen, h5p: BookOpen,
}

const MODULE_LABELS: Record<string, string> = {
  text: 'Текст', video: 'Видео', quiz: 'Тест', survey: 'Опрос',
  assignment: 'Задание', file: 'Файл', scorm: 'SCORM', h5p: 'H5P',
}

const MODULE_COLORS: Record<string, string> = {
  text: 'from-blue-400 to-indigo-500',
  video: 'from-purple-400 to-violet-500',
  quiz: 'from-amber-400 to-orange-500',
  survey: 'from-teal-400 to-cyan-500',
  assignment: 'from-rose-400 to-pink-500',
  file: 'from-slate-400 to-gray-500',
  scorm: 'from-indigo-400 to-blue-500',
  h5p: 'from-cyan-400 to-teal-500',
}

/** Extract quiz/survey/assignment ID from module config_json or content_id */
function getLinkedId(module: CourseModule, key: string): number | null {
  // First check config_json (where admin dialog stores IDs)
  const cfg = module.config_json as Record<string, unknown> | null | undefined
  if (cfg && typeof cfg[key] === 'number') return cfg[key] as number
  // Fallback to content_id
  return module.content_id ?? null
}

function canManualCompleteModule(module: CourseModule): boolean {
  const activityKey = getCourseModuleActivityKey(module)
  if (activityKey === 'scorm' || activityKey === 'h5p') {
    return module.completion_type === 'manual'
  }
  if (activityKey === 'video') {
    return !module.min_watch_percent
  }
  return activityKey === 'text' || activityKey === 'file'
}

// ── Video module ──────────────────────────────────────────────────────────────

function VideoModuleContent({
  moduleId,
  contentId,
  minWatchPercent,
  isCompleted,
  onComplete,
}: {
  moduleId: number
  contentId: number
  minWatchPercent: number | null
  isCompleted: boolean
  onComplete: (options?: CompleteModuleOptions) => void
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['contentUrl', contentId],
    queryFn: () => coursesApi.getContentUrl(contentId),
    enabled: !!contentId,
  })
  const [watchedPercent, setWatchedPercent] = useState(0)
  const maxPercentRef = useRef(0)
  const lastReportedPercentRef = useRef(0)
  const completionRequestedRef = useRef(isCompleted)

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
  if (error || !data?.url) return <p className="text-sm text-gray-400 py-4">Видео недоступно</p>

  const syncProgress = (percent: number) => {
    const normalizedPercent = Math.max(0, Math.min(100, Math.round(percent)))
    if (normalizedPercent <= lastReportedPercentRef.current) {
      return
    }

    lastReportedPercentRef.current = normalizedPercent
    void coursesApi.updateModuleProgress(moduleId, {
      progress_percent: normalizedPercent,
    })
  }

  const handleVideoProgress = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget
    if (!video.duration || Number.isNaN(video.duration)) {
      return
    }

    const percent = Math.max(
      maxPercentRef.current,
      Math.round((video.currentTime / video.duration) * 100),
    )
    if (percent > maxPercentRef.current) {
      maxPercentRef.current = percent
      setWatchedPercent(percent)
    }

    if (percent >= lastReportedPercentRef.current + 10 || percent === 100) {
      syncProgress(percent)
    }

    if (
      minWatchPercent &&
      percent >= minWatchPercent &&
      !completionRequestedRef.current &&
      !isCompleted
    ) {
      completionRequestedRef.current = true
      onComplete({ completion_source: 'runtime' })
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl overflow-hidden bg-black">
        <video
          controls
          className="w-full max-h-[480px]"
          src={data.url}
          preload="metadata"
          onTimeUpdate={handleVideoProgress}
          onEnded={handleVideoProgress}
        >
          Ваш браузер не поддерживает видео
        </video>
      </div>
      {minWatchPercent ? (
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300">
          Нужно просмотреть минимум {minWatchPercent}%. Сейчас: {Math.max(watchedPercent, isCompleted ? minWatchPercent : 0)}%
        </div>
      ) : null}
    </div>
  )
}

// ── SCORM API Bridge (SCORM 1.2) ─────────────────────────────────────────────

class ScormApiBridge {
  private cmiData: Record<string, unknown>
  private initialized = false
  private finished = false
  private dirty = false
  private lastError = '0'
  private sessionId: string
  private moduleId: number
  private commitTimer: ReturnType<typeof setInterval> | null = null
  private onCompleteCallback: (options: CompleteModuleOptions) => void
  private pendingCommits: Array<Record<string, unknown>> = []
  private retrying = false

  private static readonly ERROR_STRINGS: Record<string, string> = {
    '0': 'No Error',
    '101': 'General Exception',
    '201': 'Invalid argument error',
    '202': 'Element cannot have children',
    '203': 'Element not an array - cannot have count',
    '301': 'Not initialized',
    '401': 'Not implemented error',
    '402': 'Invalid set value, element is a keyword',
    '403': 'Element is read only',
  }

  constructor(
    sessionId: string,
    moduleId: number,
    cmiData: Record<string, unknown>,
    onComplete: (options: CompleteModuleOptions) => void
  ) {
    this.sessionId = sessionId
    this.moduleId = moduleId
    this.cmiData = cmiData
    this.onCompleteCallback = onComplete

    // Auto-commit every 30 seconds if dirty
    this.commitTimer = setInterval(() => {
      if (this.dirty && this.initialized && !this.finished) {
        this.LMSCommit('')
      }
    }, 30000)
  }

  // ── CMI element ↔ cmiData mapping ──────────────────────────────────────

  private getNestedValue(path: string): string {
    const core = (this.cmiData.core ?? {}) as Record<string, unknown>

    const map: Record<string, () => unknown> = {
      'cmi.core.student_id':       () => core.studentId,
      'cmi.core.student_name':     () => core.studentName,
      'cmi.core.lesson_location':  () => core.lessonLocation,
      'cmi.core.credit':           () => core.credit ?? 'credit',
      'cmi.core.lesson_status':    () => core.lessonStatus ?? 'not attempted',
      'cmi.core.entry':            () => core.entry ?? '',
      'cmi.core.score.raw':        () => core.scoreRaw,
      'cmi.core.score.min':        () => core.scoreMin,
      'cmi.core.score.max':        () => core.scoreMax,
      'cmi.core.total_time':       () => core.totalTime ?? '0000:00:00',
      'cmi.core.lesson_mode':      () => core.lessonMode ?? 'normal',
      'cmi.core.exit':             () => core.exitReason ?? '',
      'cmi.core.session_time':     () => core.sessionTime ?? '',
      'cmi.suspend_data':          () => this.cmiData.suspendData,
      'cmi.launch_data':           () => this.cmiData.launchData ?? '',
      'cmi.comments':              () => this.cmiData.comments ?? '',
      'cmi.comments_from_lms':     () => this.cmiData.commentsFromLms ?? '',
    }

    // Handle objectives and interactions arrays
    if (path.startsWith('cmi.objectives._count')) {
      return String(((this.cmiData.objectives as unknown[]) ?? []).length)
    }
    if (path.startsWith('cmi.interactions._count')) {
      return String(((this.cmiData.interactions as unknown[]) ?? []).length)
    }

    const getter = map[path]
    if (getter) {
      const val = getter()
      return val == null ? '' : String(val)
    }

    return ''
  }

  private setNestedValue(path: string, value: string): boolean {
    if (!this.cmiData.core) this.cmiData.core = {}
    const core = this.cmiData.core as Record<string, unknown>

    // Read-only elements
    const readOnly = [
      'cmi.core.student_id', 'cmi.core.student_name', 'cmi.core.credit',
      'cmi.core.entry', 'cmi.core.total_time', 'cmi.core.lesson_mode',
      'cmi.launch_data', 'cmi.comments_from_lms',
    ]
    if (readOnly.includes(path)) {
      this.lastError = '403'
      return false
    }

    const map: Record<string, () => void> = {
      'cmi.core.lesson_location':  () => { core.lessonLocation = value },
      'cmi.core.lesson_status':    () => { core.lessonStatus = value },
      'cmi.core.score.raw':        () => { core.scoreRaw = parseFloat(value) },
      'cmi.core.score.min':        () => { core.scoreMin = parseFloat(value) },
      'cmi.core.score.max':        () => { core.scoreMax = parseFloat(value) },
      'cmi.core.exit':             () => { core.exitReason = value },
      'cmi.core.session_time':     () => { core.sessionTime = value },
      'cmi.suspend_data':          () => { this.cmiData.suspendData = value },
      'cmi.comments':              () => { this.cmiData.comments = value },
    }

    const setter = map[path]
    if (setter) {
      setter()
      this.dirty = true
      return true
    }

    // Handle objectives and interactions (dynamic indexed access)
    if (path.startsWith('cmi.objectives.') || path.startsWith('cmi.interactions.')) {
      this.dirty = true
      return true
    }

    this.lastError = '401'
    return false
  }

  // ── SCORM 1.2 API Methods ──────────────────────────────────────────────

  LMSInitialize(_param: string): string {
    if (this.initialized) {
      this.lastError = '101'
      return 'true' // Already initialized, but don't block
    }
    this.initialized = true
    this.lastError = '0'
    return 'true'
  }

  LMSGetValue(element: string): string {
    if (!this.initialized) {
      this.lastError = '301'
      return ''
    }
    this.lastError = '0'
    return this.getNestedValue(element)
  }

  LMSSetValue(element: string, value: string): string {
    if (!this.initialized) {
      this.lastError = '301'
      return 'false'
    }
    const ok = this.setNestedValue(element, value)
    if (ok) this.lastError = '0'
    return ok ? 'true' : 'false'
  }

  private async retryRequest<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await fn()
      } catch (err) {
        if (attempt === maxRetries - 1) throw err
        await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)))
      }
    }
    throw new Error('Max retries reached')
  }

  private async flushPendingCommits(): Promise<void> {
    if (this.retrying || this.pendingCommits.length === 0) return
    this.retrying = true
    try {
      while (this.pendingCommits.length > 0) {
        const data = this.pendingCommits[0]
        await this.retryRequest(() =>
          coursesApi.scormCommit({
            sessionId: this.sessionId,
            moduleId: this.moduleId,
            cmiData: data,
          })
        )
        this.pendingCommits.shift()
      }
    } catch {
      console.warn('[SCORM] Failed to commit progress after retries. Data queued for next attempt.')
    } finally {
      this.retrying = false
    }
  }

  LMSCommit(_param: string): string {
    if (!this.initialized || this.finished) {
      this.lastError = '301'
      return 'false'
    }
    this.lastError = '0'
    this.dirty = false

    // Queue commit data snapshot and flush
    this.pendingCommits.push(JSON.parse(JSON.stringify(this.cmiData)))
    this.flushPendingCommits()

    return 'true'
  }

  LMSFinish(_param: string): string {
    if (!this.initialized || this.finished) {
      this.lastError = '301'
      return 'false'
    }
    this.finished = true
    this.lastError = '0'

    // Clear auto-commit
    if (this.commitTimer) {
      clearInterval(this.commitTimer)
      this.commitTimer = null
    }

    // Flush any pending commits first, then finish
    const core = (this.cmiData.core ?? {}) as Record<string, unknown>
    this.flushPendingCommits().finally(() => {
      this.retryRequest(() =>
        coursesApi.scormFinish({
          sessionId: this.sessionId,
          moduleId: this.moduleId,
          exitReason: (core.exitReason as string) ?? undefined,
        })
      ).then(res => {
        if (res.completed) {
          this.onCompleteCallback({
            completion_source: 'runtime',
            passed: res.passed ?? undefined,
            score: typeof res.score === 'number' ? Math.round(res.score) : undefined,
            successMessage: null,
          })
        }
      }).catch(() => {
        console.warn('[SCORM] Failed to finish session after retries.')
      })
    })

    return 'true'
  }

  LMSGetLastError(): string {
    return this.lastError
  }

  LMSGetErrorString(code: string): string {
    return ScormApiBridge.ERROR_STRINGS[code] ?? 'Unknown Error'
  }

  LMSGetDiagnostic(code: string): string {
    return this.LMSGetErrorString(code)
  }

  // ── Cleanup ────────────────────────────────────────────────────────────

  destroy() {
    if (this.commitTimer) {
      clearInterval(this.commitTimer)
      this.commitTimer = null
    }

    // If still active, finish the session
    if (this.initialized && !this.finished) {
      this.finished = true
      coursesApi.scormFinish({
        sessionId: this.sessionId,
        moduleId: this.moduleId,
        exitReason: 'suspend',
      }).catch(() => {})
    }
  }
}

// ── SCORM module ─────────────────────────────────────────────────────────────

function ScormModuleContent({
  moduleId,
  contentId,
  completionType,
  passScore,
  onComplete,
}: {
  moduleId: number
  contentId: number
  completionType: string
  passScore: number | null
  onComplete: (options?: CompleteModuleOptions) => void
}) {
  const [launched, setLaunched] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [contentUrl, setContentUrl] = useState<string | null>(null)
  const [launchError, setLaunchError] = useState<string | null>(null)
  const [scormCompleted, setScormCompleted] = useState(false)
  const [iframeHeight, setIframeHeight] = useState('70vh')
  const bridgeRef = useRef<ScormApiBridge | null>(null)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)

  // Fallback content URL for H5P or when launch fails
  const { data: fallbackData } = useQuery({
    queryKey: ['contentUrl', contentId],
    queryFn: () => coursesApi.getContentUrl(contentId),
    enabled: !!contentId,
  })

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (bridgeRef.current) {
        // Remove API from window
        const win = window as unknown as Record<string, unknown>
        delete win.API
        bridgeRef.current.destroy()
        bridgeRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!launched) {
      return
    }

    const handleMessage = (event: MessageEvent) => {
      const iframeWindow = iframeRef.current?.contentWindow
      if (!iframeWindow || event.source !== iframeWindow) {
        return
      }

      const data = event.data as Partial<H5PResizeMessage> | null
      if (!data || data.context !== 'h5p' || typeof data.action !== 'string') {
        return
      }

      const respond = (action: string, payload: Record<string, unknown> = {}) => {
        iframeWindow.postMessage({ context: 'h5p', action, ...payload }, '*')
      }

      if (data.action === 'hello') {
        respond('hello')
        return
      }

      if (data.action === 'prepareResize') {
        setIframeHeight((currentHeight) => (
          typeof data.clientHeight === 'number' && data.clientHeight > 0
            ? `${data.clientHeight}px`
            : currentHeight
        ))
        respond('resizePrepared')
        return
      }

      if (data.action === 'resize' && typeof data.scrollHeight === 'number' && data.scrollHeight > 0) {
        setIframeHeight(`${data.scrollHeight}px`)
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [launched])

  const handleLaunch = useCallback(async () => {
    setLaunching(true)
    setLaunchError(null)
    try {
      const launchData = await coursesApi.scormLaunch(moduleId)

      // Create SCORM API Bridge
      const bridge = new ScormApiBridge(
        launchData.sessionId,
        launchData.moduleId,
        launchData.cmiData as Record<string, unknown>,
        (options) => {
          if (completionType === 'manual') {
            return
          }
          setScormCompleted(true)
          onComplete(options)
        }
      )
      bridgeRef.current = bridge

      // Inject API on window so iframe can find it via window.parent.API
      const win = window as unknown as Record<string, unknown>
      win.API = bridge

      setContentUrl(launchData.launchUrl)
      setLaunched(true)
    } catch {
      // Fallback: launch without SCORM bridge (content still displays)
      setLaunchError('Не удалось инициализировать SCORM-сессию. Модуль откроется без отслеживания прогресса.')
      if (fallbackData?.url) {
        setContentUrl(fallbackData.url)
        setLaunched(true)
      }
    } finally {
      setLaunching(false)
    }
  }, [completionType, moduleId, onComplete, fallbackData])

  if (!launched) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/30 p-4">
          <div className="flex items-start gap-2">
            <BookOpen className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-blue-700 dark:text-blue-300">
              Интерактивный учебный модуль. Нажмите кнопку ниже чтобы начать.
            </p>
          </div>
        </div>
        {launchError && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30 p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-amber-700 dark:text-amber-300">{launchError}</p>
            </div>
          </div>
        )}
        <Button
          onClick={handleLaunch}
          disabled={launching}
          className="w-full bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl h-11 font-medium"
        >
          {launching ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Загрузка...</>
          ) : (
            <><BookOpen className="h-4 w-4 mr-2" /> Открыть модуль</>
          )}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {launchError && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30 p-3">
          <p className="text-xs text-amber-600 dark:text-amber-400">{launchError}</p>
        </div>
      )}
      <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-600">
        <iframe
          ref={iframeRef}
          src={contentUrl ?? undefined}
          className="w-full border-0"
          style={{ minHeight: '600px', height: iframeHeight }}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
          allow="microphone"
          title="SCORM Content"
          onLoad={() => {
            iframeRef.current?.contentWindow?.postMessage({ context: 'h5p', action: 'ready' }, '*')
          }}
        />
      </div>
      {scormCompleted ? (
        <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 font-medium py-1">
          <CheckCircle className="h-4 w-4" /> Модуль завершён автоматически
        </div>
      ) : completionType === 'manual' ? (
        <Button
          size="sm"
          className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white h-9"
          onClick={() => onComplete()}
        >
          <CheckCircle className="h-3.5 w-3.5 mr-1.5" /> Завершить вручную
        </Button>
      ) : (
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
          Завершение засчитывается автоматически
          {passScore ? ` после набора не менее ${passScore}%` : ''}
        </div>
      )}
    </div>
  )
}

// ── File module ───────────────────────────────────────────────────────────────

function FileModuleContent({ contentId, title }: { contentId: number; title: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['contentUrl', contentId],
    queryFn: () => coursesApi.getContentUrl(contentId),
    enabled: !!contentId,
  })

  if (isLoading) return <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-gray-400" /></div>
  if (!data?.url) return <p className="text-sm text-gray-400 py-4">Файл недоступен</p>

  return (
    <a
      href={data.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
    >
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-400 to-gray-500 flex items-center justify-center flex-shrink-0">
        <Download className="h-5 w-5 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{title}</p>
        <p className="text-xs text-gray-400">Нажмите для скачивания</p>
      </div>
    </a>
  )
}

// ── Quiz module ───────────────────────────────────────────────────────────────

function QuizModuleContent({
  contentId,
  lang,
  onProgressSync,
}: {
  contentId: number
  lang: Lang
  onProgressSync: () => void
}) {
  const [phase, setPhase] = useState<'info' | 'taking' | 'results' | 'locked'>('info')
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [result, setResult] = useState<QuizResult | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [currentQ, setCurrentQ] = useState(0)
  const [canRetry, setCanRetry] = useState(true)

  const { data: quizInfo, isLoading } = useQuery({
    queryKey: ['quiz', contentId],
    queryFn: () => coursesApi.getQuiz(contentId),
    enabled: !!contentId,
  })

  const hasRetryRemaining = useCallback((attemptNumber: number) => {
    const maxAttempts = quizInfo?.max_attempts ?? 0
    return maxAttempts <= 0 || attemptNumber < maxAttempts
  }, [quizInfo?.max_attempts])

  const showLatestFinishedAttempt = useCallback(async () => {
    const attempts = await coursesApi.getQuizAttempts(contentId)
    const latest = attempts.at(-1) as QuizAttemptSummary | undefined

    if (!latest || !['completed', 'timed_out'].includes(latest.status)) {
      return false
    }

    setAttempt(null)
    setAnswers({})
    setCurrentQ(0)
    setCanRetry(hasRetryRemaining(latest.attempt_number))
    setResult({
      attempt_id: latest.id,
      total_questions: latest.total_questions,
      answered_questions: latest.answered_questions,
      correct_answers: latest.correct_answers,
      total_points: latest.total_points,
      earned_points: latest.earned_points,
      score_percent: latest.score_percent,
      passed: Boolean(latest.passed),
      time_spent_seconds: latest.time_spent_seconds,
    })
    setPhase('results')

    return true
  }, [contentId, hasRetryRemaining])

  const handleStart = async () => {
    try {
      const data = await coursesApi.startQuiz(contentId)
      setAttempt(data)
      setAnswers({})
      setCurrentQ(0)
      setCanRetry(true)
      setPhase('taking')
    } catch (e: any) {
      const detail = e?.response?.data?.detail ?? ''
      if (detail.includes('Повторное') || detail.includes('Maximum attempts')) {
        const restored = await showLatestFinishedAttempt()
        if (!restored) {
          setPhase('locked')
        }
      } else {
        toast.error(detail || 'Не удалось начать тест')
      }
    }
  }

  const handleFinish = async () => {
    if (!attempt) return
    setSubmitting(true)
    try {
      // Submit all answers
      for (const [qId, answer] of Object.entries(answers)) {
        await coursesApi.submitQuizAnswer(contentId, attempt.attempt_id, {
          question_id: Number(qId),
          answer,
        })
      }
      // Finish quiz
      const res = await coursesApi.finishQuiz(contentId, attempt.attempt_id)
      setResult(res)
      setCanRetry(!res.passed && hasRetryRemaining(attempt.attempt_number))
      setPhase('results')
      if (res.passed) {
        onProgressSync()
      }
    } catch (e: any) {
      const restored = await showLatestFinishedAttempt()
      if (!restored) {
        toast.error(e?.response?.data?.detail ?? 'Ошибка при завершении теста')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>

  // ── Locked phase (no retries allowed) ──
  if (phase === 'locked') {
    return (
      <div className="text-center space-y-4 py-2">
        <div className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center bg-gradient-to-br from-red-400 to-rose-500 shadow-lg shadow-red-500/30">
          <XCircle className="h-8 w-8 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-bold">Тест не пройден</h3>
          <p className="text-gray-400 text-sm mt-1">Повторное прохождение теста недоступно</p>
        </div>
      </div>
    )
  }

  // ── Info phase ──
  if (phase === 'info') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Brain, label: 'Вопросов', value: quizInfo?.total_questions ?? '—' },
            { icon: Timer, label: 'Время', value: quizInfo?.time_limit_minutes ? `${quizInfo.time_limit_minutes} мин` : 'Без лимита' },
            { icon: Award, label: 'Проходной', value: `${quizInfo?.passing_score ?? 70}%` },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-3 text-center">
              <Icon className="h-5 w-5 mx-auto text-amber-500 mb-1" />
              <p className="text-sm font-semibold">{value}</p>
              <p className="text-[11px] text-gray-400">{label}</p>
            </div>
          ))}
        </div>
        {quizInfo?.instructions_ru && (
          <p className="text-sm text-gray-500 dark:text-gray-400">{quizInfo.instructions_ru}</p>
        )}
        <Button
          onClick={handleStart}
          className="w-full bg-amber-500 hover:bg-amber-600 text-white rounded-xl h-11 font-medium"
        >
          <Brain className="h-4 w-4 mr-2" /> Начать тест
        </Button>
      </div>
    )
  }

  // ── Taking phase ──
  if (phase === 'taking' && attempt) {
    const questions = attempt.questions
    const q = questions[currentQ]
    const isLast = currentQ === questions.length - 1
    const answeredCount = Object.keys(answers).length

    return (
      <div className="space-y-4">
        {/* Progress bar */}
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>Вопрос {currentQ + 1} из {questions.length}</span>
          <span>Ответов: {answeredCount}/{questions.length}</span>
        </div>
        <Progress value={((currentQ + 1) / questions.length) * 100} className="h-1.5" />

        {/* Question */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-600 p-4 space-y-3">
          <p className="font-medium text-sm">
            {t({ ru: q.question_ru, tj: q.question_tj }, lang)}
          </p>
          {q.points > 0 && <span className="text-[11px] text-gray-400">{q.points} баллов</span>}

          {/* Options */}
          {(q.question_type === 'single_choice' || q.question_type === 'true_false') && (
            <div className="space-y-2">
              {q.options.map((opt) => {
                const selected = answers[q.id] === String(opt.id)
                return (
                  <button
                    key={opt.id}
                    onClick={() => setAnswers(prev => ({ ...prev, [q.id]: String(opt.id) }))}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${
                      selected
                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 ring-1 ring-amber-400'
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                    }`}
                  >
                    <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full border mr-2 text-xs ${
                      selected ? 'border-amber-400 bg-amber-400 text-white' : 'border-gray-300'
                    }`}>
                      {selected && '✓'}
                    </span>
                    {t({ ru: opt.text_ru, tj: opt.text_tj }, lang)}
                  </button>
                )
              })}
            </div>
          )}

          {q.question_type === 'multiple_choice' && (
            <div className="space-y-2">
              {q.options.map((opt) => {
                const currentAnswer = answers[q.id] ?? ''
                const selectedIds = currentAnswer ? currentAnswer.split(',') : []
                const isChecked = selectedIds.includes(String(opt.id))
                return (
                  <button
                    key={opt.id}
                    onClick={() => {
                      const newIds = isChecked
                        ? selectedIds.filter(id => id !== String(opt.id))
                        : [...selectedIds, String(opt.id)]
                      setAnswers(prev => ({ ...prev, [q.id]: newIds.join(',') }))
                    }}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${
                      isChecked
                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 ring-1 ring-amber-400'
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                    }`}
                  >
                    <span className={`inline-flex items-center justify-center w-5 h-5 rounded border mr-2 text-xs ${
                      isChecked ? 'border-amber-400 bg-amber-400 text-white' : 'border-gray-300'
                    }`}>
                      {isChecked && '✓'}
                    </span>
                    {t({ ru: opt.text_ru, tj: opt.text_tj }, lang)}
                  </button>
                )
              })}
            </div>
          )}

          {(q.question_type === 'text_input' || q.question_type === 'text_area') && (
            q.question_type === 'text_area' ? (
              <textarea
                className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm min-h-[100px] resize-none focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                placeholder="Введите ответ..."
                value={answers[q.id] ?? ''}
                onChange={e => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
              />
            ) : (
              <input
                type="text"
                className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                placeholder="Введите ответ..."
                value={answers[q.id] ?? ''}
                onChange={e => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
              />
            )
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-2">
          {currentQ > 0 && (
            <Button variant="outline" className="rounded-xl" onClick={() => setCurrentQ(c => c - 1)}>
              Назад
            </Button>
          )}
          <div className="flex-1" />
          {!isLast ? (
            <Button className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white" onClick={() => setCurrentQ(c => c + 1)}>
              Далее
            </Button>
          ) : (
            <Button
              className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white"
              onClick={handleFinish}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Send className="h-4 w-4 mr-1" />}
              Завершить тест
            </Button>
          )}
        </div>

        {/* Question dots */}
        <div className="flex flex-wrap gap-1.5 justify-center pt-2">
          {questions.map((qq, i) => (
            <button
              key={qq.id}
              onClick={() => setCurrentQ(i)}
              className={`w-7 h-7 rounded-lg text-xs font-medium transition-all ${
                i === currentQ
                  ? 'bg-amber-500 text-white shadow-md'
                  : answers[qq.id]
                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-500'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    )
  }

  // ── Results phase ──
  if (phase === 'results' && result) {
    return (
      <div className="text-center space-y-4 py-2">
        <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
          result.passed
            ? 'bg-gradient-to-br from-emerald-400 to-green-500 shadow-lg shadow-emerald-500/30'
            : 'bg-gradient-to-br from-red-400 to-rose-500 shadow-lg shadow-red-500/30'
        }`}>
          {result.passed ? <Trophy className="h-8 w-8 text-white" /> : <XCircle className="h-8 w-8 text-white" />}
        </div>
        <div>
          <h3 className="text-lg font-bold">{result.passed ? 'Тест пройден!' : 'Тест не пройден'}</h3>
          <p className="text-gray-400 text-sm mt-1">
            {result.correct_answers} из {result.total_questions} правильных
          </p>
        </div>
        <div className="text-4xl font-bold">{Math.round(result.score_percent)}%</div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-3">
            <p className="text-sm font-semibold">{result.earned_points}/{result.total_points}</p>
            <p className="text-[11px] text-gray-400">Баллов</p>
          </div>
          <div className="rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-3">
            <p className="text-sm font-semibold">{Math.floor(result.time_spent_seconds / 60)} мин</p>
            <p className="text-[11px] text-gray-400">Затрачено</p>
          </div>
        </div>
        {!result.passed && canRetry && (
          <button
            onClick={() => { setPhase('info'); setResult(null); setAttempt(null); setAnswers({}); setCurrentQ(0) }}
            className="mt-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium transition-colors"
          >
            Попробовать снова
          </button>
        )}
      </div>
    )
  }

  return null
}

// ── Survey module ─────────────────────────────────────────────────────────────

function SurveyModuleContent({
  contentId,
  lang,
  onComplete,
}: {
  contentId: number
  lang: Lang
  onComplete: (options?: CompleteModuleOptions) => void
}) {
  const [submitted, setSubmitted] = useState(false)
  const [surveyAnswers, setSurveyAnswers] = useState<Record<string, unknown>>({})
  const [submitting, setSubmitting] = useState(false)

  const { data: questions, isLoading } = useQuery({
    queryKey: ['surveyQuestions', contentId],
    queryFn: () => coursesApi.getSurveyQuestions(contentId),
    enabled: !!contentId,
  })

  const handleSubmit = async () => {
    const items: any[] = Array.isArray(questions) ? questions : (questions?.items ?? [])
    const hasMissingRequired = items.some((q: any) => (
      q.is_required && !hasModuleAnswer(surveyAnswers[String(q.id)])
    ))
    if (hasMissingRequired) {
      toast.error('Заполните обязательные вопросы')
      return
    }

    setSubmitting(true)
    try {
      await coursesApi.submitSurvey(contentId, { answers: surveyAnswers })
      setSubmitted(true)
      onComplete({ successMessage: null })
      toast.success('Спасибо за участие в опросе!')
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка отправки опроса')
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>

  if (submitted) {
    return (
      <div className="text-center py-6 space-y-3">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center shadow-lg shadow-teal-500/30">
          <CheckCircle className="h-7 w-7 text-white" />
        </div>
        <h3 className="text-lg font-bold">Спасибо!</h3>
        <p className="text-sm text-gray-400">Ваши ответы записаны</p>
      </div>
    )
  }

  const items: any[] = Array.isArray(questions) ? questions : (questions?.items ?? [])

  return (
    <div className="space-y-4">
      {items.map((q: any, idx: number) => (
        <div key={q.id} className="rounded-xl border border-gray-200 dark:border-gray-600 p-4 space-y-3">
          <p className="text-sm font-medium">
            <span className="text-gray-400 mr-1">{idx + 1}.</span>
            {t({ ru: q.question_ru, tj: q.question_tj }, lang)}
            {q.is_required && <span className="text-red-400 ml-1">*</span>}
          </p>

          {/* Single choice / true-false */}
          {(q.question_type === 'single_choice' || q.question_type === 'true_false') && q.options && (
            <div className="space-y-1.5">
              {(Array.isArray(q.options) ? q.options : []).map((opt: any, oi: number) => {
                const optVal = opt.value ?? opt.text_ru ?? String(oi)
                const selected = surveyAnswers[String(q.id)] === optVal
                return (
                  <button
                    key={oi}
                    onClick={() => setSurveyAnswers(prev => ({ ...prev, [String(q.id)]: optVal }))}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border text-sm transition-all ${
                      selected
                        ? 'border-teal-400 bg-teal-50 dark:bg-teal-900/20 ring-1 ring-teal-400'
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full border mr-2 text-[10px] ${
                      selected ? 'border-teal-400 bg-teal-400 text-white' : 'border-gray-300'
                    }`}>
                      {selected && '✓'}
                    </span>
                    {opt.text_ru ?? opt.label ?? optVal}
                  </button>
                )
              })}
            </div>
          )}

          {/* Multiple choice */}
          {q.question_type === 'multiple_choice' && q.options && (
            <div className="space-y-1.5">
              {(Array.isArray(q.options) ? q.options : []).map((opt: any, oi: number) => {
                const optVal = opt.value ?? opt.text_ru ?? String(oi)
                const current = (surveyAnswers[String(q.id)] as string[] ?? [])
                const checked = current.includes(optVal)
                return (
                  <button
                    key={oi}
                    onClick={() => {
                      setSurveyAnswers(prev => ({
                        ...prev,
                        [String(q.id)]: checked ? current.filter((v: string) => v !== optVal) : [...current, optVal]
                      }))
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border text-sm transition-all ${
                      checked
                        ? 'border-teal-400 bg-teal-50 dark:bg-teal-900/20 ring-1 ring-teal-400'
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <span className={`inline-flex items-center justify-center w-4 h-4 rounded border mr-2 text-[10px] ${
                      checked ? 'border-teal-400 bg-teal-400 text-white' : 'border-gray-300'
                    }`}>
                      {checked && '✓'}
                    </span>
                    {opt.text_ru ?? opt.label ?? optVal}
                  </button>
                )
              })}
            </div>
          )}

          {/* Text input / text area */}
          {(q.question_type === 'text_input' || q.question_type === 'text_area') && (
            q.question_type === 'text_area' ? (
              <textarea
                className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm min-h-[80px] resize-none focus:outline-none focus:ring-2 focus:ring-teal-400/30"
                placeholder="Ваш ответ..."
                value={(surveyAnswers[String(q.id)] as string) ?? ''}
                onChange={e => setSurveyAnswers(prev => ({ ...prev, [String(q.id)]: e.target.value }))}
              />
            ) : (
              <input
                type="text"
                className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400/30"
                placeholder="Ваш ответ..."
                value={(surveyAnswers[String(q.id)] as string) ?? ''}
                onChange={e => setSurveyAnswers(prev => ({ ...prev, [String(q.id)]: e.target.value }))}
              />
            )
          )}

          {/* Scale */}
          {(q.question_type === 'scale' || q.question_type === 'rating') && (
            <div className="flex items-center gap-2 justify-center py-2">
              {[1, 2, 3, 4, 5].map(v => {
                const selected = surveyAnswers[String(q.id)] === v
                return (
                  <button
                    key={v}
                    onClick={() => setSurveyAnswers(prev => ({ ...prev, [String(q.id)]: v }))}
                    className={`w-10 h-10 rounded-xl text-sm font-medium transition-all ${
                      selected
                        ? 'bg-teal-500 text-white shadow-md shadow-teal-500/30'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {v}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ))}

      {items.length > 0 && (
        <Button
          className="w-full bg-teal-500 hover:bg-teal-600 text-white rounded-xl h-11 font-medium"
          onClick={handleSubmit}
          disabled={submitting}
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Send className="h-4 w-4 mr-1" />}
          Отправить ответы
        </Button>
      )}
    </div>
  )
}

// ── Assignment module ─────────────────────────────────────────────────────────

function AssignmentModuleContent({
  contentId,
  onComplete,
}: {
  contentId: number
  onComplete: (options?: CompleteModuleOptions) => void
}) {
  const [textResponse, setTextResponse] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedLocally, setSubmittedLocally] = useState(false)
  const qc = useQueryClient()

  const { data: assignment, isLoading } = useQuery({
    queryKey: ['assignment', contentId],
    queryFn: () => coursesApi.getAssignment(contentId),
    enabled: !!contentId,
  })

  const { data: mySubmission } = useQuery({
    queryKey: ['mySubmission', contentId],
    queryFn: () => coursesApi.getMySubmission(contentId),
    enabled: !!contentId,
  })

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      await coursesApi.submitAssignment(contentId, {
        text_response: textResponse || undefined,
        link_url: linkUrl || undefined,
        submit: true,
      })
      setSubmittedLocally(true)
      await qc.invalidateQueries({ queryKey: ['mySubmission', contentId] })
      if (!assignment?.require_grading) {
        onComplete({ successMessage: null })
        toast.success('Задание отправлено!')
      } else {
        toast.success('Задание отправлено на проверку')
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка отправки')
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>

  // Already submitted
  if (submittedLocally || (mySubmission && (mySubmission.status === 'submitted' || mySubmission.status === 'graded'))) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 py-3">
          <CheckCircle className="h-5 w-5 text-emerald-500" />
          <span className="text-sm font-medium text-emerald-600">
            {mySubmission?.status === 'graded'
              ? 'Задание оценено'
              : assignment?.require_grading
                ? 'Задание отправлено на проверку'
                : 'Задание отправлено'}
          </span>
        </div>
        {mySubmission?.status === 'graded' && mySubmission.points_earned != null && (
          <div className="rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4">
            <p className="text-2xl font-bold text-center">{mySubmission.points_earned} / {assignment?.max_points ?? '—'}</p>
            <p className="text-xs text-gray-400 text-center mt-1">Баллов</p>
            {mySubmission.grader_feedback && (
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-3 border-t pt-3">{mySubmission.grader_feedback}</p>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Instructions */}
      {assignment?.instructions_ru && (
        <div className="rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/30 p-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-blue-700 dark:text-blue-300">{assignment.instructions_ru}</p>
          </div>
        </div>
      )}

      {/* Info */}
      {assignment && (
        <div className="flex items-center gap-4 text-xs text-gray-400">
          {assignment.max_points && <span>Макс. баллов: {assignment.max_points}</span>}
          {assignment.passing_points && <span>Проходной: {assignment.passing_points}</span>}
        </div>
      )}

      {/* Text response */}
      {(!assignment?.assignment_type || assignment.assignment_type !== 'link') && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-gray-500">Текстовый ответ</p>
          <textarea
            className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm min-h-[120px] resize-none focus:outline-none focus:ring-2 focus:ring-rose-400/30"
            placeholder="Напишите ваш ответ..."
            value={textResponse}
            onChange={e => setTextResponse(e.target.value)}
          />
        </div>
      )}

      {/* Link */}
      {(!assignment?.assignment_type || assignment.assignment_type === 'link' || assignment.assignment_type === 'mixed') && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-gray-500">Ссылка (необязательно)</p>
          <input
            type="url"
            className="w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400/30"
            placeholder="https://..."
            value={linkUrl}
            onChange={e => setLinkUrl(e.target.value)}
          />
        </div>
      )}

      <Button
        className="w-full bg-rose-500 hover:bg-rose-600 text-white rounded-xl h-11 font-medium"
        onClick={handleSubmit}
        disabled={submitting || (!textResponse.trim() && !linkUrl.trim())}
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Send className="h-4 w-4 mr-1" />}
        Отправить задание
      </Button>
    </div>
  )
}

// ── Module item ───────────────────────────────────────────────────────────────

function ModuleItem({
  module,
  index,
  isCompleted,
  isExpanded,
  onToggle,
  onComplete,
  onProgressSync,
  lang,
  courseStarted,
}: {
  module: CourseModule
  index: number
  isCompleted: boolean
  isExpanded: boolean
  onToggle: () => void
  onComplete: (options?: CompleteModuleOptions) => void
  onProgressSync: () => void
  lang: Lang
  courseStarted: boolean
}) {
  const activityKey = getCourseModuleActivityKey(module)
  const Icon = MODULE_ICONS[activityKey] ?? FileText
  const label = MODULE_LABELS[activityKey] ?? activityKey
  const color = MODULE_COLORS[activityKey] ?? 'from-gray-400 to-gray-500'
  const moduleTitle = t({ ru: module.title_ru, tj: module.title_tj }, lang)

  return (
    <div className={`rounded-2xl border-2 transition-all duration-300 ${
      isExpanded
        ? 'border-emerald-200 dark:border-emerald-800 shadow-md bg-white dark:bg-gray-900'
        : isCompleted
          ? 'border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm'
          : 'border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-emerald-100 dark:hover:border-emerald-900'
    }`}>
      {/* Header */}
      <button
        onClick={onToggle}
        disabled={!courseStarted}
        className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-all duration-300 rounded-2xl group ${
          courseStarted ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
        }`}
      >
        <span className={`text-xs w-6 h-6 rounded-lg flex items-center justify-center font-bold transition-all duration-300 ${
          isCompleted
            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400'
            : isExpanded
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
        }`}>{isCompleted ? '✓' : index + 1}</span>
        <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center flex-shrink-0 shadow-sm transition-transform duration-300 ${courseStarted && !isCompleted ? 'group-hover:scale-110' : ''}`}>
          <Icon className="h-4 w-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold truncate transition-colors duration-300 ${isExpanded ? 'text-emerald-700 dark:text-emerald-300' : ''}`}>{moduleTitle}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[11px] text-gray-400">{label}</span>
            {module.estimated_minutes > 0 && (
              <span className="text-[11px] text-gray-400 flex items-center gap-0.5">
                <Clock className="h-3 w-3" /> {module.estimated_minutes} мин
              </span>
            )}
          </div>
        </div>
        {isCompleted ? (
          <Badge className="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border-0 rounded-lg text-[10px] font-bold px-2 py-1 shrink-0 flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Выполнено
          </Badge>
        ) : courseStarted ? (
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-300 ${isExpanded ? 'bg-emerald-100 dark:bg-emerald-900/40 rotate-0' : 'bg-gray-100 dark:bg-gray-800'}`}>
            {isExpanded ? <ChevronDown className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}
          </div>
        ) : (
          <Circle className="h-5 w-5 text-gray-200 dark:text-gray-700 flex-shrink-0" />
        )}
      </button>

      {/* Expanded content */}
      {isExpanded && courseStarted && (
        <div className="px-4 pb-4 pt-1 border-t border-emerald-100 dark:border-emerald-900/30">
          <div className="pl-10">
            {/* Text module */}
            {activityKey === 'text' && (
              <div className="space-y-4">
                {module.text_content_ru && (
                  <div
                    className="prose prose-sm dark:prose-invert max-w-none text-sm"
                    dangerouslySetInnerHTML={{ __html: t({ ru: module.text_content_ru, tj: module.text_content_tj }, lang) }}
                  />
                )}
                {!isCompleted && (
                  <Button
                    size="sm"
                    className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white h-9"
                    onClick={() => onComplete()}
                  >
                    <CheckCircle className="h-3.5 w-3.5 mr-1.5" /> Прочитано
                  </Button>
                )}
              </div>
            )}

            {/* Video module */}
            {activityKey === 'video' && (
              <div className="space-y-4">
                {module.content_id ? (
                  <VideoModuleContent
                    moduleId={module.id}
                    contentId={module.content_id}
                    minWatchPercent={module.min_watch_percent}
                    isCompleted={isCompleted}
                    onComplete={onComplete}
                  />
                ) : (
                  <p className="text-sm text-gray-400">Видео не загружено</p>
                )}
                {!isCompleted && canManualCompleteModule(module) && (
                  <Button
                    size="sm"
                    className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white h-9"
                    onClick={() => onComplete()}
                  >
                    <CheckCircle className="h-3.5 w-3.5 mr-1.5" /> Просмотрено
                  </Button>
                )}
              </div>
            )}

            {/* File module */}
            {activityKey === 'file' && (
              <div className="space-y-4">
                {module.content_id ? (
                  <FileModuleContent contentId={module.content_id} title={moduleTitle} />
                ) : (
                  <p className="text-sm text-gray-400">Файл не загружен</p>
                )}
                {!isCompleted && (
                  <Button
                    size="sm"
                    className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white h-9"
                    onClick={() => onComplete()}
                  >
                    <CheckCircle className="h-3.5 w-3.5 mr-1.5" /> Изучено
                  </Button>
                )}
              </div>
            )}

            {/* Quiz module */}
            {activityKey === 'quiz' && (() => {
              const quizId = getLinkedId(module, 'quiz_id')
              return quizId ? (
                <QuizModuleContent
                  contentId={quizId}
                  lang={lang}
                  onProgressSync={onProgressSync}
                />
              ) : (
                <p className="text-sm text-gray-400">Тест не настроен</p>
              )
            })()}

            {/* Survey module */}
            {activityKey === 'survey' && (() => {
              const surveyId = getLinkedId(module, 'survey_id')
              return surveyId ? (
                <SurveyModuleContent contentId={surveyId} lang={lang} onComplete={onComplete} />
              ) : (
                <p className="text-sm text-gray-400">Опрос не настроен</p>
              )
            })()}

            {/* Assignment module */}
            {activityKey === 'assignment' && (() => {
              const assignId = getLinkedId(module, 'assignment_id')
              return assignId ? (
                <AssignmentModuleContent contentId={assignId} onComplete={onComplete} />
              ) : (
                <p className="text-sm text-gray-400">Задание не настроено</p>
              )
            })()}

            {/* SCORM */}
            {activityKey === 'scorm' && (
              module.content_id ? (
                <ScormModuleContent
                  moduleId={module.id}
                  contentId={module.content_id}
                  completionType={module.completion_type}
                  passScore={module.pass_score}
                  onComplete={onComplete}
                />
              ) : (
                <p className="text-sm text-gray-400">SCORM-пакет не загружен</p>
              )
            )}

            {/* H5P */}
            {activityKey === 'h5p' && (
              module.content_id ? (
                <ScormModuleContent
                  moduleId={module.id}
                  contentId={module.content_id}
                  completionType={module.completion_type}
                  passScore={module.pass_score}
                  onComplete={onComplete}
                />
              ) : (
                <p className="text-sm text-gray-400">H5P-пакет не загружен</p>
              )
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const courseId = Number(id)
  const { lang } = useLang()
  const qc = useQueryClient()
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const { data: course, isLoading } = useCourse(courseId)
  const { data: courseProgress, refetch: refetchProgress } = useCourseProgress(courseId, !!course && course.status === 'published')

  const [expandedModule, setExpandedModule] = useState<number | null>(null)
  const [manualStart, setManualStart] = useState(false)
  const courseStarted = manualStart || (!!courseProgress && courseProgress.status !== 'not_started')

  const { data: modulesProgress } = useQuery({
    queryKey: ['modulesProgress', courseId],
    queryFn: () => coursesApi.getModulesProgress(courseId),
    enabled: !!courseProgress,
  })

  const refreshProgressState = useCallback(() => {
    qc.invalidateQueries({ queryKey: ['modulesProgress', courseId] })
    qc.invalidateQueries({ queryKey: ['courseProgress', courseId] })
    qc.invalidateQueries({ queryKey: ['gamification', 'me'] })
    qc.invalidateQueries({ queryKey: ['notifications'] })
    qc.invalidateQueries({ queryKey: ['notifications-count'] })
    qc.invalidateQueries({ queryKey: ['my-certificates'] })
    refetchProgress()
  }, [courseId, qc, refetchProgress])

  const completeMutation = useMutation({
    mutationFn: ({
      moduleId,
      options,
    }: {
      moduleId: number
      options?: CompleteModuleOptions
    }) => coursesApi.completeModule(moduleId, {
      score: options?.score,
      passed: options?.passed,
      completion_source: options?.completion_source,
    }),
    onSuccess: (_, variables) => {
      refreshProgressState()
      const successMessage = variables.options?.successMessage
      if (successMessage !== null) {
        toast.success(successMessage ?? 'Модуль завершён')
      }
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail ?? 'Ошибка при отметке модуля')
    },
  })

  const handleStartCourse = useCallback(async () => {
    setManualStart(true)
    if (course?.modules) {
      const sorted = [...course.modules].sort((a, b) => a.sort_order - b.sort_order)
      if (sorted.length > 0) {
        setExpandedModule(sorted[0].id)
        try {
          await coursesApi.startModule(sorted[0].id)
          refetchProgress()
        } catch { /* ignore */ }
      }
    }
  }, [course, refetchProgress])

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
      </div>
    )
  }

  if (!course) return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-20 h-20 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mb-4">
        <BookOpen className="h-10 w-10 text-gray-300 dark:text-gray-600" />
      </div>
      <p className="font-semibold text-gray-500">Курс не найден</p>
    </div>
  )
  if (course.status !== 'published') return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-20 h-20 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mb-4">
        <BookOpen className="h-10 w-10 text-gray-300 dark:text-gray-600" />
      </div>
      <p className="font-semibold text-gray-500">Курс недоступен</p>
    </div>
  )

  const title = t({ ru: course.title_ru, tj: course.title_tj }, lang)
  const description = t({ ru: course.description_ru ?? '', tj: course.description_tj }, lang)

  const progressMap = new Map<number, { status: string; progress_percent: number }>()
  modulesProgress?.forEach(p => progressMap.set(p.course_module_id, p))

  const sortedModules = course.modules ? [...course.modules].sort((a, b) => a.sort_order - b.sort_order) : []
  const completedCount = sortedModules.filter(m => progressMap.get(m.id)?.status === 'completed').length
  const totalCount = sortedModules.length
  const progressPercent = courseProgress?.progress_percent ?? (totalCount > 0 ? (completedCount / totalCount) * 100 : 0)
  const isFinished = courseProgress?.status === 'completed'

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      {/* Back link */}
      <div className={`transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}>
        <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-emerald-600 transition-colors group">
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" /> Назад к курсам
        </Link>
      </div>

      {/* Course header */}
      <div className={`transition-all duration-600 delay-75 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="rounded-2xl overflow-hidden border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg">
          {/* Cover */}
          {course.cover_url ? (
            <div className="relative w-full h-52 bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-950/30 dark:to-teal-950/30 overflow-hidden">
              <img src={course.cover_url} alt={title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
              {isFinished && (
                <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-emerald-500/90 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-md">
                  <Trophy className="h-3.5 w-3.5" /> Завершён
                </div>
              )}
            </div>
          ) : (
            <div className="relative w-full h-36 bg-gradient-to-br from-emerald-500 via-green-500 to-teal-500 overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
              <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <GraduationCap className="h-8 w-8 text-white" />
                </div>
              </div>
              {isFinished && (
                <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-white/20 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-xl">
                  <Trophy className="h-3.5 w-3.5" /> Завершён
                </div>
              )}
            </div>
          )}

          <div className="p-6 space-y-4">
            <div>
              <h1 className="text-xl font-bold">{title}</h1>
              {description && <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">{description}</p>}
            </div>

            {/* Stats pills */}
            <div className="flex items-center gap-2 flex-wrap">
              {(course.estimated_minutes || course.duration_minutes) ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                  <Clock className="h-3.5 w-3.5" />
                  {course.estimated_minutes || course.duration_minutes} мин
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                <Layers className="h-3.5 w-3.5" />
                {totalCount} модулей
              </span>
              {completedCount > 0 && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle className="h-3.5 w-3.5" />
                  {completedCount} выполнено
                </span>
              )}
            </div>

            {/* Progress or Start */}
            {courseStarted || isFinished ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Прогресс</span>
                  <span className={`font-bold tabular-nums ${isFinished ? 'text-emerald-600' : 'text-gray-700 dark:text-gray-200'}`}>
                    {Math.round(progressPercent)}%
                  </span>
                </div>
                <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ease-out ${
                      isFinished
                        ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                        : 'bg-gradient-to-r from-emerald-500 to-green-500'
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                {isFinished && (
                  <div className="flex items-center gap-2 pt-1 animate-in fade-in duration-500">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Поздравляем! Курс завершён!</span>
                  </div>
                )}
              </div>
            ) : (
              <Button
                onClick={handleStartCourse}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl h-12 text-base font-semibold shadow-lg shadow-emerald-200/50 dark:shadow-emerald-900/30 hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 gap-2"
              >
                <Play className="h-5 w-5" /> Начать курс
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Module list */}
      <div className={`space-y-3 transition-all duration-600 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="flex items-center gap-2 px-1">
          <Target className="h-4 w-4 text-emerald-500" />
          <h2 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
            Содержание курса
          </h2>
          <span className="text-xs text-gray-400 ml-auto">{completedCount}/{totalCount}</span>
        </div>

        {sortedModules.length > 0 ? (
          <div className="space-y-2">
            {sortedModules.map((module, idx) => {
              const mp = progressMap.get(module.id)
              const isCompleted = mp?.status === 'completed'

              return (
                <div
                  key={module.id}
                  className="animate-in fade-in slide-in-from-bottom-1"
                  style={{ animationDelay: `${idx * 40}ms`, animationFillMode: 'both' }}
                >
                  <ModuleItem
                    module={module}
                    index={idx}
                    isCompleted={isCompleted}
                    isExpanded={expandedModule === module.id}
                    onToggle={() => setExpandedModule(expandedModule === module.id ? null : module.id)}
                    onComplete={(options) => completeMutation.mutate({ moduleId: module.id, options })}
                    onProgressSync={refreshProgressState}
                    lang={lang}
                    courseStarted={courseStarted || isFinished}
                  />
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 animate-in fade-in duration-500">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center mb-3">
              <BookOpen className="h-8 w-8 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="text-sm text-gray-400">Модули ещё не добавлены</p>
          </div>
        )}
      </div>
    </div>
  )
}
