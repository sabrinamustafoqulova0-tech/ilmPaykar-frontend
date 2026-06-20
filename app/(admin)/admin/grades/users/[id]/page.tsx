'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type ElementType } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  Clock3,
  FileText,
  GraduationCap,
  History,
  Loader2,
  PencilLine,
  Sparkles,
  Star,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'

import { useLang } from '@/app/providers'
import { EmptyState, ScoreBadge, StatusBadge, formatGradeDate } from '@/components/grades/gradebook-ui'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { usersApi } from '@/lib/api/users'
import { useCourse } from '@/lib/hooks/useCourses'
import {
  useCourseGradebook,
  useCourseUserGrades,
  useCreateDailyGrade,
  useCreateManualGrade,
  useUpdateManualGrade,
  useUserDailyGrades,
  useUserGrades,
} from '@/lib/hooks/useGrades'
import type { DailyGrade, GradebookEntry } from '@/lib/types/grades'
import { cn } from '@/lib/utils'
import { t } from '@/lib/utils/locale'

const PARTICIPANT_STATUS_LABELS: Record<string, { ru: string; tj: string }> = {
  completed: { ru: 'Завершён', tj: 'Анҷом ёфт' },
  in_progress: { ru: 'В процессе', tj: 'Дар ҷараён' },
  failed: { ru: 'Не пройден', tj: 'Нагузашт' },
  not_started: { ru: 'Не начат', tj: 'Оғоз нашудааст' },
}

