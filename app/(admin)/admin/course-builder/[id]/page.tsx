'use client'

import { use, useState, useEffect, useCallback, useRef, useDeferredValue } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useWizardState, useStepData, useSaveStep, usePublishDraft, useCoursePreview } from '@/lib/hooks/useCourseBuilder'
import { useActivityTypes } from '@/lib/hooks/useActivityTypes'
import { useContentBank } from '@/lib/hooks/useContentBank'
import { useRoles } from '@/lib/hooks/useRoles'
import { useStores } from '@/lib/hooks/useStores'
import { contentBankApi } from '@/lib/api/content-bank'
import { ActivityTypeRead, WizardStep, BasicInfoData, ModuleStructureItem } from '@/lib/types/course-builder'
import { ContentBankListItem } from '@/lib/types/content-bank'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Hammer, ArrowLeft, ArrowRight, Save, Send, CheckCircle, Circle,
  FileText, Layers, BookOpen, Target, Users, Eye,
  Video, FileQuestion, ClipboardList, Type, File, Package, Music,
  Trash2, GripVertical, ChevronUp, ChevronDown, Plus, Search,
  Image, Link as LinkIcon, AlertTriangle, Check, Loader2,
  Sparkles, Award, Bell, Globe, Lock, Rocket, ChevronRight, Clock3, Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

/* ── Animated helpers ── */
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div className={cn('transition-all duration-500', show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4', className)}>
      {children}
    </div>
  )
}

/* ── Steps config ── */
const STEPS: { key: WizardStep; label: string; icon: React.ElementType; color: string; gradient: string }[] = [
  { key: 'basic_info',  label: 'Информация', icon: FileText,    color: 'text-blue-600',    gradient: 'from-blue-500 to-indigo-500' },
  { key: 'structure',   label: 'Структура',   icon: Layers,     color: 'text-violet-600',  gradient: 'from-violet-500 to-purple-500' },
  { key: 'content',     label: 'Контент',     icon: BookOpen,    color: 'text-emerald-600', gradient: 'from-emerald-500 to-green-500' },
  { key: 'completion',  label: 'Завершение',  icon: CheckCircle, color: 'text-amber-600',   gradient: 'from-amber-500 to-orange-500' },
  { key: 'targeting',   label: 'Таргетинг',   icon: Target,      color: 'text-rose-600',    gradient: 'from-rose-500 to-pink-500' },
  { key: 'assignment',  label: 'Назначение',  icon: Users,       color: 'text-sky-600',     gradient: 'from-sky-500 to-cyan-500' },
  { key: 'preview',     label: 'Обзор',       icon: Eye,         color: 'text-green-600',   gradient: 'from-green-500 to-teal-500' },
]

type ModuleTypeOption = {
  value: string
  label: string
  icon: React.ElementType
  color: string
  bg: string
  gradient: string
}