const LABELS = {
  back: { ru: 'Назад к журналу', tj: 'Бозгашт ба журнал' },
  page_title: { ru: 'Карточка ученика', tj: 'Корти донишомӯз' },
  subtitle: { ru: 'История оценок, дневные отметки и учебная активность в рабочем формате журнала.', tj: 'Таърихи баҳоҳо, баҳои рӯзона ва фаъолияти омӯзишӣ дар формати кории журнал.' },
  learner: { ru: 'Ученик', tj: 'Донишомӯз' },
  course: { ru: 'Курс', tj: 'Курс' },
  all_courses: { ru: 'Все курсы', tj: 'Ҳамаи курсҳо' },
  score: { ru: 'Итоговый балл', tj: 'Холи ниҳоӣ' },
  final_items: { ru: 'Итоговые оценки', tj: 'Баҳои ниҳоӣ' },
  all_items: { ru: 'Все записи', tj: 'Ҳама сабтҳо' },
  progress: { ru: 'Прогресс', tj: 'Пешрафт' },
  courses_with_grade: { ru: 'Курсов с оценкой', tj: 'Курсҳо бо баҳо' },
  add_daily: { ru: 'Оценка за день', tj: 'Баҳо барои рӯз' },
  add_manual: { ru: 'Ручная оценка', tj: 'Баҳои дастӣ' },
  daily_title: { ru: 'Новая оценка за день', tj: 'Баҳои нави рӯзона' },
  daily_desc: { ru: 'Поставьте оценку от 1 до 5 за выбранный день. Она не меняет итоговый балл по курсу.', tj: 'Барои рӯзи интихобшуда аз 1 то 5 баҳо гузоред. Ин ба натиҷаи ниҳоии курс таъсир намерасонад.' },
  manual_title: { ru: 'Новая ручная оценка', tj: 'Баҳои нави дастӣ' },
  manual_desc: { ru: 'Ручная академическая оценка попадёт в журнал и пересчитает итог по курсу.', tj: 'Баҳои академии дастӣ ба журнал ворид шуда, натиҷаи курсро аз нав ҳисоб мекунад.' },
  daily_title_edit: { ru: 'Изменить оценку за день', tj: 'Тағйири баҳои рӯзона' },
  daily_desc_edit: { ru: 'Измените уже выставленную оценку и комментарий для выбранного дня.', tj: 'Баҳои гузошташуда ва шарҳро барои рӯзи интихобшуда тағйир диҳед.' },
  manual_title_edit: { ru: 'Изменить ручную оценку', tj: 'Тағйири баҳои дастӣ' },
  manual_desc_edit: { ru: 'Обновите существующую ручную оценку без создания новой записи.', tj: 'Баҳои дастии мавҷудбударо бе сохтани сабти нав нав кунед.' },
  save: { ru: 'Сохранить', tj: 'Нигоҳ доштан' },
  overview: { ru: 'Контекст ученика', tj: 'Контексти донишомӯз' },
  overview_desc: { ru: 'Кто выбран, в каком курсе открыт журнал и какие данные доступны прямо сейчас.', tj: 'Кӣ интихоб шудааст, журнал дар кадом курс кушодааст ва ҳоло кадом маълумот дастрас аст.' },
  store: { ru: 'Магазин', tj: 'Мағоза' },
  user_id: { ru: 'ID ученика', tj: 'ID донишомӯз' },
  context: { ru: 'Контекст', tj: 'Контекст' },
  last_activity: { ru: 'Последняя активность', tj: 'Фаъолияти охирин' },
  daily_journal: { ru: 'Оценки по дням', tj: 'Баҳоҳо аз рӯйи рӯз' },
  daily_journal_desc: { ru: 'Оценка за выбранный день, детальные учебные события и история изменений по курсу.', tj: 'Баҳо барои рӯзи интихобшуда, рӯйдодҳои муфассали омӯзишӣ ва таърихи тағйирот аз рӯйи курс.' },
  daily_marks: { ru: 'Оценки за день', tj: 'Баҳоҳои рӯз' },
  day_activity: { ru: 'Активность по курсам', tj: 'Фаъолият аз рӯйи курсҳо' },
  day_events: { ru: 'События за день', tj: 'Рӯйдодҳои рӯз' },
  activity_yes: { ru: 'Была активность', tj: 'Фаъолият буд' },
  activity_no: { ru: 'Активности не было', tj: 'Фаъолият набуд' },
  activity_yes_desc: { ru: 'В этот день ученик открывал или проходил хотя бы один курс.', tj: 'Дар ин рӯз донишомӯз ҳадди ақал як курсро кушод ё гузашт.' },
  activity_no_desc: { ru: 'За выбранную дату следов учебной активности не найдено.', tj: 'Барои санаи интихобшуда нишонаҳои фаъолияти омӯзишӣ ёфт нашуд.' },
  daily_grades_none: { ru: 'На этот день оценок пока нет', tj: 'Барои ин рӯз ҳоло баҳо нест' },
  daily_grades_none_desc: { ru: 'Поставьте дневную оценку или выберите другую дату.', tj: 'Баҳои рӯзонаро гузоред ё санаи дигарро интихоб кунед.' },
  active_courses_none: { ru: 'В этот день курсы не выполнялись', tj: 'Дар ин рӯз курсҳо иҷро нашуданд' },
  active_courses_none_desc: { ru: 'Когда ученик откроет курс или продолжит обучение, это появится здесь.', tj: 'Вақте ки донишомӯз курсро кушояд ё омӯзишро идома диҳад, ин ҷо намоён мешавад.' },
  activity_moment: { ru: 'Последняя активность', tj: 'Фаъолияти охирин' },
  event_time: { ru: 'Время', tj: 'Вақт' },
  activity_count: { ru: 'Событий', tj: 'Рӯйдодҳо' },
  available_dates: { ru: 'Непустые даты', tj: 'Санаҳои ғайрихолӣ' },
  available_dates_desc: { ru: 'Быстрый переход к дням, где есть активность или оценки.', tj: 'Гузариши зуд ба рӯзҳое, ки фаъолият ё баҳо доранд.' },
  no_available_dates: { ru: 'Подходящих дат пока нет', tj: 'Ҳоло санаи мувофиқ нест' },
  no_available_dates_desc: { ru: 'Снимите фильтры или дождитесь активности и оценок.', tj: 'Филтрҳоро хомӯш кунед ё фаъолият ва баҳоро интизор шавед.' },
  filter_activity: { ru: 'Только дни с активностью', tj: 'Фақат рӯзҳо бо фаъолият' },
  filter_grades: { ru: 'Только дни с оценками', tj: 'Фақат рӯзҳо бо баҳо' },
  filter_activity_short: { ru: 'Активность', tj: 'Фаъолият' },
  filter_grades_short: { ru: 'Оценки', tj: 'Баҳоҳо' },
  has_activity_short: { ru: 'есть активность', tj: 'фаъолият ҳаст' },
  has_grades_short: { ru: 'есть оценки', tj: 'баҳо ҳаст' },
  history_title: { ru: 'История изменений', tj: 'Таърихи тағйирот' },
  history_empty: { ru: 'История изменений пока пуста', tj: 'Таърихи тағйирот ҳоло холист' },
  history_created: { ru: 'Создано', tj: 'Сохта шуд' },
  history_updated: { ru: 'Изменено', tj: 'Тағйир дода шуд' },
  history_by: { ru: 'Кем', tj: 'Аз ҷониби кӣ' },
  previous_value: { ru: 'Было', tj: 'Пештар' },
  new_value: { ru: 'Стало', tj: 'Шуд' },
  note_old: { ru: 'Старый комментарий', tj: 'Шарҳи пешина' },
  note_new: { ru: 'Новый комментарий', tj: 'Шарҳи нав' },
  saved_at: { ru: 'Внесено', tj: 'Сабт шуд' },
  journal: { ru: 'Академический журнал', tj: 'Журнали академӣ' },
  journal_desc: { ru: 'Все проверенные элементы и ручные академические корректировки по выбранному контексту.', tj: 'Ҳама элементҳои санҷидашуда ва ислоҳҳои академии дастӣ дар контексти интихобшуда.' },
  source: { ru: 'Источник', tj: 'Манбаъ' },
  result: { ru: 'Результат', tj: 'Натиҷа' },
  status: { ru: 'Статус', tj: 'Ҳолат' },
  final: { ru: 'Итог', tj: 'Ниҳоӣ' },
  date: { ru: 'Дата', tj: 'Сана' },
  actions: { ru: 'Действия', tj: 'Амалҳо' },
  edit: { ru: 'Изменить', tj: 'Тағйир додан' },
  date_field: { ru: 'День', tj: 'Рӯз' },
  daily_grade_field: { ru: 'Оценка 1-5', tj: 'Баҳо 1-5' },
  note: { ru: 'Комментарий', tj: 'Шарҳ' },
  no_entries: { ru: 'В этом контексте пока нет записей об оценках', tj: 'Дар ин контекст ҳоло сабтҳои баҳо нестанд' },
  no_entries_desc: { ru: 'Журнал появится после первых проверок или ручных корректировок.', tj: 'Журнал пас аз санҷишҳои аввал ё ислоҳҳои дастӣ пайдо мешавад.' },
  quiz: { ru: 'Тест', tj: 'Тест' },
  assignment: { ru: 'Задание', tj: 'Вазифа' },
  scorm: { ru: 'SCORM', tj: 'SCORM' },
  h5p: { ru: 'H5P', tj: 'H5P' },
  manual: { ru: 'Ручная оценка', tj: 'Баҳои дастӣ' },
  passed: { ru: 'Сдано', tj: 'Гузашт' },
  failed: { ru: 'Не сдано', tj: 'Нагузашт' },
  pending: { ru: 'Без статуса', tj: 'Бе ҳолат' },
  yes: { ru: 'Да', tj: 'Ҳа' },
  no: { ru: 'Нет', tj: 'Не' },
  today_grade_saved: { ru: 'Оценка за день сохранена', tj: 'Баҳои рӯзона сабт шуд' },
  score_field: { ru: 'Оценка, %', tj: 'Баҳо, %' },
  passed_field: { ru: 'Результат', tj: 'Натиҷа' },
  weight_field: { ru: 'Вес', tj: 'Вазн' },
  module_field: { ru: 'ID модуля', tj: 'ID модул' },
  note_field: { ru: 'Комментарий', tj: 'Шарҳ' },
  score_placeholder: { ru: 'Например, 85', tj: 'Масалан, 85' },
  weight_placeholder: { ru: 'Например, 1', tj: 'Масалан, 1' },
  module_placeholder: { ru: 'Необязательно', tj: 'Ҳатмӣ нест' },
  note_placeholder: { ru: 'Почему выставлена оценка вручную', tj: 'Чаро баҳо дастӣ гузошта шуд' },
  saved: { ru: 'Ручная оценка сохранена', tj: 'Баҳои дастӣ сабт шуд' },
  manual_updated: { ru: 'Ручная оценка обновлена', tj: 'Баҳои дастӣ нав шуд' },
  daily_updated: { ru: 'Оценка за день обновлена', tj: 'Баҳои рӯзона нав шуд' },
}

function todayInputValue() {
  const now = new Date()
  const year = now.getFullYear()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function sourceLabel(type: string, lang: 'ru' | 'tj') {
  switch (type) {
    case 'quiz': return t(LABELS.quiz, lang)
    case 'assignment': return t(LABELS.assignment, lang)
    case 'scorm': return t(LABELS.scorm, lang)
    case 'h5p': return t(LABELS.h5p, lang)
    case 'manual': return t(LABELS.manual, lang)
    default: return type
  }
}

function metadataNote(metadata: Record<string, unknown> | null) {
  const note = metadata?.note
  return typeof note === 'string' && note.trim() ? note.trim() : null
}

function entryNote(metadata: Record<string, unknown> | null) {
  return metadataNote(metadata) ?? '—'
}

function academicStatusMeta(passed: boolean | null, lang: 'ru' | 'tj') {
  if (passed === null) return { label: t(LABELS.pending, lang), tone: 'slate' as const }
  if (passed) return { label: t(LABELS.passed, lang), tone: 'emerald' as const }
  return { label: t(LABELS.failed, lang), tone: 'rose' as const }
}

function manualPassedState(passed: boolean | null): 'passed' | 'failed' | 'pending' {
  if (passed === null) return 'pending'
  return passed ? 'passed' : 'failed'
}

function participantStatusMeta(status: string | null | undefined, lang: 'ru' | 'tj') {
  if (!status) return null
  const label = PARTICIPANT_STATUS_LABELS[status]
  const tone =
    status === 'completed'
      ? 'emerald'
      : status === 'in_progress'
        ? 'sky'
        : status === 'failed'
          ? 'rose'
          : 'slate'

  return {
    label: label ? t(label, lang) : status.replaceAll('_', ' '),
    tone: tone as 'emerald' | 'sky' | 'rose' | 'slate',
  }
}

function dailyGradeClasses(gradeValue: number) {
  if (gradeValue >= 5) return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'
  if (gradeValue === 4) return 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-900/20 dark:text-sky-300'
  if (gradeValue === 3) return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300'
  return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-300'
}

function resolveCourseTitle(item: { course_title_ru?: string | null; course_title_tj?: string | null; course_id: number }, lang: 'ru' | 'tj') {
  const title = lang === 'tj' ? item.course_title_tj : item.course_title_ru
  return title?.trim() ? title : `#${item.course_id}`
}

function resolveActivityMoment(item: { last_accessed_at: string | null; completed_at: string | null; started_at: string | null }) {
  return item.last_accessed_at ?? item.completed_at ?? item.started_at
}

function formatDateTime(value: string | null, locale: string) {
  if (!value) return '—'
  return new Date(value).toLocaleString(locale)
}

function formatAvailableDateLabel(value: string, locale: string) {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value

  return new Date(year, month - 1, day).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function activityEventTitle(
  item: { title_ru: string; title_tj: string },
  lang: 'ru' | 'tj',
) {
  return lang === 'tj' ? item.title_tj : item.title_ru
}

function activityEventDescription(
  item: { description_ru: string | null; description_tj: string | null },
  lang: 'ru' | 'tj',
) {
  const value = lang === 'tj' ? item.description_tj : item.description_ru
  return value?.trim() ? value : '—'
}

function historyActionLabel(action: string, lang: 'ru' | 'tj') {
  if (action === 'created') return t(LABELS.history_created, lang)
  return t(LABELS.history_updated, lang)
}

function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0)
  const prev = useRef(0)

  useEffect(() => {
    const from = prev.current
    const to = value

    if (from === to) {
      setDisplay(to)
      return
    }

    prev.current = to
    const start = performance.now()

    const animate = (now: number) => {
      const progress = Math.min((now - start) / 500, 1)
      setDisplay(Math.round(from + (to - from) * (1 - Math.pow(1 - progress, 3))))
      if (progress < 1) requestAnimationFrame(animate)
    }

    requestAnimationFrame(animate)
  }, [value])

  return <span className={className}>{display}</span>
}

function StatCard({
  label,
  value,
  icon: Icon,
  gradient,
  delay,
}: {
  label: string
  value: number | string
  icon: ElementType
  gradient: string
  delay: number
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-700 dark:border-gray-700/60 dark:bg-gray-800/80',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
      )}
    >
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-[0.06]" style={{ background: gradient }} />
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl shadow-lg" style={{ background: gradient }}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div>
          {typeof value === 'number' ? (
            <AnimatedNumber value={value} className="tabular-nums text-2xl font-bold text-gray-800 dark:text-white" />
          ) : (
            <span className="tabular-nums text-2xl font-bold text-gray-800 dark:text-white">{value}</span>
          )}
          <p className="mt-0.5 text-xs text-gray-400">{label}</p>
        </div>
      </div>
    </div>
  )
}

function ContextTile({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/80">
      <div className="absolute -right-8 top-0 h-16 w-16 rounded-full bg-slate-100/80 blur-2xl dark:bg-white/5" />
      <p className="text-[10px] uppercase tracking-[0.16em] text-gray-400">{label}</p>
      <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs text-gray-400">{hint}</p> : null}
    </div>
  )
}

function ToolbarToggle({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200',
        active
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'
          : 'border-gray-200 bg-white text-gray-600 hover:border-emerald-200 hover:text-emerald-700 dark:border-gray-700 dark:bg-gray-800/80 dark:text-gray-300 dark:hover:border-emerald-800 dark:hover:text-emerald-300',
      )}
    >
      <span className={cn('h-2 w-2 rounded-full transition-colors', active ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-500')} />
      {label}
    </button>
  )
}