const LEGACY_MODULE_TYPES: ModuleTypeOption[] = [
  { value: 'text',       label: 'Текст',    icon: Type,          color: 'text-blue-500',   bg: 'bg-blue-50 dark:bg-blue-900/20',     gradient: 'from-blue-500 to-indigo-500' },
  { value: 'video',      label: 'Видео',    icon: Video,         color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20', gradient: 'from-purple-500 to-violet-500' },
  { value: 'scorm',      label: 'SCORM',    icon: Package,       color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20', gradient: 'from-orange-500 to-amber-500' },
  { value: 'quiz',       label: 'Тест',     icon: FileQuestion,  color: 'text-green-500',  bg: 'bg-green-50 dark:bg-green-900/20',   gradient: 'from-green-500 to-emerald-500' },
  { value: 'survey',     label: 'Опрос',    icon: ClipboardList, color: 'text-teal-500',   bg: 'bg-teal-50 dark:bg-teal-900/20',     gradient: 'from-teal-500 to-cyan-500' },
  { value: 'assignment', label: 'Задание',  icon: ClipboardList, color: 'text-amber-500',  bg: 'bg-amber-50 dark:bg-amber-900/20',   gradient: 'from-amber-500 to-yellow-500' },
  { value: 'file',       label: 'Файл',     icon: File,          color: 'text-gray-500',   bg: 'bg-gray-50 dark:bg-gray-800',        gradient: 'from-gray-500 to-slate-500' },
  { value: 'h5p',        label: 'H5P',      icon: Package,       color: 'text-pink-500',   bg: 'bg-pink-50 dark:bg-pink-900/20',     gradient: 'from-pink-500 to-rose-500' },
]

const LEGACY_ACTIVITY_TYPES: ActivityTypeRead[] = [
  {
    key: 'text',
    label_ru: 'Текст',
    label_tj: 'Матн',
    kind: 'resource',
    icon_key: 'type',
    legacy_module_type: 'text',
    supports_content_bank: false,
    supports_inline_content: true,
    completion_modes: ['auto', 'manual'],
    builder_content_mode: 'text',
    builder_missing_content_level: 'warning',
    builder_completion_fields: [],
  },
  {
    key: 'video',
    label_ru: 'Видео',
    label_tj: 'Видео',
    kind: 'resource',
    icon_key: 'video',
    legacy_module_type: 'video',
    supports_content_bank: true,
    supports_inline_content: true,
    completion_modes: ['auto', 'manual', 'score'],
    builder_content_mode: 'video_or_content_bank',
    builder_missing_content_level: 'error',
    builder_completion_fields: ['min_watch_percent'],
  },
  {
    key: 'scorm',
    label_ru: 'SCORM',
    label_tj: 'SCORM',
    kind: 'activity',
    icon_key: 'package',
    legacy_module_type: 'scorm',
    supports_content_bank: true,
    supports_inline_content: false,
    completion_modes: ['auto', 'manual', 'score'],
    builder_content_mode: 'content_bank',
    builder_missing_content_level: 'error',
    builder_completion_fields: ['pass_score'],
  },
  {
    key: 'h5p',
    label_ru: 'H5P',
    label_tj: 'H5P',
    kind: 'activity',
    icon_key: 'package',
    legacy_module_type: 'h5p',
    supports_content_bank: true,
    supports_inline_content: false,
    completion_modes: ['auto', 'manual', 'score'],
    builder_content_mode: 'content_bank',
    builder_missing_content_level: 'error',
    builder_completion_fields: ['pass_score'],
  },
  {
    key: 'quiz',
    label_ru: 'Тест',
    label_tj: 'Санҷиш',
    kind: 'activity',
    icon_key: 'file-question',
    legacy_module_type: 'quiz',
    supports_content_bank: false,
    supports_inline_content: true,
    completion_modes: ['auto', 'score'],
    builder_content_mode: 'inline_quiz_or_content_bank',
    builder_missing_content_level: 'error',
    builder_completion_fields: ['pass_score'],
  },
  {
    key: 'survey',
    label_ru: 'Опрос',
    label_tj: 'Пурсиш',
    kind: 'activity',
    icon_key: 'clipboard-list',
    legacy_module_type: 'survey',
    supports_content_bank: false,
    supports_inline_content: true,
    completion_modes: ['auto'],
    builder_content_mode: 'inline_survey',
    builder_missing_content_level: 'error',
    builder_completion_fields: [],
  },
  {
    key: 'assignment',
    label_ru: 'Задание',
    label_tj: 'Супориш',
    kind: 'activity',
    icon_key: 'clipboard-check',
    legacy_module_type: 'assignment',
    supports_content_bank: false,
    supports_inline_content: true,
    completion_modes: ['auto', 'manual', 'score'],
    builder_content_mode: 'none',
    builder_missing_content_level: 'none',
    builder_completion_fields: [],
  },
  {
    key: 'file',
    label_ru: 'Файл',
    label_tj: 'Файл',
    kind: 'resource',
    icon_key: 'file',
    legacy_module_type: 'file',
    supports_content_bank: true,
    supports_inline_content: false,
    completion_modes: ['auto', 'manual'],
    builder_content_mode: 'content_bank',
    builder_missing_content_level: 'error',
    builder_completion_fields: [],
  },
]

const DEFAULT_MODULE_TYPE_INFO = LEGACY_MODULE_TYPES[0]
const MODULE_TYPE_STYLE_MAP = Object.fromEntries(
  LEGACY_MODULE_TYPES.map(type => [
    type.value,
    { color: type.color, bg: type.bg, gradient: type.gradient },
  ]),
) as Record<string, Pick<ModuleTypeOption, 'color' | 'bg' | 'gradient'>>

const MODULE_ICON_MAP: Record<string, React.ElementType> = {
  type: Type,
  video: Video,
  package: Package,
  file: File,
  'file-question': FileQuestion,
  'clipboard-list': ClipboardList,
  'clipboard-check': ClipboardList,
}

const UPLOAD_ACCEPT_MAP: Record<string, string> = {
  scorm: '.zip',
  h5p: '.h5p,.zip',
  video: 'video/*',
}

function buildModuleTypeOptions(activityTypes?: ActivityTypeRead[]): ModuleTypeOption[] {
  if (!activityTypes || activityTypes.length === 0) return LEGACY_MODULE_TYPES

  return activityTypes.map(activityType => {
    const styleKey = activityType.key === 'assignment'
      ? 'assignment'
      : activityType.legacy_module_type ?? activityType.key
    const style = MODULE_TYPE_STYLE_MAP[styleKey] ?? MODULE_TYPE_STYLE_MAP[DEFAULT_MODULE_TYPE_INFO.value]

    return {
      value: activityType.key,
      label: activityType.label_ru,
      icon: MODULE_ICON_MAP[activityType.icon_key] ?? DEFAULT_MODULE_TYPE_INFO.icon,
      color: style.color,
      bg: style.bg,
      gradient: style.gradient,
    }
  })
}

function getModuleTypeInfo(type: string, moduleTypes: ModuleTypeOption[] = LEGACY_MODULE_TYPES) {
  return (
    moduleTypes.find(moduleType => moduleType.value === type)
    ?? LEGACY_MODULE_TYPES.find(moduleType => moduleType.value === type)
    ?? DEFAULT_MODULE_TYPE_INFO
  )
}

function getActivityTypeMeta(type: string, activityTypes?: ActivityTypeRead[]): ActivityTypeRead {
  const availableActivityTypes = activityTypes && activityTypes.length > 0
    ? activityTypes
    : LEGACY_ACTIVITY_TYPES

  return (
    availableActivityTypes.find(activityType => activityType.key === type)
    ?? LEGACY_ACTIVITY_TYPES.find(activityType => activityType.key === type)
    ?? LEGACY_ACTIVITY_TYPES[0]
  )
}

function isBuilderContentConfigured(
  activityType: ActivityTypeRead,
  content: Record<string, any> | null | undefined,
): boolean {
  const config = content ?? null
  switch (activityType.builder_content_mode) {
    case 'none':
      return true
    case 'text':
      return Boolean(config?.text_content_ru?.trim())
    case 'video_or_content_bank':
      return Boolean(config?.video_url?.trim() || config?.content_id)
    case 'inline_quiz_or_content_bank':
      return Boolean(config?.content_id || hasInlineQuestions(config?.inline_quiz?.questions))
    case 'inline_survey':
      return hasInlineQuestions(config?.inline_survey?.questions)
    case 'content_bank':
      return Boolean(config?.content_id)
    default:
      return true
  }
}

function getBuilderContentValidationMessage(
  activityType: ActivityTypeRead,
  moduleTitle: string,
  moduleIndex: number,
): string | null {
  const moduleName = moduleTitle || `Модуль ${moduleIndex}`
  switch (activityType.builder_content_mode) {
    case 'text':
      return `«${moduleName}»: добавьте текст (RU)`
    case 'video_or_content_bank':
      return `«${moduleName}»: укажите URL видео или выберите из контент-банка`
    case 'inline_quiz_or_content_bank':
      return `«${moduleName}»: добавьте хотя бы один вопрос теста`
    case 'inline_survey':
      return `«${moduleName}»: добавьте хотя бы один вопрос опроса`
    case 'content_bank':
      return `«${moduleName}»: загрузите файл или выберите контент из банка`
    default:
      return null
  }
}

function getUploadAccept(moduleType: string): string {
  return UPLOAD_ACCEPT_MAP[moduleType] ?? '*'
}

function normalizeModule(module: ModuleStructureItem | Record<string, any>): ModuleStructureItem {
  const activityKey = typeof module?.activity_key === 'string' && module.activity_key
    ? module.activity_key
    : typeof module?.module_type === 'string' && module.module_type
      ? module.module_type
      : 'text'

  return {
    id: typeof module?.id === 'number' ? module.id : undefined,
    temp_id: typeof module?.temp_id === 'string' ? module.temp_id : undefined,
    title_ru: typeof module?.title_ru === 'string' ? module.title_ru : '',
    title_tj: typeof module?.title_tj === 'string' ? module.title_tj : '',
    activity_key: activityKey,
    module_type: typeof module?.module_type === 'string' && module.module_type ? module.module_type : activityKey,
    sort_order: typeof module?.sort_order === 'number' ? module.sort_order : 0,
    estimated_minutes: typeof module?.estimated_minutes === 'number' ? module.estimated_minutes : 0,
  }
}

function normalizeModules(modules: ModuleStructureItem[] | Record<string, any>[] | undefined): ModuleStructureItem[] {
  return Array.isArray(modules) ? modules.map(module => normalizeModule(module)) : []
}

function normalizeStepPayload(data: Record<string, any> | undefined): Record<string, any> {
  if (!data || typeof data !== 'object') return {}
  if (Array.isArray(data.modules)) {
    return { ...data, modules: normalizeModules(data.modules) }
  }
  return data
}

const CONTENT_TYPE_ICONS: Record<string, React.ElementType> = {
  video: Video, audio: Music, pdf: FileText, image: Image,
  scorm_12: Package, h5p: Package, document: FileText, other: File,
}

const FILE_MODULE_TYPES = new Set(['video', 'scorm', 'h5p', 'file'])
const CONTENT_TYPE_MAP: Record<string, string> = {
  video: 'video',
  scorm: 'scorm_12',
  h5p: 'h5p',
  file: 'other',
}

type InlineOption = { text_ru: string; text_tj: string; is_correct?: boolean }
type InlineQuestion = {
  question_ru: string
  question_tj: string
  question_type: string
  is_required?: boolean
  points?: number
  correct_answer?: string
  options: InlineOption[]
}

const QUIZ_QUESTION_TYPE_LABELS: Record<string, string> = {
  single_choice: 'Один ответ',
  multiple_choice: 'Несколько ответов',
  true_false: 'Да / Нет',
  text_input: 'Текстовый ответ',
}

const SURVEY_QUESTION_TYPE_LABELS: Record<string, string> = {
  single_choice: 'Один ответ',
  multiple_choice: 'Несколько ответов',
  true_false: 'Да / Нет',
  text_input: 'Короткий текст',
  text_area: 'Развёрнутый ответ',
  scale: 'Шкала',
  rating: 'Оценка',
}

const COMPLETION_MODE_LABELS: Record<string, string> = {
  auto: 'Авто',
  manual: 'Вручную',
  score: 'По баллу',
}

const EMPTY_INLINE_QUESTION: InlineQuestion = {
  question_ru: '',
  question_tj: '',
  question_type: 'single_choice',
  is_required: true,
  points: 1,
  correct_answer: '',
  options: [{ text_ru: '', text_tj: '', is_correct: true }, { text_ru: '', text_tj: '', is_correct: false }],
}

function createInlineQuestion(
  questionType: string = 'single_choice',
  overrides: Partial<InlineQuestion> = {},
): InlineQuestion {
  const needsOptions = ['single_choice', 'multiple_choice', 'true_false'].includes(questionType)
  const defaultOptions = questionType === 'true_false'
    ? [
        { text_ru: 'Да', text_tj: 'Ҳа', is_correct: true },
        { text_ru: 'Нет', text_tj: 'Не', is_correct: false },
      ]
    : needsOptions
      ? [
          { text_ru: '', text_tj: '', is_correct: true },
          { text_ru: '', text_tj: '', is_correct: false },
        ]
      : []

  return {
    ...EMPTY_INLINE_QUESTION,
    question_type: questionType,
    ...overrides,
    options: overrides.options ?? defaultOptions,
  }
}

function hasInlineQuestions(questions: InlineQuestion[] | undefined): boolean {
  return Array.isArray(questions) && questions.some(question => question.question_ru?.trim())
}

function InlineQuestionEditor({
  question,
  index,
  onChange,
  onRemove,
  isSurvey,
}: {
  question: InlineQuestion
  index: number
  onChange: (question: InlineQuestion) => void
  onRemove: () => void
  isSurvey?: boolean
}) {
  const hasOptions = ['single_choice', 'multiple_choice', 'true_false'].includes(question.question_type)
  const typeLabels = isSurvey ? SURVEY_QUESTION_TYPE_LABELS : QUIZ_QUESTION_TYPE_LABELS

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900/60">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className={cn(
            'flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white',
            isSurvey ? 'bg-teal-500' : 'bg-emerald-500',
          )}>
            {index + 1}
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Вопрос</span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={question.question_type}
            onChange={event => {
              const nextType = event.target.value
              const nextQuestion: InlineQuestion = { ...question, question_type: nextType }
              if (nextType === 'true_false') {
                nextQuestion.options = [
                  { text_ru: 'Да', text_tj: 'Ҳа', is_correct: true },
                  { text_ru: 'Нет', text_tj: 'Не', is_correct: false },
                ]
              } else if (['text_input', 'text_area', 'scale', 'rating'].includes(nextType)) {
                nextQuestion.options = []
              } else if (question.options.length < 2) {
                nextQuestion.options = [
                  { text_ru: '', text_tj: '', is_correct: true },
                  { text_ru: '', text_tj: '', is_correct: false },
                ]
              }
              if (nextType !== 'text_input') {
                nextQuestion.correct_answer = ''
              }
              onChange(nextQuestion)
            }}
            className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-900"
          >
            {Object.entries(typeLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={onRemove}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <FormField label="Текст вопроса" required>
          <Input
            value={question.question_ru}
            onChange={event => onChange({ ...question, question_ru: event.target.value, question_tj: event.target.value })}
            placeholder="Введите формулировку вопроса"
            className="rounded-xl"
          />
        </FormField>

        {isSurvey ? (
          <label className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
            <input
              type="checkbox"
              checked={question.is_required !== false}
              onChange={event => onChange({ ...question, is_required: event.target.checked })}
              className="h-4 w-4 rounded border-gray-300"
            />
            <span>Обязательный вопрос</span>
          </label>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Баллы за вопрос">
              <Input
                type="number"
                min={1}
                max={100}
                value={question.points ?? 1}
                onChange={event => onChange({ ...question, points: Number(event.target.value) || 1 })}
                className="rounded-xl"
              />
            </FormField>
            {question.question_type === 'text_input' && (
              <FormField label="Правильный ответ">
                <Input
                  value={question.correct_answer ?? ''}
                  onChange={event => onChange({ ...question, correct_answer: event.target.value })}
                  placeholder="Например: 42"
                  className="rounded-xl"
                />
              </FormField>
            )}
          </div>
        )}

        {hasOptions && (
          <div className="space-y-2.5">
            {question.options.map((option, optionIndex) => (
              <div key={optionIndex} className="flex items-center gap-3">
                {isSurvey ? (
                  <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                    {optionIndex + 1}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const nextOptions = question.options.map((item, idx) => ({
                        ...item,
                        is_correct: question.question_type === 'multiple_choice'
                          ? (idx === optionIndex ? !item.is_correct : item.is_correct)
                          : idx === optionIndex,
                      }))
                      onChange({ ...question, options: nextOptions })
                    }}
                    className={cn(
                      'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                      option.is_correct
                        ? 'border-emerald-500 bg-emerald-500'
                        : 'border-gray-300 dark:border-gray-600',
                    )}
                  >
                    {option.is_correct && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
                  </button>
                )}

                <Input
                  value={option.text_ru}
                  onChange={event => {
                    const nextOptions = [...question.options]
                    nextOptions[optionIndex] = {
                      ...nextOptions[optionIndex],
                      text_ru: event.target.value,
                      text_tj: event.target.value,
                    }
                    onChange({ ...question, options: nextOptions })
                  }}
                  placeholder={`Вариант ${optionIndex + 1}`}
                  className="rounded-xl"
                />

                {question.options.length > 2 && question.question_type !== 'true_false' && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...question, options: question.options.filter((_, idx) => idx !== optionIndex) })}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-300 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}

            {question.question_type !== 'true_false' && (
              <button
                type="button"
                onClick={() => onChange({
                  ...question,
                  options: [...question.options, { text_ru: '', text_tj: '', is_correct: false }],
                })}
                className={cn(
                  'flex items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-xs font-semibold transition-colors',
                  isSurvey
                    ? 'border-teal-300 text-teal-600 hover:bg-teal-50 dark:border-teal-800 dark:text-teal-400 dark:hover:bg-teal-950/20'
                    : 'border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/20',
                )}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                Добавить вариант
              </button>
            )}

            {!isSurvey && (
              <p className="text-[11px] text-gray-400">Отметьте правильный вариант или несколько правильных вариантов.</p>
            )}
          </div>
        )}

        {(question.question_type === 'scale' || question.question_type === 'rating') && (
          <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500 dark:bg-gray-800/70 dark:text-gray-300">
            Для этого вопроса на learner-витрине будет показана шкала от 1 до 5.
          </div>
        )}
      </div>
    </div>
  )
}

function validateStep(
  step: WizardStep,
  data: Record<string, any>,
  structureModules: ModuleStructureItem[],
  activityTypes?: ActivityTypeRead[],
): string[] {
  const errors: string[] = []
  switch (step) {
    case 'basic_info': {
      if (!data.title_ru?.trim()) errors.push('Заполните название курса (RU)')
      if (!data.title_tj?.trim()) errors.push('Заполните название курса (TJ)')
      break
    }
    case 'structure': {
      const modules: ModuleStructureItem[] = data.modules ?? []
      if (modules.length === 0) {
        errors.push('Добавьте хотя бы один модуль')
      } else {
        modules.forEach((mod, idx) => {
          if (!mod.title_ru?.trim()) errors.push(`Модуль ${idx + 1}: заполните название (RU)`)
        })
      }
      break
    }
    case 'content': {
      const contents: Record<string, any>[] = data.modules_content ?? []
      structureModules.forEach((mod, idx) => {
        const moduleType = mod.activity_key ?? mod.module_type
        const activityType = getActivityTypeMeta(moduleType, activityTypes)
        const key = mod.id?.toString() ?? mod.temp_id ?? `idx-${idx}`
        const content = contents.find(c => (c.module_id?.toString() ?? c.temp_id) === key)
        if (
          activityType.builder_missing_content_level === 'error'
          && !isBuilderContentConfigured(activityType, content)
        ) {
          const message = getBuilderContentValidationMessage(
            activityType,
            mod.title_ru || `Модуль ${idx + 1}`,
            idx + 1,
          )
          if (message) errors.push(message)
        }
      })
      break
    }
    case 'targeting': {
      if (!data.is_public) {
        const roles: number[] = (() => { try { const v = data.target_roles; if (Array.isArray(v)) return v; if (typeof v === 'string') return JSON.parse(v); return [] } catch { return [] } })()
        const stores: number[] = (() => { try { const v = data.target_stores; if (Array.isArray(v)) return v; if (typeof v === 'string') return JSON.parse(v); return [] } catch { return [] } })()
        if (roles.length === 0 && stores.length === 0) errors.push('Включите "Публичный курс" или выберите хотя бы одну роль/магазин')
      }
      break
    }
  }
  return errors
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/* ── Section wrapper ── */
function StepSection({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-bold text-lg text-gray-800 dark:text-white">{title}</h2>
        <p className="text-sm text-gray-400 mt-0.5">{description}</p>
      </div>
      {children}
    </div>
  )
}

/* ── Form field wrapper ── */
function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  )
}