function SectionShell({
  title,
  description,
  right,
  children,
}: {
  title: string
  description: string
  right?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-700/60 dark:bg-gray-800/80">
      <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-5 dark:border-gray-700/70 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
        </div>
        {right}
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

export default function AdminUserGradesPage() {
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const { lang } = useLang()
  const locale = lang === 'tj' ? 'tg-TJ' : 'ru-RU'

  const userId = Number(params.id)
  const rawCourseId = Number(searchParams.get('courseId'))
  const courseId = Number.isFinite(rawCourseId) && rawCourseId > 0 ? rawCourseId : null

  const [mounted, setMounted] = useState(false)
  const [selectedDate, setSelectedDate] = useState(todayInputValue)
  const [onlyDaysWithActivity, setOnlyDaysWithActivity] = useState(false)
  const [onlyDaysWithGrades, setOnlyDaysWithGrades] = useState(false)
  const [dailyDialogOpen, setDailyDialogOpen] = useState(false)
  const [editingDailyGradeId, setEditingDailyGradeId] = useState<number | null>(null)
  const [dailyGradeValue, setDailyGradeValue] = useState('5')
  const [dailyGradeDate, setDailyGradeDate] = useState(todayInputValue)
  const [dailyNote, setDailyNote] = useState('')
  const [manualDialogOpen, setManualDialogOpen] = useState(false)
  const [editingManualEntryId, setEditingManualEntryId] = useState<number | null>(null)
  const [manualScorePercent, setManualScorePercent] = useState('')
  const [manualPassed, setManualPassed] = useState<'passed' | 'failed' | 'pending'>('passed')
  const [manualWeight, setManualWeight] = useState('1')
  const [manualCourseModuleId, setManualCourseModuleId] = useState('')
  const [manualSourceId, setManualSourceId] = useState<number | undefined>(undefined)
  const [manualNote, setManualNote] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  const { data: course } = useCourse(courseId ?? 0)
  const { data: user } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => usersApi.get(userId),
    enabled: !!userId,
  })
  const { data: participantRows } = useCourseGradebook(courseId, { limit: 500 })
  const courseGradebookQuery = useCourseUserGrades(courseId ?? 0, userId, { limit: 200 }, !!courseId && !!userId)
  const userGradebookQuery = useUserGrades(userId, { limit: 200 }, !!userId && !courseId)
  const dailyReportQuery = useUserDailyGrades(
    userId,
    selectedDate,
    {
      ...(courseId ? { course_id: courseId } : {}),
      only_days_with_activity: onlyDaysWithActivity,
      only_days_with_grades: onlyDaysWithGrades,
      available_dates_limit: 45,
    },
    !!userId && !!selectedDate,
  )
  const createDailyGrade = useCreateDailyGrade()
  const createManualGrade = useCreateManualGrade()
  const updateManualGrade = useUpdateManualGrade()

  const participant = useMemo(
    () => participantRows?.find(item => item.user_id === userId) ?? null,
    [participantRows, userId],
  )

  const backHref = courseId ? `/admin/grades/${courseId}` : '/admin/grades'
  const gradebook = courseId ? courseGradebookQuery.data : userGradebookQuery.data
  const gradebookLoading = courseId ? courseGradebookQuery.isLoading : userGradebookQuery.isLoading

  const courseTitle = course
    ? (lang === 'tj' ? course.title_tj : course.title_ru)
    : courseId
      ? `#${courseId}`
      : t(LABELS.all_courses, lang)

  const learnerName = participant?.user_name ?? user?.full_name ?? `#${userId}`
  const learnerStore = participant?.store_name ?? '—'
  const learnerStatus = participantStatusMeta(participant?.status, lang)
  const overviewActivity = participant?.last_accessed_at ?? dailyReportQuery.data?.active_courses?.[0]?.last_accessed_at ?? null

  useEffect(() => {
    const availableDates = dailyReportQuery.data?.available_dates ?? []
    if (!availableDates.length) return
    if (!(onlyDaysWithActivity || onlyDaysWithGrades)) return
    if (availableDates.some(item => item.date === selectedDate)) return
    setSelectedDate(availableDates[0].date)
  }, [dailyReportQuery.data?.available_dates, onlyDaysWithActivity, onlyDaysWithGrades, selectedDate])

  const resetDailyForm = (nextDate: string = selectedDate) => {
    setEditingDailyGradeId(null)
    setDailyGradeValue('5')
    setDailyGradeDate(nextDate)
    setDailyNote('')
  }

  const resetManualForm = () => {
    setEditingManualEntryId(null)
    setManualScorePercent('')
    setManualPassed('passed')
    setManualWeight('1')
    setManualCourseModuleId('')
    setManualSourceId(undefined)
    setManualNote('')
  }

  const handleDailyDialogChange = (open: boolean) => {
    setDailyDialogOpen(open)
    if (!open) {
      resetDailyForm()
    }
  }

  const handleManualDialogChange = (open: boolean) => {
    setManualDialogOpen(open)
    if (!open) {
      resetManualForm()
    }
  }

  const handleOpenDailyDialog = () => {
    resetDailyForm(selectedDate)
    setDailyDialogOpen(true)
  }

  const handleEditDailyGrade = (item: DailyGrade) => {
    setEditingDailyGradeId(item.id)
    setDailyGradeValue(String(item.grade_value))
    setDailyGradeDate(item.grade_date)
    setDailyNote(item.note ?? '')
    setDailyDialogOpen(true)
  }

  const handleSaveDailyGrade = async () => {
    if (!courseId) return

    const gradeValue = Number(dailyGradeValue)
    if (!Number.isFinite(gradeValue) || gradeValue < 1 || gradeValue > 5) {
      toast.error(t(LABELS.daily_grade_field, lang))
      return
    }
    if (!dailyGradeDate) {
      toast.error(t(LABELS.date_field, lang))
      return
    }

    try {
      await createDailyGrade.mutateAsync({
        user_id: userId,
        course_id: courseId,
        grade_value: gradeValue,
        grade_date: dailyGradeDate,
        note: dailyNote.trim() ? dailyNote.trim() : undefined,
      })
      toast.success(
        t(editingDailyGradeId ? LABELS.daily_updated : LABELS.today_grade_saved, lang),
      )
      setDailyDialogOpen(false)
      resetDailyForm()
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка')
    }
  }

  const handleOpenManualDialog = () => {
    resetManualForm()
    setManualDialogOpen(true)
  }

  const handleEditManualGrade = (entry: GradebookEntry) => {
    setEditingManualEntryId(entry.id)
    setManualScorePercent(String(entry.score_percent))
    setManualPassed(manualPassedState(entry.passed))
    setManualWeight(String(entry.weight))
    setManualCourseModuleId(entry.course_module_id ? String(entry.course_module_id) : '')
    setManualSourceId(entry.source_id ?? undefined)
    setManualNote(metadataNote(entry.metadata) ?? '')
    setManualDialogOpen(true)
  }

  const handleSaveManualGrade = async () => {
    if (!courseId) return

    const scoreValue = Number(manualScorePercent)
    const weightValue = Number(manualWeight)
    const moduleIdValue = manualCourseModuleId.trim() ? Number(manualCourseModuleId) : undefined

    if (!Number.isFinite(scoreValue) || scoreValue < 0 || scoreValue > 100) {
      toast.error(t(LABELS.score_field, lang))
      return
    }
    if (!Number.isFinite(weightValue) || weightValue <= 0) {
      toast.error(t(LABELS.weight_field, lang))
      return
    }
    if (moduleIdValue !== undefined && (!Number.isFinite(moduleIdValue) || moduleIdValue <= 0)) {
      toast.error(t(LABELS.module_field, lang))
      return
    }

    try {
      const payload = {
        course_id: courseId,
        course_module_id: moduleIdValue,
        score_percent: Math.round(scoreValue),
        passed: manualPassed === 'pending' ? null : manualPassed === 'passed',
        weight: weightValue,
        source_id: manualSourceId,
        metadata: manualNote.trim() ? { note: manualNote.trim() } : undefined,
      }

      if (editingManualEntryId) {
        await updateManualGrade.mutateAsync({
          entryId: editingManualEntryId,
          data: payload,
        })
      } else {
        await createManualGrade.mutateAsync({
          user_id: userId,
          ...payload,
        })
      }

      toast.success(t(editingManualEntryId ? LABELS.manual_updated : LABELS.saved, lang))
      setManualDialogOpen(false)
      resetManualForm()
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка')
    }
  }

  const scoreDisplay =
    gradebook?.average_score === null || gradebook?.average_score === undefined
      ? '—'
      : `${gradebook.average_score}%`
  const progressDisplay = courseId ? `${participant?.progress_percent ?? 0}%` : `${gradebook?.courses_with_grade ?? 0}`
  const finalItemsCount = gradebook?.final_entries_count ?? 0
  const allItemsCount = gradebook?.graded_items_count ?? 0
  const availableDates = dailyReportQuery.data?.available_dates ?? []
  const activeCourses = dailyReportQuery.data?.active_courses ?? []
  const dailyGrades = dailyReportQuery.data?.daily_grades ?? []
  const hasDailyActivity = Boolean(dailyReportQuery.data?.had_course_activity)
  const canEditContext = Boolean(courseId)
  const manualMutationPending = createManualGrade.isPending || updateManualGrade.isPending

  return (
    <div className="max-w-7xl space-y-6 pb-8">
      <div
        className={cn(
          'flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between transition-all duration-700',
          mounted ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0',
        )}
      >
        <div className="space-y-3">
          <Button asChild variant="ghost" size="sm" className="w-fit rounded-full px-3 text-gray-500 hover:bg-white hover:text-emerald-600 dark:hover:bg-gray-800/80 dark:hover:text-emerald-400">
            <Link href={backHref}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t(LABELS.back, lang)}
            </Link>
          </Button>

          <div className="flex items-start gap-4">
            <div className="relative">
              <div className="flex h-13 w-13 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 shadow-xl shadow-emerald-500/25">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <div className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-400 dark:border-gray-900">
                <Sparkles className="h-2.5 w-2.5 text-white" />
              </div>
            </div>

            <div>
              <h1 className="bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 bg-clip-text text-2xl font-bold text-transparent dark:from-white dark:via-gray-200 dark:to-white">
                {t(LABELS.page_title, lang)}
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-gray-400">
                <span className="font-semibold text-gray-500 dark:text-gray-300">{learnerName}</span>
                <span className="text-gray-300 dark:text-gray-600">•</span>
                <span>{courseTitle}</span>
              </p>
              <p className="mt-2 max-w-3xl text-sm text-gray-500 dark:text-gray-400">
                {t(LABELS.subtitle, lang)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <span>{learnerName}</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-300">#{userId}</span>
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  {courseTitle}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-900/20 dark:text-sky-300">
                  <UserRound className="h-3.5 w-3.5" />
                  {learnerStore}
                </span>
                {learnerStatus ? (
                  <StatusBadge label={learnerStatus.label} tone={learnerStatus.tone} />
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {courseId ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleOpenDailyDialog} className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-700">
              <CalendarDays className="mr-2 h-4 w-4" />
              {t(LABELS.add_daily, lang)}
            </Button>
            <Button onClick={handleOpenManualDialog} variant="outline" className="rounded-xl border-gray-200 bg-white shadow-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/80 dark:hover:bg-gray-800">
              <PencilLine className="mr-2 h-4 w-4" />
              {t(LABELS.add_manual, lang)}
            </Button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {gradebookLoading ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-28 rounded-2xl" />)
        ) : (
          <>
            <StatCard
              label={t(LABELS.score, lang)}
              value={scoreDisplay}
              icon={GraduationCap}
              gradient="linear-gradient(135deg, #34d399, #059669)"
              delay={100}
            />
            <StatCard
              label={courseId ? t(LABELS.progress, lang) : t(LABELS.courses_with_grade, lang)}
              value={progressDisplay}
              icon={UserRound}
              gradient="linear-gradient(135deg, #0ea5e9, #2563eb)"
              delay={200}
            />
            <StatCard
              label={t(LABELS.final_items, lang)}
              value={finalItemsCount}
              icon={ClipboardCheck}
              gradient="linear-gradient(135deg, #fbbf24, #d97706)"
              delay={300}
            />
            <StatCard
              label={t(LABELS.all_items, lang)}
              value={allItemsCount}
              icon={FileText}
              gradient="linear-gradient(135deg, #8b5cf6, #7c3aed)"
              delay={400}
            />
          </>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr),minmax(320px,0.85fr)]">
        <SectionShell
          title={t(LABELS.overview, lang)}
          description={t(LABELS.overview_desc, lang)}
        >
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <ContextTile label={t(LABELS.learner, lang)} value={learnerName} hint={`#${userId}`} />
            <ContextTile label={t(LABELS.store, lang)} value={learnerStore} />
            <ContextTile label={t(LABELS.context, lang)} value={courseId ? t(LABELS.course, lang) : t(LABELS.all_courses, lang)} hint={courseTitle} />
            <ContextTile label={t(LABELS.last_activity, lang)} value={formatGradeDate(overviewActivity, locale)} />
          </div>
        </SectionShell>

        <div
          className={cn(
            'relative overflow-hidden rounded-2xl border border-emerald-200/20 bg-gradient-to-br from-gray-900 via-slate-800 to-emerald-900 p-5 shadow-sm transition-all duration-700',
            mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
          )}
        >
          <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-12 left-0 h-32 w-32 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative flex h-full flex-col">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {t(LABELS.context, lang)}
            </div>
            <h2 className="mt-4 text-2xl font-semibold text-white">{courseTitle}</h2>
            <p className="mt-2 max-w-md text-sm text-white/70">{learnerName}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/60">{t(LABELS.score, lang)}</p>
                <p className="mt-2 text-2xl font-semibold text-white">{scoreDisplay}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/60">{courseId ? t(LABELS.progress, lang) : t(LABELS.courses_with_grade, lang)}</p>
                <p className="mt-2 text-2xl font-semibold text-white">{progressDisplay}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/60">{t(LABELS.final_items, lang)}</p>
                <p className="mt-2 text-2xl font-semibold text-white">{finalItemsCount}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/60">{t(LABELS.all_items, lang)}</p>
                <p className="mt-2 text-2xl font-semibold text-white">{allItemsCount}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <SectionShell
        title={t(LABELS.daily_journal, lang)}
        description={t(LABELS.daily_journal_desc, lang)}
        right={
          <div className="flex items-center gap-2">
            <StatusBadge
              label={hasDailyActivity ? t(LABELS.activity_yes, lang) : t(LABELS.activity_no, lang)}
              tone={hasDailyActivity ? 'emerald' : 'slate'}
            />
          </div>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
              <div className="relative w-full md:max-w-[260px]">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  id="daily-report-date"
                  type="date"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  className="h-11 rounded-xl border-gray-200 bg-white pl-10 shadow-sm transition-shadow duration-200 hover:shadow-md focus-visible:ring-2 focus-visible:ring-emerald-400/30 dark:border-gray-700 dark:bg-gray-800/80"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <ToolbarToggle
                  label={t(LABELS.filter_activity, lang)}
                  active={onlyDaysWithActivity}
                  onClick={() => setOnlyDaysWithActivity(prev => !prev)}
                />
                <ToolbarToggle
                  label={t(LABELS.filter_grades, lang)}
                  active={onlyDaysWithGrades}
                  onClick={() => setOnlyDaysWithGrades(prev => !prev)}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-slate-50/80 p-4 dark:border-gray-700/60 dark:bg-gray-900/40">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{t(LABELS.available_dates, lang)}</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t(LABELS.available_dates_desc, lang)}</p>
              </div>
              <CalendarDays className="h-5 w-5 text-gray-400" />
            </div>

            {dailyReportQuery.isLoading ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-32 rounded-full" />
                ))}
              </div>
            ) : availableDates.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {availableDates.map(item => {
                  const active = item.date === selectedDate
                  return (
                    <button
                      key={item.date}
                      type="button"
                      onClick={() => setSelectedDate(item.date)}
                      className={cn(
                        'rounded-full border px-3 py-2 text-left transition-colors',
                        active
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-200'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-emerald-200 hover:text-emerald-700 dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-200 dark:hover:border-emerald-700',
                      )}
                    >
                      <div className="text-sm font-semibold">{formatAvailableDateLabel(item.date, locale)}</div>
                      <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
                        {item.has_course_activity ? (
                          <span>{item.activity_count} {t(LABELS.filter_activity_short, lang).toLowerCase()}</span>
                        ) : null}
                        {item.has_daily_grades ? (
                          <span>{item.grade_count} {t(LABELS.filter_grades_short, lang).toLowerCase()}</span>
                        ) : null}
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="mt-4">
                <EmptyState
                  title={t(LABELS.no_available_dates, lang)}
                  description={t(LABELS.no_available_dates_desc, lang)}
                />
              </div>
            )}
          </div>

          {dailyReportQuery.isLoading ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <Skeleton className="h-[520px] rounded-2xl" />
              <Skeleton className="h-[520px] rounded-2xl" />
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              <div className="rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-emerald-50/60 p-5 shadow-sm dark:border-gray-700/60 dark:from-gray-900 dark:to-emerald-950/10">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{t(LABELS.day_activity, lang)}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {hasDailyActivity ? t(LABELS.activity_yes_desc, lang) : t(LABELS.activity_no_desc, lang)}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200">
                    <BookOpenCheck className="h-5 w-5" />
                  </div>
                </div>

                {activeCourses.length ? (
                  <div className="mt-4 space-y-3">
                    {activeCourses.map(item => (
                      <div key={item.course_id} className="rounded-xl border border-gray-100 bg-white/80 p-4 dark:border-gray-700/60 dark:bg-gray-900/70">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{resolveCourseTitle(item, lang)}</p>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {t(LABELS.activity_moment, lang)}: {formatGradeDate(resolveActivityMoment(item), locale)}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">
                              {item.progress_percent}%
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {t(LABELS.activity_count, lang)}: {item.activity_count}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 rounded-xl border border-emerald-100/80 bg-emerald-50/60 p-3 dark:border-emerald-900/30 dark:bg-emerald-950/10">
                          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-300">
                            <Clock3 className="h-3.5 w-3.5" />
                            {t(LABELS.day_events, lang)}
                          </div>
                          <div className="mt-3 space-y-2">
                            {item.events.map((event, index) => (
                              <div key={`${event.event_type}-${event.happened_at}-${index}`} className="rounded-lg border border-white/70 bg-white/90 p-3 dark:border-gray-700/60 dark:bg-gray-900/60">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                      {activityEventTitle(event, lang)}
                                    </p>
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                      {activityEventDescription(event, lang)}
                                    </p>
                                  </div>
                                  <span className="whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                    {formatDateTime(event.happened_at, locale)}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4">
                    <EmptyState
                      title={t(LABELS.active_courses_none, lang)}
                      description={t(LABELS.active_courses_none_desc, lang)}
                    />
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-violet-50/60 p-5 shadow-sm dark:border-gray-700/60 dark:from-gray-900 dark:to-violet-950/10">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{t(LABELS.daily_marks, lang)}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{courseId ? courseTitle : t(LABELS.all_courses, lang)}</p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-200">
                    <Star className="h-5 w-5" />
                  </div>
                </div>

                {dailyGrades.length ? (
                  <div className="mt-4 space-y-3">
                    {dailyGrades.map(item => (
                      <div key={item.id} className="rounded-xl border border-gray-100 bg-white/80 p-4 dark:border-gray-700/60 dark:bg-gray-900/70">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{resolveCourseTitle(item, lang)}</p>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{item.note?.trim() || '—'}</p>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                              {t(LABELS.saved_at, lang)}: {formatDateTime(item.updated_at, locale)}
                            </p>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {t(LABELS.history_by, lang)}: {item.graded_by_name || `#${item.graded_by}`}
                            </p>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className={`inline-flex min-w-14 items-center justify-center rounded-full border px-3 py-1 text-sm font-semibold ${dailyGradeClasses(item.grade_value)}`}>
                              {item.grade_value}/5
                            </span>
                            {canEditContext ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditDailyGrade(item)}
                                className="rounded-full px-3 text-gray-500 hover:text-emerald-700 dark:text-gray-300 dark:hover:text-emerald-300"
                              >
                                <PencilLine className="h-3.5 w-3.5" />
                                {t(LABELS.edit, lang)}
                              </Button>
                            ) : null}
                          </div>
                        </div>

                        <div className="mt-4 rounded-xl border border-violet-100/80 bg-violet-50/70 p-3 dark:border-violet-900/30 dark:bg-violet-950/10">
                          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-violet-700 dark:text-violet-300">
                            <History className="h-3.5 w-3.5" />
                            {t(LABELS.history_title, lang)}
                          </div>

                          {item.history.length ? (
                            <div className="mt-3 space-y-2">
                              {item.history.map(historyItem => (
                                <div key={historyItem.id} className="rounded-lg border border-white/80 bg-white/90 p-3 dark:border-gray-700/60 dark:bg-gray-900/60">
                                  <div className="flex items-start justify-between gap-3">
                                    <div>
                                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                        {historyActionLabel(historyItem.action, lang)}
                                      </p>
                                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        {t(LABELS.history_by, lang)}: {historyItem.changed_by_name || `#${historyItem.changed_by}`}
                                      </p>
                                    </div>
                                    <span className="whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                      {formatDateTime(historyItem.changed_at, locale)}
                                    </span>
                                  </div>
                                  <div className={cn('mt-3 grid gap-2', historyItem.previous_grade_value === null ? 'sm:grid-cols-1' : 'sm:grid-cols-2')}>
                                    {historyItem.previous_grade_value !== null ? (
                                      <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                                        <span className="text-gray-500 dark:text-gray-400">{t(LABELS.previous_value, lang)}:</span>{' '}
                                        <span className="font-semibold text-gray-900 dark:text-white">
                                          {historyItem.previous_grade_value}/5
                                        </span>
                                      </div>
                                    ) : null}
                                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                                      <span className="text-gray-500 dark:text-gray-400">{t(LABELS.new_value, lang)}:</span>{' '}
                                      <span className="font-semibold text-gray-900 dark:text-white">{historyItem.new_grade_value}/5</span>
                                    </div>
                                  </div>
                                  {(historyItem.previous_note?.trim() || historyItem.new_note?.trim()) ? (
                                    <div className={cn('mt-3 grid gap-2', historyItem.previous_note?.trim() ? 'sm:grid-cols-2' : 'sm:grid-cols-1')}>
                                      {historyItem.previous_note?.trim() ? (
                                        <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                                          <span className="text-gray-500 dark:text-gray-400">{t(LABELS.note_old, lang)}:</span>{' '}
                                          <span className="text-gray-900 dark:text-white">{historyItem.previous_note.trim()}</span>
                                        </div>
                                      ) : null}
                                      {historyItem.new_note?.trim() ? (
                                        <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                                          <span className="text-gray-500 dark:text-gray-400">{t(LABELS.note_new, lang)}:</span>{' '}
                                          <span className="text-gray-900 dark:text-white">{historyItem.new_note.trim()}</span>
                                        </div>
                                      ) : null}
                                    </div>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t(LABELS.history_empty, lang)}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4">
                    <EmptyState
                      title={t(LABELS.daily_grades_none, lang)}
                      description={t(LABELS.daily_grades_none_desc, lang)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </SectionShell>

      <SectionShell
        title={t(LABELS.journal, lang)}
        description={`${t(LABELS.journal_desc, lang)} ${learnerName} · ${courseTitle}`}
      >
        {gradebookLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-[18px]" />)}
          </div>
        ) : !gradebook?.entries?.length ? (
          <EmptyState title={t(LABELS.no_entries, lang)} description={t(LABELS.no_entries_desc, lang)} />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-100 dark:border-gray-700/70">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 dark:bg-slate-900/40 dark:hover:bg-slate-900/40">
                  <TableHead>{t(LABELS.source, lang)}</TableHead>
                  <TableHead>{t(LABELS.result, lang)}</TableHead>
                  <TableHead>{t(LABELS.status, lang)}</TableHead>
                  <TableHead>{t(LABELS.final, lang)}</TableHead>
                  <TableHead>{t(LABELS.note, lang)}</TableHead>
                  <TableHead>{t(LABELS.date, lang)}</TableHead>
                  {canEditContext ? <TableHead className="w-[120px] text-right">{t(LABELS.actions, lang)}</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {gradebook.entries.map(entry => {
                  const status = academicStatusMeta(entry.passed, lang)
                  const canEditManualEntry = canEditContext && entry.source_type === 'manual'
                  return (
                    <TableRow key={entry.id} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/10">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{sourceLabel(entry.source_type, lang)}</TableCell>
                      <TableCell><ScoreBadge score={entry.score_percent} /></TableCell>
                      <TableCell><StatusBadge label={status.label} tone={status.tone} /></TableCell>
                      <TableCell>
                        <StatusBadge label={entry.is_final ? t(LABELS.yes, lang) : t(LABELS.no, lang)} tone={entry.is_final ? 'emerald' : 'slate'} />
                      </TableCell>
                      <TableCell className="max-w-72 truncate">{entryNote(entry.metadata)}</TableCell>
                      <TableCell>{formatGradeDate(entry.graded_at, locale)}</TableCell>
                      {canEditContext ? (
                        <TableCell className="text-right">
                          {canEditManualEntry ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditManualGrade(entry)}
                              className="rounded-full px-3 text-gray-500 hover:text-emerald-700 dark:text-gray-300 dark:hover:text-emerald-300"
                            >
                              <PencilLine className="h-3.5 w-3.5" />
                              {t(LABELS.edit, lang)}
                            </Button>
                          ) : null}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionShell>

      {courseId ? (
        <>
          <Dialog open={dailyDialogOpen} onOpenChange={handleDailyDialogChange}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{t(editingDailyGradeId ? LABELS.daily_title_edit : LABELS.daily_title, lang)}</DialogTitle>
                <DialogDescription>{t(editingDailyGradeId ? LABELS.daily_desc_edit : LABELS.daily_desc, lang)}</DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="daily_grade_date">{t(LABELS.date_field, lang)}</Label>
                  <Input
                    id="daily_grade_date"
                    type="date"
                    value={dailyGradeDate}
                    onChange={e => setDailyGradeDate(e.target.value)}
                    disabled={Boolean(editingDailyGradeId)}
                  />
                </div>

                <div className="grid gap-2">
                  <Label>{t(LABELS.daily_grade_field, lang)}</Label>
                  <Select value={dailyGradeValue} onValueChange={setDailyGradeValue}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="4">4</SelectItem>
                      <SelectItem value="3">3</SelectItem>
                      <SelectItem value="2">2</SelectItem>
                      <SelectItem value="1">1</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="daily_note">{t(LABELS.note_field, lang)}</Label>
                  <Textarea
                    id="daily_note"
                    value={dailyNote}
                    onChange={e => setDailyNote(e.target.value)}
                    placeholder={t(LABELS.note_placeholder, lang)}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button onClick={handleSaveDailyGrade} disabled={createDailyGrade.isPending}>
                  {createDailyGrade.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {t(LABELS.save, lang)}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={manualDialogOpen} onOpenChange={handleManualDialogChange}>
            <DialogContent className="sm:max-w-xl">
              <DialogHeader>
                <DialogTitle>{t(editingManualEntryId ? LABELS.manual_title_edit : LABELS.manual_title, lang)}</DialogTitle>
                <DialogDescription>{t(editingManualEntryId ? LABELS.manual_desc_edit : LABELS.manual_desc, lang)}</DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="score_percent">{t(LABELS.score_field, lang)}</Label>
                  <Input
                    id="score_percent"
                    type="number"
                    min={0}
                    max={100}
                    value={manualScorePercent}
                    onChange={e => setManualScorePercent(e.target.value)}
                    placeholder={t(LABELS.score_placeholder, lang)}
                  />
                </div>

                <div className="grid gap-2">
                  <Label>{t(LABELS.passed_field, lang)}</Label>
                  <Select value={manualPassed} onValueChange={value => setManualPassed(value as 'passed' | 'failed' | 'pending')}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="passed">{t(LABELS.passed, lang)}</SelectItem>
                      <SelectItem value="failed">{t(LABELS.failed, lang)}</SelectItem>
                      <SelectItem value="pending">{t(LABELS.pending, lang)}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="weight">{t(LABELS.weight_field, lang)}</Label>
                    <Input
                      id="weight"
                      type="number"
                      min={0.1}
                      step={0.1}
                      value={manualWeight}
                      onChange={e => setManualWeight(e.target.value)}
                      placeholder={t(LABELS.weight_placeholder, lang)}
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="course_module_id">{t(LABELS.module_field, lang)}</Label>
                    <Input
                      id="course_module_id"
                      type="number"
                      min={1}
                      value={manualCourseModuleId}
                      onChange={e => setManualCourseModuleId(e.target.value)}
                      placeholder={t(LABELS.module_placeholder, lang)}
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="manual_note">{t(LABELS.note_field, lang)}</Label>
                  <Textarea
                    id="manual_note"
                    value={manualNote}
                    onChange={e => setManualNote(e.target.value)}
                    placeholder={t(LABELS.note_placeholder, lang)}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button onClick={handleSaveManualGrade} disabled={manualMutationPending}>
                  {manualMutationPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {t(LABELS.save, lang)}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : null}
    </div>
  )
}