export default function CourseBuilderWizardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idStr } = use(params)
  const draftId = Number(idStr)
  const router = useRouter()

  const { data: wizardState, isLoading: stateLoading } = useWizardState(draftId)
  const { data: activityTypes } = useActivityTypes()
  const [currentStep, setCurrentStep] = useState<WizardStep>('basic_info')
  const [stepData, setStepData] = useState<Record<string, any>>({})
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  const { data: stepResult } = useStepData(draftId, currentStep)
  const { data: preview } = useCoursePreview(draftId)
  const saveMut = useSaveStep()
  const publishMut = usePublishDraft()

  const { data: structureResult } = useStepData(draftId, 'structure')
  const moduleTypes = buildModuleTypeOptions(activityTypes)
  const structureModules: ModuleStructureItem[] = normalizeModules(structureResult?.data?.modules)
  const normalizedPreview = preview
    ? { ...preview, modules: normalizeModules(preview.modules) }
    : preview

  useEffect(() => {
    if (wizardState) setCurrentStep(wizardState.current_step)
  }, [wizardState])

  useEffect(() => {
    if (stepResult?.data) setStepData(normalizeStepPayload(stepResult.data))
    setValidationErrors([])
  }, [stepResult, currentStep])

  const setField = (key: string, value: any) => setStepData(prev => ({ ...prev, [key]: value }))

  const handleSave = async (autoSave = false) => {
    if (!autoSave) {
      const errors = validateStep(currentStep, stepData, structureModules, activityTypes)
      setValidationErrors(errors)
      if (errors.length > 0) {
        toast.error(errors[0])
        return
      }
    }
    try {
      const result = await saveMut.mutateAsync({ draftId, step: currentStep, data: stepData, autoSave })
      if (!autoSave) {
        toast.success('Шаг сохранён')
        if (result.next_step) setCurrentStep(result.next_step)
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка сохранения')
    }
  }

  const handlePublish = async () => {
    try {
      await publishMut.mutateAsync({ draftId })
      toast.success('Курс опубликован!')
      router.push('/admin/courses')
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка публикации')
    }
  }

  const stepIndex = STEPS.findIndex(s => s.key === currentStep)
  const completedSteps = new Set(wizardState?.completed_steps ?? [])
  const currentStepConfig = STEPS[stepIndex]

  if (stateLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ── Hero Header ── */}
      <FadeIn>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-green-600 to-teal-700 p-6 md:p-8 text-white">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/10 rounded-full blur-xl animate-pulse [animation-delay:1s]" />

          <div className="relative">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 mb-4">
              <button onClick={() => router.push('/admin/course-builder')} className="p-2 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-colors">
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="text-white/50 text-sm">Конструктор</span>
              <ChevronRight className="h-3.5 w-3.5 text-white/30" />
              <span className="text-sm">Черновик #{draftId}</span>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Hammer className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">Конструктор курса</h1>
                  <p className="text-white/60 text-sm">Шаг {stepIndex + 1} из {STEPS.length} · {currentStepConfig?.label}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleSave()}
                  disabled={saveMut.isPending}
                  className="bg-white/10 hover:bg-white/20 border-white/20 text-white rounded-xl"
                >
                  {saveMut.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
                  Сохранить
                </Button>
                {wizardState?.can_publish && (
                  <Button
                    onClick={handlePublish}
                    disabled={publishMut.isPending}
                    className="bg-white text-emerald-700 hover:bg-white/90 rounded-xl shadow-lg shadow-black/10"
                  >
                    {publishMut.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Send className="h-4 w-4 mr-1.5" />}
                    Опубликовать
                  </Button>
                )}
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-6 pt-4 border-t border-white/10">
              <div className="flex items-center gap-1 h-1.5">
                {STEPS.map((step, idx) => (
                  <div
                    key={step.key}
                    className={cn(
                      'h-full rounded-full transition-all duration-500 flex-1',
                      idx < stepIndex ? 'bg-white/60'
                        : idx === stepIndex ? 'bg-white'
                        : 'bg-white/15',
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* ── Step Navigator ── */}
      <FadeIn delay={100}>
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {STEPS.map((step, idx) => {
            const isActive = step.key === currentStep
            const isCompleted = completedSteps.has(step.key)
            const canNavigate = isCompleted || idx <= stepIndex
            const Icon = step.icon
            return (
              <button
                key={step.key}
                onClick={() => {
                  if (canNavigate) setCurrentStep(step.key)
                  else toast.error('Сначала завершите текущий шаг')
                }}
                className={cn(
                  'flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-200',
                  isActive
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 shadow-sm ring-1 ring-emerald-200 dark:ring-emerald-800'
                    : isCompleted
                    ? 'bg-green-50/50 dark:bg-green-900/10 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 cursor-pointer'
                    : canNavigate
                    ? 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer'
                    : 'text-gray-300 dark:text-gray-600 cursor-not-allowed opacity-60',
                )}
              >
                {isCompleted && !isActive ? (
                  <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                ) : (
                  <span className={cn(
                    'w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold',
                    isActive ? 'bg-emerald-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400',
                  )}>
                    {idx + 1}
                  </span>
                )}
                <span className="hidden sm:inline">{step.label}</span>
              </button>
            )
          })}
        </div>
      </FadeIn>

      {/* ── Step Content ── */}
      <FadeIn delay={200}>
        <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
          <div className={cn('h-1.5 bg-gradient-to-r', currentStepConfig?.gradient ?? 'from-emerald-500 to-green-500')} />
          <CardContent className="p-6 md:p-8">
            {currentStep === 'basic_info' && <BasicInfoStep data={stepData} setField={setField} errors={validationErrors} />}
            {currentStep === 'structure' && <StructureStep data={stepData} setField={setField} errors={validationErrors} moduleTypes={moduleTypes} />}
            {currentStep === 'content' && <ContentStep data={stepData} setField={setField} modules={structureModules} errors={validationErrors} moduleTypes={moduleTypes} activityTypes={activityTypes} />}
            {currentStep === 'completion' && <CompletionStep data={stepData} setField={setField} modules={structureModules} moduleTypes={moduleTypes} activityTypes={activityTypes} />}
            {currentStep === 'targeting' && <TargetingStep data={stepData} setField={setField} errors={validationErrors} />}
            {currentStep === 'assignment' && <AssignmentStep data={stepData} setField={setField} />}
            {currentStep === 'preview' && <PreviewStep preview={normalizedPreview} moduleTypes={moduleTypes} />}
          </CardContent>
        </Card>
      </FadeIn>

      {/* ── Validation Errors ── */}
      {validationErrors.length > 0 && (
        <FadeIn delay={0}>
          <div className="p-5 bg-red-50 dark:bg-red-900/20 rounded-2xl border border-red-200 dark:border-red-800">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-4 w-4 text-red-500" />
              </div>
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">Заполните обязательные поля</p>
                <ul className="text-xs text-red-600 dark:text-red-400 list-disc ml-4 mt-2 space-y-1">
                  {validationErrors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </FadeIn>
      )}

      {/* ── Bottom Navigation ── */}
      <FadeIn delay={300}>
        <div className="flex justify-between items-center">
          <Button
            variant="outline"
            disabled={stepIndex <= 0}
            onClick={() => setCurrentStep(STEPS[stepIndex - 1]?.key)}
            className="rounded-xl h-11"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Назад
          </Button>
          {stepIndex < STEPS.length - 1 ? (
            <Button
              onClick={() => handleSave()}
              disabled={saveMut.isPending}
              className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 rounded-xl h-11 shadow-lg shadow-emerald-500/20"
            >
              {saveMut.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : null}
              Сохранить и далее <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          ) : wizardState?.can_publish ? (
            <Button
              onClick={handlePublish}
              disabled={publishMut.isPending}
              className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 rounded-xl h-11 shadow-lg shadow-emerald-500/20"
            >
              {publishMut.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Send className="h-4 w-4 mr-1.5" />}
              Опубликовать курс
            </Button>
          ) : (
            <Button onClick={() => handleSave()} disabled={saveMut.isPending} className="rounded-xl h-11">
              {saveMut.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
              Сохранить
            </Button>
          )}
        </div>
      </FadeIn>
    </div>
  )
}

/* ======================================================================== */
/* STEP 1: Basic Info                                                       */
/* ======================================================================== */
function BasicInfoStep({ data, setField, errors = [] }: { data: Record<string, any>; setField: (k: string, v: any) => void; errors?: string[] }) {
  const hasErr = (field: string) => errors.some(e => e.toLowerCase().includes(field.toLowerCase()))
  return (
    <StepSection title="Базовая информация" description="Основные данные о курсе — названия, описания и обложка">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <FormField label="Название (RU)" required>
          <Input value={data.title_ru ?? ''} onChange={e => setField('title_ru', e.target.value)} placeholder="Введите название курса"
            className={cn('rounded-xl', hasErr('(RU)') && !data.title_ru?.trim() && 'border-red-400 ring-1 ring-red-200')} />
        </FormField>
        <FormField label="Название (TJ)" required>
          <Input value={data.title_tj ?? ''} onChange={e => setField('title_tj', e.target.value)} placeholder="Номи курс"
            className={cn('rounded-xl', hasErr('(TJ)') && !data.title_tj?.trim() && 'border-red-400 ring-1 ring-red-200')} />
        </FormField>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <FormField label="Описание (RU)">
          <Textarea value={data.description_ru ?? ''} onChange={e => setField('description_ru', e.target.value)} rows={3} placeholder="Подробное описание курса" className="rounded-xl" />
        </FormField>
        <FormField label="Описание (TJ)">
          <Textarea value={data.description_tj ?? ''} onChange={e => setField('description_tj', e.target.value)} rows={3} placeholder="Тавсифи курс" className="rounded-xl" />
        </FormField>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <FormField label="Время прохождения (мин.)">
          <Input type="number" min={0} value={data.estimated_minutes ?? 0} onChange={e => setField('estimated_minutes', Number(e.target.value))} className="rounded-xl" />
        </FormField>
        <div className="md:col-span-2">
          <FormField label="URL обложки">
            <Input value={data.cover_url ?? ''} onChange={e => setField('cover_url', e.target.value)} placeholder="https://example.com/cover.jpg" className="rounded-xl" />
          </FormField>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <FormField label="Краткое описание (RU)">
          <Input value={data.short_description_ru ?? ''} onChange={e => setField('short_description_ru', e.target.value)} placeholder="Короткое описание для карточки" className="rounded-xl" />
        </FormField>
        <FormField label="Краткое описание (TJ)">
          <Input value={data.short_description_tj ?? ''} onChange={e => setField('short_description_tj', e.target.value)} placeholder="Тавсифи кутоҳ" className="rounded-xl" />
        </FormField>
      </div>
    </StepSection>
  )
}

/* ======================================================================== */
/* STEP 2: Structure                                                        */
/* ======================================================================== */
function StructureStep({
  data,
  setField,
  errors = [],
  moduleTypes,
}: {
  data: Record<string, any>
  setField: (k: string, v: any) => void
  errors?: string[]
  moduleTypes: ModuleTypeOption[]
}) {
  const modules: ModuleStructureItem[] = normalizeModules(data.modules)
  const [addType, setAddType] = useState<string | null>(null)

  const addModule = (type: string) => {
    const mods = [...modules]
    mods.push({
      temp_id: `new-${Date.now()}`,
      title_ru: '', title_tj: '',
      activity_key: type,
      module_type: type,
      sort_order: mods.length,
      estimated_minutes: type === 'quiz' ? 15 : type === 'video' ? 10 : 5,
    })
    setField('modules', mods)
    setAddType(null)
  }

  const updateModule = (idx: number, field: string, value: any) => {
    const mods = [...modules]
    const nextModule = { ...mods[idx], [field]: value }
    if (field === 'module_type' || field === 'activity_key') {
      nextModule.activity_key = value
      nextModule.module_type = value
    }
    mods[idx] = nextModule
    setField('modules', mods)
  }

  const removeModule = (idx: number) => setField('modules', modules.filter((_, i) => i !== idx))

  const moveModule = (idx: number, dir: 'up' | 'down') => {
    const mods = [...modules]
    const newIdx = dir === 'up' ? idx - 1 : idx + 1
    if (newIdx < 0 || newIdx >= mods.length) return
    ;[mods[idx], mods[newIdx]] = [mods[newIdx], mods[idx]]
    mods.forEach((m, i) => m.sort_order = i)
    setField('modules', mods)
  }

  return (
    <StepSection title="Структура курса" description="Добавьте модули и определите их порядок прохождения">
      {modules.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl p-10 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
            <Layers className="h-8 w-8 text-gray-300" />
          </div>
          <p className="text-gray-500 font-medium">Модулей пока нет</p>
          <p className="text-xs text-gray-400 mt-1">Добавьте первый модуль курса</p>
        </div>
      ) : (
        <div className="space-y-2">
          {modules.map((mod, idx) => {
            const moduleType = mod.activity_key ?? mod.module_type
            const typeInfo = getModuleTypeInfo(moduleType, moduleTypes)
            const TypeIcon = typeInfo.icon
            return (
              <div key={mod.temp_id ?? mod.id ?? idx}
                className="group rounded-2xl border border-gray-200/90 bg-white/95 p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_18px_34px_-24px_rgba(16,185,129,0.45)] dark:border-gray-700 dark:bg-gray-800/60 dark:hover:border-emerald-700"
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col gap-0.5 pt-1">
                    <button onClick={() => moveModule(idx, 'up')} disabled={idx === 0} className="rounded-lg p-1 text-gray-300 transition-colors hover:bg-gray-100 hover:text-gray-500 disabled:opacity-30 dark:hover:bg-gray-800"><ChevronUp className="h-3.5 w-3.5" /></button>
                    <button onClick={() => moveModule(idx, 'down')} disabled={idx === modules.length - 1} className="rounded-lg p-1 text-gray-300 transition-colors hover:bg-gray-100 hover:text-gray-500 disabled:opacity-30 dark:hover:bg-gray-800"><ChevronDown className="h-3.5 w-3.5" /></button>
                  </div>

                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-white to-gray-50 ring-1 ring-gray-200 dark:from-gray-800 dark:to-gray-900 dark:ring-gray-700">
                    <div className={cn('flex h-9 w-9 items-center justify-center rounded-xl shadow-sm', typeInfo.bg)}>
                      <TypeIcon className={cn('h-4.5 w-4.5', typeInfo.color)} />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                        Модуль {idx + 1}
                      </Badge>
                      <div className="h-px flex-1 bg-gradient-to-r from-emerald-200/70 to-transparent dark:from-emerald-800/60" />
                    </div>

                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.1fr)_180px]">
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">Название RU</p>
                        <Input
                          value={mod.title_ru}
                          onChange={e => updateModule(idx, 'title_ru', e.target.value)}
                          placeholder="Например: Введение в продукт"
                          className={cn(
                            'h-12 rounded-2xl border-gray-200 bg-gray-50/70 px-4 text-sm shadow-none transition-all focus-visible:border-emerald-300 focus-visible:bg-white dark:border-gray-700 dark:bg-gray-900/70 dark:focus-visible:bg-gray-950',
                            errors.length > 0 && !mod.title_ru?.trim() && 'border-red-400 ring-1 ring-red-200'
                          )}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">Название TJ</p>
                        <Input
                          value={mod.title_tj}
                          onChange={e => updateModule(idx, 'title_tj', e.target.value)}
                          placeholder="Номи модул"
                          className="h-12 rounded-2xl border-gray-200 bg-gray-50/70 px-4 text-sm shadow-none transition-all focus-visible:border-emerald-300 focus-visible:bg-white dark:border-gray-700 dark:bg-gray-900/70 dark:focus-visible:bg-gray-950"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">Длительность</p>
                        <div className="relative">
                          <Clock3 className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-emerald-500" />
                          <Input
                            type="number"
                            min={0}
                            value={mod.estimated_minutes}
                            onChange={e => updateModule(idx, 'estimated_minutes', Number(e.target.value))}
                            className="h-12 rounded-2xl border-gray-200 bg-gray-50/70 pr-12 pl-10 text-sm shadow-none transition-all focus-visible:border-emerald-300 focus-visible:bg-white dark:border-gray-700 dark:bg-gray-900/70 dark:focus-visible:bg-gray-950"
                          />
                          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs font-medium text-gray-400">мин</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">Тип модуля</p>
                      <Select value={moduleType} onValueChange={value => updateModule(idx, 'activity_key', value)}>
                        <SelectTrigger className="h-12 w-full rounded-2xl border-gray-200 bg-gray-50/70 px-4 text-sm shadow-none transition-all focus-visible:border-emerald-300 focus-visible:bg-white dark:border-gray-700 dark:bg-gray-900/70 dark:focus-visible:bg-gray-950">
                          <SelectValue placeholder="Выберите тип модуля" />
                        </SelectTrigger>
                        <SelectContent className="rounded-2xl border-white/70 bg-white/95 p-2 supports-[backdrop-filter]:bg-white/85 dark:border-white/10 dark:bg-slate-950/92">
                          {moduleTypes.map(t => {
                            const ItemIcon = t.icon
                            return (
                              <SelectItem key={t.value} value={t.value} className="rounded-xl py-2.5 pr-8 pl-2.5">
                                <span className="flex items-center gap-2.5">
                                  <span className={cn('flex h-8 w-8 items-center justify-center rounded-xl', t.bg)}>
                                    <ItemIcon className={cn('h-4 w-4', t.color)} />
                                  </span>
                                  <span className="flex flex-col">
                                    <span className="text-sm font-medium text-gray-800 dark:text-gray-100">{t.label}</span>
                                    <span className="text-[11px] text-gray-400">Тип контента модуля</span>
                                  </span>
                                </span>
                              </SelectItem>
                            )
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <button onClick={() => removeModule(idx)} className="mt-1 rounded-xl p-2 text-gray-300 transition-all hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 lg:opacity-0 lg:group-hover:opacity-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {addType === null ? (
        <Button variant="outline" onClick={() => setAddType('select')} className="w-full border-dashed rounded-xl h-11 border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-700 dark:hover:bg-emerald-900/20">
          <Plus className="h-4 w-4 mr-1.5" /> Добавить модуль
        </Button>
      ) : (
        <div className="border border-gray-200 dark:border-gray-700 rounded-2xl p-5 space-y-4 bg-gray-50/50 dark:bg-gray-900/50">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Выберите тип модуля:</p>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
            {moduleTypes.map(type => {
              const Icon = type.icon
              return (
                <button key={type.value} onClick={() => addModule(type.value)}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', type.bg)}>
                    <Icon className={cn('h-5 w-5', type.color)} />
                  </div>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{type.label}</span>
                </button>
              )
            })}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setAddType(null)} className="text-xs rounded-xl">Отмена</Button>
        </div>
      )}
    </StepSection>
  )
}

/* ======================================================================== */
/* STEP 3: Content                                                          */
/* ======================================================================== */
function ContentStep({
  data,
  setField,
  modules,
  errors = [],
  moduleTypes,
  activityTypes,
}: {
  data: Record<string, any>
  setField: (k: string, v: any) => void
  modules: ModuleStructureItem[]
  errors?: string[]
  moduleTypes: ModuleTypeOption[]
  activityTypes?: ActivityTypeRead[]
}) {
  const queryClient = useQueryClient()
  const [pickerFor, setPickerFor] = useState<number | null>(null)
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)
  const modulesContent: Record<string, any>[] = data.modules_content ?? []

  const getModuleKey = (mod: ModuleStructureItem, idx: number) => mod.id?.toString() ?? mod.temp_id ?? `idx-${idx}`

  const getContentForModule = (mod: ModuleStructureItem, idx: number) => {
    const key = getModuleKey(mod, idx)
    return modulesContent.find(c => (c.module_id?.toString() ?? c.temp_id) === key) ?? null
  }

  const setContentForModule = (mod: ModuleStructureItem, idx: number, update: Record<string, any>) => {
    const key = getModuleKey(mod, idx)
    const existing = [...modulesContent]
    const existingIdx = existing.findIndex(c => (c.module_id?.toString() ?? c.temp_id) === key)
    const entry = { ...(existingIdx >= 0 ? existing[existingIdx] : {}), module_id: mod.id ?? null, temp_id: mod.temp_id ?? null, ...update }
    if (existingIdx >= 0) existing[existingIdx] = entry
    else existing.push(entry)
    setField('modules_content', existing)
  }

  const handleContentSelect = (item: ContentBankListItem) => {
    if (pickerFor === null) return
    const mod = modules[pickerFor]
    if (!mod) return
    setContentForModule(mod, pickerFor, {
      content_id: item.id, content_title: item.title_ru, content_type: item.content_type,
      content_filename: item.original_filename, content_file_size: item.file_size,
    })
    setPickerFor(null)
  }

  const getQuizConfig = (mod: ModuleStructureItem, idx: number, content: Record<string, any> | null) => ({
    title_ru: content?.inline_quiz?.title_ru ?? mod.title_ru ?? `Тест ${idx + 1}`,
    title_tj: content?.inline_quiz?.title_tj ?? mod.title_tj ?? mod.title_ru ?? `Тест ${idx + 1}`,
    description_ru: content?.inline_quiz?.description_ru ?? '',
    description_tj: content?.inline_quiz?.description_tj ?? '',
    passing_score: content?.inline_quiz?.passing_score ?? 70,
    max_attempts: content?.inline_quiz?.max_attempts ?? 3,
    time_limit_minutes: content?.inline_quiz?.time_limit_minutes ?? null,
    randomize_questions: content?.inline_quiz?.randomize_questions ?? true,
    randomize_answers: content?.inline_quiz?.randomize_answers ?? true,
    show_correct_answers: content?.inline_quiz?.show_correct_answers ?? true,
    show_explanations: content?.inline_quiz?.show_explanations ?? true,
    questions: Array.isArray(content?.inline_quiz?.questions) && content.inline_quiz.questions.length > 0
      ? content.inline_quiz.questions
      : [createInlineQuestion()],
  })

  const getSurveyConfig = (mod: ModuleStructureItem, idx: number, content: Record<string, any> | null) => ({
    title_ru: content?.inline_survey?.title_ru ?? mod.title_ru ?? `Опрос ${idx + 1}`,
    title_tj: content?.inline_survey?.title_tj ?? mod.title_tj ?? mod.title_ru ?? `Опрос ${idx + 1}`,
    description_ru: content?.inline_survey?.description_ru ?? '',
    description_tj: content?.inline_survey?.description_tj ?? '',
    is_anonymous: content?.inline_survey?.is_anonymous ?? true,
    allow_multiple_submissions: content?.inline_survey?.allow_multiple_submissions ?? false,
    show_results: content?.inline_survey?.show_results ?? false,
    questions: Array.isArray(content?.inline_survey?.questions) && content.inline_survey.questions.length > 0
      ? content.inline_survey.questions
      : [createInlineQuestion('text_input', { options: [] })],
  })

  const updateQuizConfig = (mod: ModuleStructureItem, idx: number, content: Record<string, any> | null, update: Record<string, any>) => {
    setContentForModule(mod, idx, {
      inline_quiz: {
        ...getQuizConfig(mod, idx, content),
        ...update,
        title_ru: mod.title_ru || update.title_ru || getQuizConfig(mod, idx, content).title_ru,
        title_tj: mod.title_tj || mod.title_ru || update.title_tj || getQuizConfig(mod, idx, content).title_tj,
      },
    })
  }

  const updateSurveyConfig = (mod: ModuleStructureItem, idx: number, content: Record<string, any> | null, update: Record<string, any>) => {
    setContentForModule(mod, idx, {
      inline_survey: {
        ...getSurveyConfig(mod, idx, content),
        ...update,
        title_ru: mod.title_ru || update.title_ru || getSurveyConfig(mod, idx, content).title_ru,
        title_tj: mod.title_tj || mod.title_ru || update.title_tj || getSurveyConfig(mod, idx, content).title_tj,
      },
    })
  }

  const handleUpload = async (mod: ModuleStructureItem, idx: number, file?: File | null) => {
    if (!file) return

    const moduleKey = getModuleKey(mod, idx)
    const moduleType = mod.activity_key ?? mod.module_type
    setUploadingKey(moduleKey)

    try {
      const uploaded = await contentBankApi.upload(file, {
        title_ru: mod.title_ru || file.name,
        title_tj: mod.title_tj || mod.title_ru || file.name,
        content_type: CONTENT_TYPE_MAP[moduleType] ?? 'other',
      })

      setContentForModule(mod, idx, {
        content_id: uploaded.id,
        content_title: uploaded.title_ru,
        content_type: uploaded.content_type,
        content_filename: uploaded.original_filename,
        content_file_size: uploaded.file_size,
      })
      queryClient.invalidateQueries({ queryKey: ['content-bank'] })
      toast.success('Файл загружен и привязан к модулю')
    } catch (error: any) {
      toast.error(error?.response?.data?.detail ?? 'Не удалось загрузить файл')
    } finally {
      setUploadingKey(null)
    }
  }

  if (modules.length === 0) {
    return (
      <StepSection title="Контент модулей" description="Привяжите контент к каждому модулю">
        <div className="border-2 border-dashed border-amber-200 dark:border-amber-800 rounded-2xl p-10 text-center bg-amber-50/30 dark:bg-amber-900/10">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
            <AlertTriangle className="h-7 w-7 text-amber-500" />
          </div>
          <p className="text-gray-600 dark:text-gray-300 font-medium">Сначала добавьте модули</p>
          <p className="text-xs text-gray-400 mt-1">Вернитесь на шаг «Структура» и создайте модули курса</p>
        </div>
      </StepSection>
    )
  }

  return (
    <StepSection title="Контент модулей" description="Привяжите контент из контент-банка или настройте содержимое каждого модуля">
      <div className="space-y-3">
        {modules.map((mod, idx) => {
          const moduleType = mod.activity_key ?? mod.module_type
          const activityType = getActivityTypeMeta(moduleType, activityTypes)
          const typeInfo = getModuleTypeInfo(moduleType, moduleTypes)
          const TypeIcon = typeInfo.icon
          const content = getContentForModule(mod, idx)
          const isTextType = activityType.builder_content_mode === 'text'
          const showsVideoUrl = activityType.builder_content_mode === 'video_or_content_bank'
          const showsContentBank = activityType.supports_content_bank
          const modName = mod.title_ru || `Модуль ${idx + 1}`
          const hasModError = errors.some(e => e.includes(`«${modName}»`))
          const moduleKey = getModuleKey(mod, idx)
          const uploadInputId = `builder-upload-${moduleKey}`
          const isUploading = uploadingKey === moduleKey
          const quizConfig = activityType.builder_content_mode === 'inline_quiz_or_content_bank' ? getQuizConfig(mod, idx, content) : null
          const surveyConfig = activityType.builder_content_mode === 'inline_survey' ? getSurveyConfig(mod, idx, content) : null
          const isConfigured = isBuilderContentConfigured(activityType, content)

          return (
            <div key={mod.temp_id ?? mod.id ?? idx}
              className={cn(
                'border rounded-2xl p-5 space-y-4 transition-colors',
                hasModError ? 'border-red-300 dark:border-red-700 bg-red-50/30 dark:bg-red-900/5' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50',
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', typeInfo.bg)}>
                  <TypeIcon className={cn('h-5 w-5', typeInfo.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{modName}</p>
                  <p className="text-xs text-gray-400">{typeInfo.label} · {mod.estimated_minutes} мин.</p>
                </div>
                {isConfigured ? (
                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 font-medium flex items-center gap-1">
                    <Check className="h-3 w-3" /> Настроен
                  </span>
                ) : (
                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-400 font-medium">Не настроен</span>
                )}
              </div>

              {isTextType && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Текст (RU)">
                    <Textarea value={content?.text_content_ru ?? ''} onChange={e => setContentForModule(mod, idx, { text_content_ru: e.target.value })} rows={4} placeholder="Содержимое модуля на русском..." className="rounded-xl" />
                  </FormField>
                  <FormField label="Текст (TJ)">
                    <Textarea value={content?.text_content_tj ?? ''} onChange={e => setContentForModule(mod, idx, { text_content_tj: e.target.value })} rows={4} placeholder="Мундариҷаи модул бо тоҷикӣ..." className="rounded-xl" />
                  </FormField>
                </div>
              )}

              {showsVideoUrl && (
                <div className="space-y-3">
                  <FormField label="URL видео (YouTube, Vimeo или прямая ссылка)">
                    <Input value={content?.video_url ?? ''} onChange={e => setContentForModule(mod, idx, { video_url: e.target.value })} placeholder="https://youtube.com/watch?v=..." className="rounded-xl" />
                  </FormField>
                  <div className="flex items-center gap-3">
                    <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1" />
                    <span className="text-xs text-gray-400 font-medium">или загрузите файл / выберите из контент-банка</span>
                    <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1" />
                  </div>
                </div>
              )}

              {showsContentBank && (
                <div className="space-y-3">
                  <input
                    id={uploadInputId}
                    type="file"
                    className="hidden"
                    accept={getUploadAccept(moduleType)}
                    onChange={async event => {
                      const file = event.target.files?.[0]
                      await handleUpload(mod, idx, file)
                      event.target.value = ''
                    }}
                  />

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => document.getElementById(uploadInputId)?.click()}
                      className={cn(
                        'flex h-11 items-center justify-center gap-2 rounded-xl border border-dashed text-sm font-medium transition-colors',
                        isUploading
                          ? 'cursor-wait border-emerald-200 bg-emerald-50 text-emerald-500 dark:border-emerald-800 dark:bg-emerald-950/20'
                          : 'border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/20',
                      )}
                    >
                      {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      {isUploading ? 'Загрузка...' : 'Загрузить файл'}
                    </button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPickerFor(idx)}
                      className="rounded-xl h-11 border-dashed border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-700 dark:hover:bg-emerald-950/20"
                    >
                      <BookOpen className="h-4 w-4 mr-1.5" /> Выбрать из контент-банка
                    </Button>
                  </div>

                  {content?.content_id ? (
                    <div className="flex items-center gap-3 p-3 bg-emerald-50 dark:bg-emerald-900/10 rounded-xl border border-emerald-200 dark:border-emerald-800">
                      <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                        {(() => { const CI = CONTENT_TYPE_ICONS[content.content_type] ?? File; return <CI className="h-4 w-4 text-emerald-600" /> })()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{content.content_title}</p>
                        <p className="text-xs text-gray-500">{content.content_filename} {content.content_file_size ? `· ${formatFileSize(content.content_file_size)}` : ''}</p>
                      </div>
                      <Button variant="ghost" size="sm"
                        onClick={() => setContentForModule(mod, idx, { content_id: null, content_title: null, content_type: null, content_filename: null, content_file_size: null })}
                        className="text-red-500 hover:text-red-700 text-xs rounded-xl">
                        <Trash2 className="h-3.5 w-3.5 mr-1" /> Убрать
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-gray-200 px-4 py-5 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                      Файл пока не выбран. Можно загрузить новый файл или взять готовый из контент-банка.
                    </div>
                  )}
                </div>
              )}

              {activityType.builder_content_mode === 'inline_quiz_or_content_bank' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <FormField label="Описание теста">
                      <Textarea
                        value={quizConfig?.description_ru ?? ''}
                        onChange={event => updateQuizConfig(mod, idx, content, { description_ru: event.target.value, description_tj: event.target.value })}
                        rows={3}
                        placeholder="Краткое описание теста"
                        className="rounded-xl md:col-span-2"
                      />
                    </FormField>
                    <FormField label="Проходной балл, %">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={quizConfig?.passing_score ?? 70}
                        onChange={event => updateQuizConfig(mod, idx, content, { passing_score: Number(event.target.value) || 0 })}
                        className="rounded-xl"
                      />
                    </FormField>
                    <FormField label="Попыток">
                      <Input
                        type="number"
                        min={1}
                        max={10}
                        value={quizConfig?.max_attempts ?? 3}
                        onChange={event => updateQuizConfig(mod, idx, content, { max_attempts: Number(event.target.value) || 1 })}
                        className="rounded-xl"
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField label="Ограничение по времени, мин">
                      <Input
                        type="number"
                        min={1}
                        value={quizConfig?.time_limit_minutes ?? ''}
                        onChange={event => updateQuizConfig(mod, idx, content, {
                          time_limit_minutes: event.target.value ? Number(event.target.value) : null,
                        })}
                        placeholder="Без ограничения"
                        className="rounded-xl"
                      />
                    </FormField>
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/10">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600/70">Поведение теста</p>
                      <div className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-300">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={quizConfig?.randomize_questions ?? true} onChange={event => updateQuizConfig(mod, idx, content, { randomize_questions: event.target.checked })} className="h-4 w-4 rounded border-gray-300" />
                          <span>Перемешивать вопросы</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={quizConfig?.randomize_answers ?? true} onChange={event => updateQuizConfig(mod, idx, content, { randomize_answers: event.target.checked })} className="h-4 w-4 rounded border-gray-300" />
                          <span>Перемешивать ответы</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={quizConfig?.show_correct_answers ?? true} onChange={event => updateQuizConfig(mod, idx, content, { show_correct_answers: event.target.checked })} className="h-4 w-4 rounded border-gray-300" />
                          <span>Показывать правильные ответы</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={quizConfig?.show_explanations ?? true} onChange={event => updateQuizConfig(mod, idx, content, { show_explanations: event.target.checked })} className="h-4 w-4 rounded border-gray-300" />
                          <span>Показывать пояснения</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Вопросы теста</p>
                      <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        {quizConfig?.questions?.length ?? 0}
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      {(quizConfig?.questions ?? []).map((question: InlineQuestion, questionIndex: number) => (
                        <InlineQuestionEditor
                          key={`${moduleKey}-quiz-${questionIndex}`}
                          question={question}
                          index={questionIndex}
                          onChange={nextQuestion => {
                            const nextQuestions = [...(quizConfig?.questions ?? [])]
                            nextQuestions[questionIndex] = nextQuestion
                            updateQuizConfig(mod, idx, content, { questions: nextQuestions })
                          }}
                          onRemove={() => {
                            const currentQuestions = quizConfig?.questions ?? []
                            if (currentQuestions.length <= 1) return
                            updateQuizConfig(mod, idx, content, {
                              questions: currentQuestions.filter((_: InlineQuestion, currentIndex: number) => currentIndex !== questionIndex),
                            })
                          }}
                        />
                      ))}
                    </div>

                    <Button
                      type="button"
                      onClick={() => updateQuizConfig(mod, idx, content, {
                        questions: [...(quizConfig?.questions ?? []), createInlineQuestion()],
                      })}
                      className="w-full rounded-xl h-11 bg-emerald-500 hover:bg-emerald-600"
                    >
                      <Plus className="h-4 w-4 mr-1.5" /> Добавить вопрос
                    </Button>
                  </div>
                </div>
              )}

              {activityType.builder_content_mode === 'inline_survey' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_320px]">
                    <FormField label="Описание опроса">
                      <Textarea
                        value={surveyConfig?.description_ru ?? ''}
                        onChange={event => updateSurveyConfig(mod, idx, content, { description_ru: event.target.value, description_tj: event.target.value })}
                        rows={5}
                        placeholder="Объясните, зачем этот опрос и что должен сделать пользователь"
                        className="rounded-xl"
                      />
                    </FormField>

                    <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4 dark:border-teal-900/40 dark:bg-teal-950/10">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-600/70">Параметры опроса</p>
                      <div className="mt-3 space-y-2.5 text-sm text-gray-600 dark:text-gray-300">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={surveyConfig?.is_anonymous ?? true} onChange={event => updateSurveyConfig(mod, idx, content, { is_anonymous: event.target.checked })} className="h-4 w-4 rounded border-gray-300" />
                          <span>Анонимный опрос</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={surveyConfig?.allow_multiple_submissions ?? false} onChange={event => updateSurveyConfig(mod, idx, content, { allow_multiple_submissions: event.target.checked })} className="h-4 w-4 rounded border-gray-300" />
                          <span>Разрешить повторную отправку</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={surveyConfig?.show_results ?? false} onChange={event => updateSurveyConfig(mod, idx, content, { show_results: event.target.checked })} className="h-4 w-4 rounded border-gray-300" />
                          <span>Показывать результаты после ответа</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Вопросы опроса</p>
                      <Badge className="bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">
                        {surveyConfig?.questions?.length ?? 0}
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      {(surveyConfig?.questions ?? []).map((question: InlineQuestion, questionIndex: number) => (
                        <InlineQuestionEditor
                          key={`${moduleKey}-survey-${questionIndex}`}
                          question={question}
                          index={questionIndex}
                          isSurvey
                          onChange={nextQuestion => {
                            const nextQuestions = [...(surveyConfig?.questions ?? [])]
                            nextQuestions[questionIndex] = nextQuestion
                            updateSurveyConfig(mod, idx, content, { questions: nextQuestions })
                          }}
                          onRemove={() => {
                            const currentQuestions = surveyConfig?.questions ?? []
                            if (currentQuestions.length <= 1) return
                            updateSurveyConfig(mod, idx, content, {
                              questions: currentQuestions.filter((_: InlineQuestion, currentIndex: number) => currentIndex !== questionIndex),
                            })
                          }}
                        />
                      ))}
                    </div>

                    <Button
                      type="button"
                      onClick={() => updateSurveyConfig(mod, idx, content, {
                        questions: [...(surveyConfig?.questions ?? []), createInlineQuestion('text_input', { options: [] })],
                      })}
                      className="w-full rounded-xl h-11 bg-teal-500 hover:bg-teal-600"
                    >
                      <Plus className="h-4 w-4 mr-1.5" /> Добавить вопрос
                    </Button>
                  </div>
                </div>
              )}

              {activityType.key === 'assignment' && (
                <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-200 dark:border-amber-800 flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-amber-500 flex-shrink-0" />
                  <p className="text-sm text-amber-700 dark:text-amber-400">Для задания пока используется отдельный экран редактирования после публикации. Тесты и опросы настраиваются уже здесь.</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {pickerFor !== null && (
        <ContentPickerDialog
          open
          onClose={() => setPickerFor(null)}
          onSelect={handleContentSelect}
          filterType={modules[pickerFor]?.activity_key ?? modules[pickerFor]?.module_type}
        />
      )}
    </StepSection>
  )
}

/* ======================================================================== */
/* Content Bank Picker Dialog                                               */
/* ======================================================================== */
function ContentPickerDialog({ open, onClose, onSelect, filterType }: {
  open: boolean; onClose: () => void; onSelect: (item: ContentBankListItem) => void; filterType?: string
}) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined)
  const deferredSearch = useDeferredValue(search)

  useEffect(() => {
    setTypeFilter(filterType ? CONTENT_TYPE_MAP[filterType] : undefined)
  }, [filterType])

  const { data, isLoading } = useContentBank(
    {
      page: 1,
      page_size: 30,
      search: deferredSearch || undefined,
      content_type: typeFilter,
      status: 'ready',
    },
    { enabled: open }
  )

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="sm:max-w-3xl max-h-[min(900px,calc(100vh-1.5rem))] flex flex-col rounded-[28px] p-0 gap-0 overflow-hidden">
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-emerald-600 via-green-600 to-teal-700 px-5 py-4 text-white">
          <div className="absolute -top-8 -right-8 h-28 w-28 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-10 left-10 h-24 w-24 rounded-full bg-white/10 blur-3xl" />
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl border border-white/15 bg-white/12 flex items-center justify-center shadow-lg shadow-black/10">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white">Контент-банк</DialogTitle>
              <p className="text-white/75 text-sm">Выберите готовый материал и сразу привяжите его к модулю.</p>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-b border-slate-200 bg-white px-5 py-3 dark:border-white/10 dark:bg-slate-950">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input placeholder="Поиск по названию..." className="h-11 pl-10 rounded-2xl border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-slate-900/80" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select value={typeFilter ?? ''} onChange={e => setTypeFilter(e.target.value || undefined)}
              className="h-11 min-w-[210px] border rounded-2xl px-3 py-2 text-sm bg-white/90 shadow-sm dark:bg-slate-900/80 border-gray-200 dark:border-gray-700">
              <option value="">Все типы</option>
              <option value="video">Видео</option>
              <option value="audio">Аудио</option>
              <option value="pdf">PDF</option>
              <option value="image">Изображение</option>
              <option value="scorm_12">SCORM</option>
              <option value="h5p">H5P</option>
              <option value="document">Документ</option>
              <option value="other">Файл / другое</option>
            </select>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-4 py-3 space-y-2 min-h-[200px] dark:bg-slate-950">
          {isLoading ? (
            Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
          ) : !data?.items || data.items.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-slate-200 bg-white py-12 text-center text-gray-400 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <BookOpen className="h-9 w-9 mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">Контент не найден</p>
              <p className="text-xs mt-1">Попробуйте другой фильтр или загрузите новый файл в контент-банк</p>
            </div>
          ) : (
            data.items.map(item => {
              const Icon = CONTENT_TYPE_ICONS[item.content_type] ?? File
              return (
                <button key={item.id} onClick={() => onSelect(item)}
                  className="w-full flex items-center gap-3 rounded-[20px] border border-slate-200 bg-white p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-800"
                >
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-300 flex items-center justify-center flex-shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate text-slate-900 dark:text-white">{item.title_ru}</p>
                    <p className="text-xs text-gray-500">{item.original_filename} · {formatFileSize(item.file_size)}</p>
                  </div>
                  <span className="text-[10px] px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium flex-shrink-0">{item.content_type}</span>
                </button>
              )
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ======================================================================== */
/* STEP 4: Completion                                                       */
/* ======================================================================== */
function CompletionStep({
  data,
  setField,
  modules,
  moduleTypes,
  activityTypes,
}: {
  data: Record<string, any>
  setField: (k: string, v: any) => void
  modules: ModuleStructureItem[]
  moduleTypes: ModuleTypeOption[]
  activityTypes?: ActivityTypeRead[]
}) {
  return (
    <StepSection title="Правила завершения" description="Настройте критерии успешного прохождения курса">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
                <Target className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Порог завершения</p>
                <p className="text-xs text-gray-400">% обязательных модулей</p>
              </div>
            </div>
            <Input type="number" min={0} max={100} value={data.course_completion_threshold ?? 100}
              onChange={e => setField('course_completion_threshold', Number(e.target.value))} className="rounded-xl" />
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-sky-500 to-cyan-500" />
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-900/20 flex items-center justify-center">
                <Award className="h-5 w-5 text-sky-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Баллы за завершение</p>
                <p className="text-xs text-gray-400">Сколько получит пользователь после завершения курса</p>
              </div>
            </div>
            <Input type="number" min={0} value={data.completion_points ?? 100}
              onChange={e => setField('completion_points', Number(e.target.value))} className="rounded-xl" />
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-green-500" />
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
                <Award className="h-5 w-5 text-emerald-500" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">Выдавать сертификат</p>
                <p className="text-xs text-gray-400">При успешном завершении</p>
              </div>
              <Switch checked={data.certificate_enabled ?? false} onCheckedChange={v => setField('certificate_enabled', v)} />
            </div>
          </CardContent>
        </Card>
      </div>

      {modules.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Модули курса</h3>
          <div className="space-y-2">
            {modules.map((mod, idx) => {
              const moduleType = mod.activity_key ?? mod.module_type
              const activityType = getActivityTypeMeta(moduleType, activityTypes)
              const typeInfo = getModuleTypeInfo(moduleType, moduleTypes)
              const TypeIcon = typeInfo.icon
              const rules: Record<string, any>[] = data.modules_rules ?? []
              const key = mod.id?.toString() ?? mod.temp_id ?? `idx-${idx}`
              const rule = rules.find(r => (r.module_id?.toString() ?? r.temp_id) === key) ?? {}
              const completionType = (
                typeof rule.completion_type === 'string'
                && activityType.completion_modes.includes(rule.completion_type)
              )
                ? rule.completion_type
                : activityType.completion_modes[0] ?? 'auto'
              const supportsPassScore = activityType.builder_completion_fields.includes('pass_score')
              const supportsWatchPercent = activityType.builder_completion_fields.includes('min_watch_percent')

              const updateRule = (field: string, value: any) => {
                const existing = [...rules]
                const rIdx = existing.findIndex(r => (r.module_id?.toString() ?? r.temp_id) === key)
                const entry = { ...(rIdx >= 0 ? existing[rIdx] : {}), module_id: mod.id ?? null, temp_id: mod.temp_id ?? null, [field]: value }
                if (rIdx >= 0) existing[rIdx] = entry
                else existing.push(entry)
                setField('modules_rules', existing)
              }

              return (
                <div key={key} className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800/50">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', typeInfo.bg)}>
                    <TypeIcon className={cn('h-4 w-4', typeInfo.color)} />
                  </div>
                  <p className="text-sm flex-1 truncate">{mod.title_ru || `Модуль ${idx + 1}`}</p>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <label className="flex items-center gap-1.5 text-xs">
                      <Switch checked={rule.is_required !== false} onCheckedChange={v => updateRule('is_required', v)} />
                      <span className="text-gray-500">Обязательный</span>
                    </label>
                    {activityType.completion_modes.length > 1 && (
                      <Select value={completionType} onValueChange={value => updateRule('completion_type', value)}>
                        <SelectTrigger className="h-8 min-w-[132px] rounded-lg border-gray-200 bg-gray-50 px-2.5 text-xs shadow-none dark:border-gray-700 dark:bg-gray-900">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          {activityType.completion_modes.map(mode => (
                            <SelectItem key={mode} value={mode} className="text-xs">
                              {COMPLETION_MODE_LABELS[mode] ?? mode}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {supportsPassScore && completionType === 'score' && (
                      <div className="flex items-center gap-1">
                        <Input type="number" min={0} max={100} value={rule.pass_score ?? 70} onChange={e => updateRule('pass_score', Number(e.target.value))} className="w-16 h-7 text-xs rounded-lg" />
                        <span className="text-xs text-gray-400">%</span>
                      </div>
                    )}
                    {supportsWatchPercent && completionType !== 'manual' && (
                      <div className="flex items-center gap-1">
                        <Input type="number" min={1} max={100} value={rule.min_watch_percent ?? 80} onChange={e => updateRule('min_watch_percent', Number(e.target.value))} className="w-16 h-7 text-xs rounded-lg" />
                        <span className="text-xs text-gray-400">просм.</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </StepSection>
  )
}

/* ======================================================================== */
/* STEP 5: Targeting                                                        */
/* ======================================================================== */
function TargetingStep({ data, setField, errors = [] }: { data: Record<string, any>; setField: (k: string, v: any) => void; errors?: string[] }) {
  const { data: roles } = useRoles()
  const { data: stores } = useStores()

  const selectedRoles: number[] = (() => { try { const v = data.target_roles; if (Array.isArray(v)) return v; if (typeof v === 'string') return JSON.parse(v); return [] } catch { return [] } })()
  const selectedStores: number[] = (() => { try { const v = data.target_stores; if (Array.isArray(v)) return v; if (typeof v === 'string') return JSON.parse(v); return [] } catch { return [] } })()

  const toggleRole = (roleId: number) => {
    const next = selectedRoles.includes(roleId) ? selectedRoles.filter(id => id !== roleId) : [...selectedRoles, roleId]
    setField('target_roles', next.length > 0 ? next : null)
  }
  const toggleStore = (storeId: number) => {
    const next = selectedStores.includes(storeId) ? selectedStores.filter(id => id !== storeId) : [...selectedStores, storeId]
    setField('target_stores', next.length > 0 ? next : null)
  }

  return (
    <StepSection title="Целевая аудитория" description="Определите, кто увидит этот курс">
      <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-rose-500 to-pink-500" />
        <CardContent className="p-5">
          <div className="flex items-center gap-3">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', data.is_public ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-gray-100 dark:bg-gray-800')}>
              {data.is_public ? <Globe className="h-5 w-5 text-emerald-500" /> : <Lock className="h-5 w-5 text-gray-400" />}
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Публичный курс</p>
              <p className="text-xs text-gray-400">Доступен всем пользователям платформы</p>
            </div>
            <Switch checked={data.is_public ?? false} onCheckedChange={v => setField('is_public', v)} />
          </div>
        </CardContent>
      </Card>

      {!data.is_public && (
        <>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Роли</label>
              {selectedRoles.length > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 font-medium">{selectedRoles.length}</span>}
            </div>
            <p className="text-xs text-gray-400">Курс будет виден пользователям с выбранными ролями</p>
            <div className="flex flex-wrap gap-2">
              {roles?.map((role: any) => (
                <button key={role.id} type="button" onClick={() => toggleRole(role.id)}
                  className={cn(
                    'px-3.5 py-2 rounded-xl text-sm border transition-all duration-200',
                    selectedRoles.includes(role.id)
                      ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-900/30 dark:border-blue-600 dark:text-blue-300 shadow-sm'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-blue-200 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400',
                  )}
                >
                  {selectedRoles.includes(role.id) && <Check className="inline w-3.5 h-3.5 mr-1" />}
                  {role.name_ru}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-green-500" />
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Магазины</label>
              {selectedStores.length > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-green-50 dark:bg-green-900/20 text-green-600 font-medium">{selectedStores.length}</span>}
            </div>
            <p className="text-xs text-gray-400">Курс будет виден сотрудникам выбранных магазинов</p>
            <div className="flex flex-wrap gap-2">
              {stores?.map((store: any) => (
                <button key={store.id} type="button" onClick={() => toggleStore(store.id)}
                  className={cn(
                    'px-3.5 py-2 rounded-xl text-sm border transition-all duration-200',
                    selectedStores.includes(store.id)
                      ? 'bg-green-50 border-green-300 text-green-700 dark:bg-green-900/30 dark:border-green-600 dark:text-green-300 shadow-sm'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-green-200 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400',
                  )}
                >
                  {selectedStores.includes(store.id) && <Check className="inline w-3.5 h-3.5 mr-1" />}
                  {store.name_ru}
                </button>
              ))}
            </div>
          </div>

          {selectedRoles.length === 0 && selectedStores.length === 0 && (
            <div className={cn(
              'p-4 rounded-2xl border flex items-center gap-3',
              errors.length > 0 ? 'bg-red-50 dark:bg-red-900/10 border-red-300 dark:border-red-800' : 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800',
            )}>
              <AlertTriangle className={cn('h-5 w-5 flex-shrink-0', errors.length > 0 ? 'text-red-500' : 'text-amber-500')} />
              <p className={cn('text-sm', errors.length > 0 ? 'text-red-700 dark:text-red-400 font-medium' : 'text-amber-700 dark:text-amber-400')}>
                {errors.length > 0
                  ? 'Включите «Публичный курс» или выберите хотя бы одну роль/магазин для продолжения.'
                  : 'Выберите хотя бы одну роль или магазин, иначе курс не будет виден никому.'}
              </p>
            </div>
          )}
        </>
      )}
    </StepSection>
  )
}

/* ======================================================================== */
/* STEP 6: Assignment                                                       */
/* ======================================================================== */
function AssignmentStep({ data, setField }: { data: Record<string, any>; setField: (k: string, v: any) => void }) {
  return (
    <StepSection title="Автоназначение" description="Настройте автоматическое назначение и уведомления">
      <div className="space-y-4">
        <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-sky-500 to-cyan-500" />
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', data.auto_assign ? 'bg-sky-50 dark:bg-sky-900/20' : 'bg-gray-100 dark:bg-gray-800')}>
                <Rocket className={cn('h-5 w-5', data.auto_assign ? 'text-sky-500' : 'text-gray-400')} />
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">Автоматически назначать курс</p>
                <p className="text-xs text-gray-400">Курс будет назначен целевой аудитории автоматически</p>
              </div>
              <Switch checked={data.auto_assign ?? false} onCheckedChange={v => setField('auto_assign', v)} />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-violet-500 to-purple-500" />
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', data.send_notification !== false ? 'bg-violet-50 dark:bg-violet-900/20' : 'bg-gray-100 dark:bg-gray-800')}>
                <Bell className={cn('h-5 w-5', data.send_notification !== false ? 'text-violet-500' : 'text-gray-400')} />
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">Отправлять уведомления</p>
                <p className="text-xs text-gray-400">Уведомить пользователей о назначенном курсе</p>
              </div>
              <Switch checked={data.send_notification ?? true} onCheckedChange={v => setField('send_notification', v)} />
            </div>
          </CardContent>
        </Card>
      </div>
    </StepSection>
  )
}

/* ======================================================================== */
/* STEP 7: Preview                                                          */
/* ======================================================================== */
function PreviewStep({ preview, moduleTypes }: { preview: any; moduleTypes: ModuleTypeOption[] }) {
  if (!preview) {
    return (
      <StepSection title="Предпросмотр курса" description="Итоговый обзор перед публикацией">
        <div className="text-center py-16">
          <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
            <Eye className="h-10 w-10 text-gray-200" />
          </div>
          <p className="text-gray-500 font-medium">Заполните предыдущие шаги</p>
          <p className="text-sm text-gray-400 mt-1">Предпросмотр появится после сохранения базовой информации и структуры</p>
        </div>
      </StepSection>
    )
  }

  return (
    <StepSection title="Предпросмотр курса" description="Проверьте все данные перед публикацией">
      {/* Course header card */}
      <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
        {preview.cover_url && (
          <div className="h-44 bg-gradient-to-br from-emerald-100 to-green-100 dark:from-emerald-900/20 dark:to-green-900/20 flex items-center justify-center overflow-hidden">
            <img src={preview.cover_url} alt="" className="h-full w-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />
          </div>
        )}
        <CardContent className="p-5 space-y-2">
          <h3 className="font-bold text-xl text-gray-800 dark:text-white">{preview.title_ru}</h3>
          {preview.title_tj && <p className="text-sm text-gray-400">{preview.title_tj}</p>}
          {preview.description_ru && <p className="text-sm text-gray-500 mt-2">{preview.description_ru}</p>}
        </CardContent>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {[
          { label: 'Модулей', value: preview.modules_count, icon: Layers, color: 'text-violet-500', bg: 'bg-violet-50 dark:bg-violet-900/20' },
          { label: 'Время', value: `${preview.estimated_minutes} мин.`, icon: FileText, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Порог', value: `${preview.completion_threshold}%`, icon: Target, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20' },
          { label: 'Сертификат', value: preview.certificate_enabled ? 'Да' : 'Нет', icon: Award, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Аудитория', value: preview.target_audience, icon: Users, color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-900/20' },
          { label: 'Автоназначение', value: preview.auto_assign ? 'Да' : 'Нет', icon: Rocket, color: 'text-sky-500', bg: 'bg-sky-50 dark:bg-sky-900/20' },
        ].map(s => (
          <Card key={s.label} className="rounded-2xl border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', s.bg)}>
                  <s.icon className={cn('h-4 w-4', s.color)} />
                </div>
                <div>
                  <p className="font-semibold text-sm">{s.value}</p>
                  <p className="text-xs text-gray-400">{s.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Modules list */}
      {preview.modules?.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Модули курса</h3>
          <div className="space-y-2">
            {preview.modules.map((mod: any, idx: number) => {
              const moduleType = mod.activity_key ?? mod.module_type
              const typeInfo = getModuleTypeInfo(moduleType, moduleTypes)
              const Icon = typeInfo.icon
              return (
                <div key={idx} className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800/50">
                  <span className="text-xs text-gray-400 w-6 text-center font-mono bg-gray-100 dark:bg-gray-800 rounded-lg py-1">{idx + 1}</span>
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', typeInfo.bg)}>
                    <Icon className={cn('h-4 w-4', typeInfo.color)} />
                  </div>
                  <p className="text-sm flex-1 font-medium">{mod.title_ru}</p>
                  <span className="text-xs text-gray-400">{mod.estimated_minutes} мин.</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Warnings */}
      {preview.validation_warnings?.length > 0 && (
        <div className="p-5 bg-amber-50 dark:bg-amber-900/20 rounded-2xl border border-amber-200 dark:border-amber-800">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">Предупреждения</p>
              <ul className="text-xs text-amber-600 dark:text-amber-400 list-disc ml-4 mt-2 space-y-1">
                {preview.validation_warnings.map((w: string, i: number) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}
    </StepSection>
  )
}
