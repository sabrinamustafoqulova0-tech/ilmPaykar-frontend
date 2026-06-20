'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock3,
  GraduationCap,
  History,
  Trophy,
  Sparkles,
  Star,
} from 'lucide-react'

import { useLang } from '@/app/providers'
import { SurfaceCard, MetricCard, SectionHeading, ScoreBadge, StatusBadge, EmptyState, formatGradeDate } from '@/components/grades/gradebook-ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useMyCourseGrades, useMyDailyGrades, useMyGrades } from '@/lib/hooks/useGrades'
import { t } from '@/lib/utils/locale'

const LABELS = {
  title: { ru: 'Мои оценки', tj: 'Баҳои ман' },
  subtitle: { ru: 'Следите за итогами по курсам, последними проверками и своим учебным рейтингом.', tj: 'Натиҷаҳои курсҳо, санҷишҳои охирин ва рейтинги таълимиро пайгирӣ кунед.' },
  average: { ru: 'Средний балл', tj: 'Холҳои миёна' },
  courses: { ru: 'Курсов с оценкой', tj: 'Курсҳо бо баҳо' },
  graded_items: { ru: 'Все проверки', tj: 'Ҳамаи санҷишҳо' },
  final_entries: { ru: 'Итоговых оценок', tj: 'Баҳои ниҳоӣ' },
  daily_section: { ru: 'Оценки по дням', tj: 'Баҳоҳо аз рӯйи рӯз' },
  daily_desc: { ru: 'Выберите день и посмотрите свои дневные оценки и активность по курсам.', tj: 'Рӯзро интихоб кунед ва баҳои рӯзона ва фаъолияти худро аз рӯйи курсҳо бинед.' },
  day: { ru: 'День', tj: 'Рӯз' },
  available_dates: { ru: 'Дни с данными', tj: 'Рӯзҳо бо маълумот' },
  available_dates_desc: { ru: 'Быстрый переход к датам, где была активность или выставлялись оценки.', tj: 'Гузариши зуд ба санаҳое, ки фаъолият ё баҳо мавҷуд буд.' },
  day_grades: { ru: 'Оценки за день', tj: 'Баҳоҳои рӯз' },
  day_activity: { ru: 'Курсы в этот день', tj: 'Курсҳо дар ин рӯз' },
  day_events: { ru: 'События за день', tj: 'Рӯйдодҳои рӯз' },
  activity_yes: { ru: 'Учёба была', tj: 'Омӯзиш буд' },
  activity_no: { ru: 'Активности не было', tj: 'Фаъолият набуд' },
  activity_yes_desc: { ru: 'В этот день вы открывали или проходили курс.', tj: 'Дар ин рӯз шумо курсро кушодед ё гузаштед.' },
  activity_no_desc: { ru: 'На выбранную дату учебной активности не найдено.', tj: 'Барои санаи интихобшуда фаъолияти омӯзишӣ ёфт нашуд.' },
  no_day_grades: { ru: 'На этот день оценок нет', tj: 'Барои ин рӯз баҳо нест' },
  no_day_grades_desc: { ru: 'Выберите другую дату или дождитесь новой записи от преподавателя.', tj: 'Санаи дигарро интихоб кунед ё сабти нави омӯзгорро интизор шавед.' },
  no_day_courses: { ru: 'В этот день курсов не было', tj: 'Дар ин рӯз курсҳо набуданд' },
  no_day_courses_desc: { ru: 'Когда вы зайдёте в курс, активность появится здесь.', tj: 'Вақте ки шумо ба курс ворид мешавед, фаъолият дар ин ҷо пайдо мешавад.' },
  saved_at: { ru: 'Внесено', tj: 'Сабт шуд' },
  changed_by: { ru: 'Поставил', tj: 'Гузошт' },
  history_title: { ru: 'История изменений', tj: 'Таърихи тағйирот' },
  history_empty: { ru: 'История изменений пока пуста', tj: 'Таърихи тағйирот ҳоло холист' },
  history_created: { ru: 'Создано', tj: 'Сохта шуд' },
  history_updated: { ru: 'Изменено', tj: 'Тағйир дода шуд' },
  previous_value: { ru: 'Было', tj: 'Пештар' },
  new_value: { ru: 'Стало', tj: 'Шуд' },
  note_old: { ru: 'Старый комментарий', tj: 'Шарҳи пешина' },
  note_new: { ru: 'Новый комментарий', tj: 'Шарҳи нав' },
  last_activity: { ru: 'Последняя активность', tj: 'Фаъолияти охирин' },
  leaderboard: { ru: 'Учебный рейтинг', tj: 'Рейтинги таълимӣ' },
  leaderboard_desc: { ru: 'Посмотреть своё место среди учеников', tj: 'Дидани ҷой дар байни донишомӯзон' },
  courses_table: { ru: 'Курсы и итоги', tj: 'Курсҳо ва натиҷаҳо' },
  courses_desc: { ru: 'Сводка по каждому курсу с прогрессом и последней оценкой.', tj: 'Хулоса барои ҳар курс бо пешрафт ва баҳои охирин.' },
  recent_table: { ru: 'Последние проверки', tj: 'Санҷишҳои охирин' },
  recent_desc: { ru: 'Живой журнал последних проверенных элементов.', tj: 'Журнали зиндаи элементҳои охирин санҷидашуда.' },
  course: { ru: 'Курс', tj: 'Курс' },
  progress: { ru: 'Прогресс', tj: 'Пешрафт' },
  score: { ru: 'Оценка', tj: 'Баҳо' },
  items: { ru: 'Элементы', tj: 'Элементҳо' },
  source: { ru: 'Источник', tj: 'Манбаъ' },
  result: { ru: 'Результат', tj: 'Натиҷа' },
  date: { ru: 'Дата', tj: 'Сана' },
  details: { ru: 'Детали', tj: 'Тафсилот' },
  open: { ru: 'Открыть', tj: 'Кушодан' },
  no_courses: { ru: 'Пока нет курсов с рассчитанной оценкой', tj: 'Ҳоло курсҳо бо баҳои ҳисобшуда вуҷуд надоранд' },
  no_courses_desc: { ru: 'Когда по курсу появится финальный результат, он появится здесь.', tj: 'Вақте ки барои курс натиҷаи ниҳоӣ пайдо мешавад, он дар ин ҷо намоён мешавад.' },
  no_entries: { ru: 'Пока нет проверенных элементов', tj: 'Ҳоло элементҳои санҷидашуда вуҷуд надоранд' },
  no_entries_desc: { ru: 'После первых проверок здесь появится история оценивания.', tj: 'Пас аз санҷишҳои аввал таърихи баҳогузорӣ дар ин ҷо пайдо мешавад.' },
  quiz: { ru: 'Тест', tj: 'Тест' },
  assignment: { ru: 'Задание', tj: 'Вазифа' },
  scorm: { ru: 'SCORM', tj: 'SCORM' },
  h5p: { ru: 'H5P', tj: 'H5P' },
  manual: { ru: 'Ручная оценка', tj: 'Баҳои дастӣ' },
  passed: { ru: 'Сдано', tj: 'Гузашт' },
  failed: { ru: 'Не сдано', tj: 'Нагузашт' },
  pending: { ru: 'На проверке', tj: 'Дар санҷиш' },
  checked: { ru: 'Проверено', tj: 'Санҷида шуд' },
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

function entryStatus(entry: { passed: boolean | null }, lang: 'ru' | 'tj') {
  if (entry.passed === null) return { label: t(LABELS.pending, lang), tone: 'slate' as const }
  if (entry.passed) return { label: t(LABELS.passed, lang), tone: 'emerald' as const }
  return { label: t(LABELS.failed, lang), tone: 'rose' as const }
}

function dailyGradeClasses(gradeValue: number) {
  if (gradeValue >= 5) return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (gradeValue === 4) return 'border-sky-200 bg-sky-50 text-sky-700'
  if (gradeValue === 3) return 'border-amber-200 bg-amber-50 text-amber-700'
  return 'border-rose-200 bg-rose-50 text-rose-700'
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

function activityEventTitle(item: { title_ru: string; title_tj: string }, lang: 'ru' | 'tj') {
  return lang === 'tj' ? item.title_tj : item.title_ru
}

function activityEventDescription(item: { description_ru: string | null; description_tj: string | null }, lang: 'ru' | 'tj') {
  const value = lang === 'tj' ? item.description_tj : item.description_ru
  return value?.trim() ? value : '—'
}

function historyActionLabel(action: string, lang: 'ru' | 'tj') {
  if (action === 'created') return t(LABELS.history_created, lang)
  return t(LABELS.history_updated, lang)
}

export default function GradesPage() {
  const { lang } = useLang()
  const locale = lang === 'tj' ? 'tg-TJ' : 'ru-RU'
  const [selectedDate, setSelectedDate] = useState(todayInputValue)
  const { data: summary, isLoading: summaryLoading } = useMyGrades({ limit: 10 })
  const { data: courseGrades, isLoading: coursesLoading } = useMyCourseGrades()
  const { data: dailyReport, isLoading: dailyLoading } = useMyDailyGrades(selectedDate)

  const topCourse = courseGrades?.find(course => course.score !== null) ?? null

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 animate-in fade-in duration-500">
      <section className="relative overflow-hidden rounded-[34px] border border-emerald-100 bg-gradient-to-br from-emerald-600 via-green-500 to-teal-500 p-6 text-white shadow-xl shadow-emerald-500/20 md:p-8">
        <div className="absolute -top-14 -right-12 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_20%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.25),transparent_22%)]" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-white/15 text-white shadow-lg backdrop-blur-sm">
                <GraduationCap className="h-7 w-7" />
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-50/90">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t(LABELS.checked, lang)}
                </p>
                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{t(LABELS.title, lang)}</h1>
              </div>
            </div>

            <p className="max-w-2xl text-sm leading-relaxed text-emerald-50/85 md:text-base">
              {t(LABELS.subtitle, lang)}
            </p>

            <div className="flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur-sm">
                <BookOpen className="h-3.5 w-3.5" />
                {summary?.courses_with_grade ?? 0} {t(LABELS.courses, lang).toLowerCase()}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur-sm">
                <ClipboardCheck className="h-3.5 w-3.5" />
                {summary?.final_entries_count ?? 0} {t(LABELS.final_entries, lang).toLowerCase()}
              </span>
              {topCourse ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur-sm">
                  <Trophy className="h-3.5 w-3.5" />
                  {lang === 'tj' ? topCourse.course_title_tj : topCourse.course_title_ru}
                </span>
              ) : null}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
            <div className="rounded-[24px] border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-50/70">{t(LABELS.average, lang)}</p>
              <p className="mt-3 text-3xl font-bold">{summary?.average_score ?? '—'}</p>
              <p className="mt-1 text-xs text-emerald-50/70">{t(LABELS.leaderboard_desc, lang)}</p>
            </div>
            <Link href="/grades/leaderboard">
              <div className="group flex h-full flex-col justify-between rounded-[24px] border border-white/20 bg-gray-950/20 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gray-950/30">
                <div className="flex h-11 w-11 items-center justify-center rounded-[16px] bg-white/15">
                  <Trophy className="h-5 w-5" />
                </div>
                <div className="mt-8">
                  <p className="text-lg font-semibold">{t(LABELS.leaderboard, lang)}</p>
                  <div className="mt-2 inline-flex items-center gap-1 text-sm text-emerald-50/85">
                    {t(LABELS.open, lang)}
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-[26px]" />)
        ) : (
          <>
            <MetricCard label={t(LABELS.average, lang)} value={summary?.average_score ?? '—'} icon={GraduationCap} tone="emerald" />
            <MetricCard label={t(LABELS.courses, lang)} value={summary?.courses_with_grade ?? 0} icon={BookOpen} tone="sky" />
            <MetricCard label={t(LABELS.graded_items, lang)} value={summary?.graded_items_count ?? 0} icon={ClipboardCheck} tone="amber" />
            <MetricCard label={t(LABELS.final_entries, lang)} value={summary?.final_entries_count ?? 0} icon={Trophy} tone="violet" />
          </>
        )}
      </div>

      <SurfaceCard>
        <SectionHeading
          title={t(LABELS.daily_section, lang)}
          description={t(LABELS.daily_desc, lang)}
        />
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid gap-2">
              <Label htmlFor="learner-daily-date">{t(LABELS.day, lang)}</Label>
              <Input
                id="learner-daily-date"
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="w-full min-w-[220px] rounded-2xl md:w-[260px]"
              />
            </div>
            <StatusBadge
              label={dailyReport?.had_course_activity ? t(LABELS.activity_yes, lang) : t(LABELS.activity_no, lang)}
              tone={dailyReport?.had_course_activity ? 'emerald' : 'slate'}
            />
          </div>

          <div className="rounded-[24px] border border-gray-100 bg-slate-50/80 p-4 dark:border-gray-800 dark:bg-slate-900/40">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{t(LABELS.available_dates, lang)}</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t(LABELS.available_dates_desc, lang)}</p>
              </div>
              <CalendarDays className="h-5 w-5 text-gray-400" />
            </div>

            {dailyLoading ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-32 rounded-full" />
                ))}
              </div>
            ) : dailyReport?.available_dates?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {dailyReport.available_dates.map(item => {
                  const active = item.date === selectedDate
                  return (
                    <button
                      key={item.date}
                      type="button"
                      onClick={() => setSelectedDate(item.date)}
                      className={
                        active
                          ? 'rounded-full border border-emerald-300 bg-emerald-50 px-3 py-2 text-left text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-200'
                          : 'rounded-full border border-gray-200 bg-white px-3 py-2 text-left text-gray-700 transition-colors hover:border-emerald-200 hover:text-emerald-700 dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-200 dark:hover:border-emerald-700'
                      }
                    >
                      <div className="text-sm font-semibold">{item.date}</div>
                      <div className="mt-1 text-[11px]">
                        {item.activity_count > 0 ? `${item.activity_count} ${t(LABELS.day_events, lang).toLowerCase()}` : `${item.grade_count} ${t(LABELS.day_grades, lang).toLowerCase()}`}
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>

          {dailyLoading ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <Skeleton className="h-[520px] rounded-[26px]" />
              <Skeleton className="h-[520px] rounded-[26px]" />
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              <div className="rounded-[28px] border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm dark:border-emerald-900/40 dark:from-emerald-950/20 dark:to-slate-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{t(LABELS.day_activity, lang)}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {dailyReport?.had_course_activity ? t(LABELS.activity_yes_desc, lang) : t(LABELS.activity_no_desc, lang)}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200">
                    <CalendarDays className="h-5 w-5" />
                  </div>
                </div>

                {dailyReport?.active_courses?.length ? (
                  <div className="mt-4 space-y-3">
                    {dailyReport.active_courses.map(item => (
                      <div key={item.course_id} className="rounded-[20px] border border-emerald-100 bg-white/80 p-4 dark:border-emerald-900/30 dark:bg-slate-950/60">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{resolveCourseTitle(item, lang)}</p>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {t(LABELS.last_activity, lang)}: {formatGradeDate(resolveActivityMoment(item), locale)}
                            </p>
                          </div>
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">
                            {item.progress_percent}%
                          </span>
                        </div>

                        <div className="mt-4 rounded-[18px] border border-emerald-100/80 bg-emerald-50/70 p-3 dark:border-emerald-900/30 dark:bg-emerald-950/10">
                          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-300">
                            <Clock3 className="h-3.5 w-3.5" />
                            {t(LABELS.day_events, lang)}
                          </div>
                          <div className="mt-3 space-y-2">
                            {item.events.map((event, index) => (
                              <div key={`${event.event_type}-${event.happened_at}-${index}`} className="rounded-[16px] border border-white/80 bg-white/90 p-3 dark:border-gray-800 dark:bg-slate-950/60">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{activityEventTitle(event, lang)}</p>
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{activityEventDescription(event, lang)}</p>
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
                      title={t(LABELS.no_day_courses, lang)}
                      description={t(LABELS.no_day_courses_desc, lang)}
                    />
                  </div>
                )}
              </div>

              <div className="rounded-[28px] border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm dark:border-violet-900/40 dark:from-violet-950/20 dark:to-slate-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{t(LABELS.day_grades, lang)}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{dailyReport?.date ?? selectedDate}</p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-200">
                    <Star className="h-5 w-5" />
                  </div>
                </div>

                {dailyReport?.daily_grades?.length ? (
                  <div className="mt-4 space-y-3">
                    {dailyReport.daily_grades.map(item => (
                      <div key={item.id} className="rounded-[20px] border border-violet-100 bg-white/80 p-4 dark:border-violet-900/30 dark:bg-slate-950/60">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{resolveCourseTitle(item, lang)}</p>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {item.note?.trim() || '—'}
                            </p>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                              {t(LABELS.saved_at, lang)}: {formatDateTime(item.updated_at, locale)}
                            </p>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {t(LABELS.changed_by, lang)}: {item.graded_by_name || `#${item.graded_by}`}
                            </p>
                          </div>
                          <span className={`inline-flex min-w-14 items-center justify-center rounded-full border px-3 py-1 text-sm font-semibold ${dailyGradeClasses(item.grade_value)}`}>
                            {item.grade_value}/5
                          </span>
                        </div>

                        <div className="mt-4 rounded-[18px] border border-violet-100/80 bg-violet-50/70 p-3 dark:border-violet-900/30 dark:bg-violet-950/10">
                          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-violet-700 dark:text-violet-300">
                            <History className="h-3.5 w-3.5" />
                            {t(LABELS.history_title, lang)}
                          </div>

                          {item.history.length ? (
                            <div className="mt-3 space-y-2">
                              {item.history.map(historyItem => (
                                <div key={historyItem.id} className="rounded-[16px] border border-white/80 bg-white/90 p-3 dark:border-gray-800 dark:bg-slate-950/60">
                                  <div className="flex items-start justify-between gap-3">
                                    <div>
                                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{historyActionLabel(historyItem.action, lang)}</p>
                                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        {t(LABELS.changed_by, lang)}: {historyItem.changed_by_name || `#${historyItem.changed_by}`}
                                      </p>
                                    </div>
                                    <span className="whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                      {formatDateTime(historyItem.changed_at, locale)}
                                    </span>
                                  </div>
                                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                    <div className="rounded-[14px] bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                                      <span className="text-gray-500 dark:text-gray-400">{t(LABELS.previous_value, lang)}:</span>{' '}
                                      <span className="font-semibold text-gray-900 dark:text-white">
                                        {historyItem.previous_grade_value === null ? '—' : `${historyItem.previous_grade_value}/5`}
                                      </span>
                                    </div>
                                    <div className="rounded-[14px] bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                                      <span className="text-gray-500 dark:text-gray-400">{t(LABELS.new_value, lang)}:</span>{' '}
                                      <span className="font-semibold text-gray-900 dark:text-white">{historyItem.new_grade_value}/5</span>
                                    </div>
                                  </div>
                                  {(historyItem.previous_note || historyItem.new_note) ? (
                                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                      <div className="rounded-[14px] bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                                        <span className="text-gray-500 dark:text-gray-400">{t(LABELS.note_old, lang)}:</span>{' '}
                                        <span className="text-gray-900 dark:text-white">{historyItem.previous_note?.trim() || '—'}</span>
                                      </div>
                                      <div className="rounded-[14px] bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                                        <span className="text-gray-500 dark:text-gray-400">{t(LABELS.note_new, lang)}:</span>{' '}
                                        <span className="text-gray-900 dark:text-white">{historyItem.new_note?.trim() || '—'}</span>
                                      </div>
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
                      title={t(LABELS.no_day_grades, lang)}
                      description={t(LABELS.no_day_grades_desc, lang)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeading
          title={t(LABELS.courses_table, lang)}
          description={t(LABELS.courses_desc, lang)}
        />
        <div className="p-6">
          {coursesLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-[18px]" />)}
            </div>
          ) : !courseGrades?.length ? (
            <EmptyState
              title={t(LABELS.no_courses, lang)}
              description={t(LABELS.no_courses_desc, lang)}
            />
          ) : (
            <div className="overflow-hidden rounded-[24px] border border-gray-100 dark:border-gray-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80 dark:bg-slate-900/40">
                    <TableHead>{t(LABELS.course, lang)}</TableHead>
                    <TableHead>{t(LABELS.progress, lang)}</TableHead>
                    <TableHead>{t(LABELS.score, lang)}</TableHead>
                    <TableHead>{t(LABELS.items, lang)}</TableHead>
                    <TableHead>{t(LABELS.date, lang)}</TableHead>
                    <TableHead className="text-right">{t(LABELS.details, lang)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courseGrades.map(course => (
                    <TableRow key={course.course_id} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/10">
                      <TableCell className="min-w-[220px]">
                        <div className="font-medium text-gray-900 dark:text-white">{lang === 'tj' ? course.course_title_tj : course.course_title_ru}</div>
                        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{course.completed_modules}/{course.total_modules}</div>
                      </TableCell>
                      <TableCell>{course.progress_percent}%</TableCell>
                      <TableCell><ScoreBadge score={course.score} /></TableCell>
                      <TableCell>{course.graded_items_count}</TableCell>
                      <TableCell>{formatGradeDate(course.last_graded_at, locale)}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="sm" className="rounded-full">
                          <Link href={`/grades/${course.course_id}`}>{t(LABELS.open, lang)}</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeading
          title={t(LABELS.recent_table, lang)}
          description={t(LABELS.recent_desc, lang)}
        />
        <div className="p-6">
          {summaryLoading ? (
            <div className="grid gap-3 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-[22px]" />)}
            </div>
          ) : !summary?.entries?.length ? (
            <EmptyState
              title={t(LABELS.no_entries, lang)}
              description={t(LABELS.no_entries_desc, lang)}
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {summary.entries.map(entry => {
                const status = entryStatus(entry, lang)
                return (
                  <div
                    key={entry.id}
                    className="rounded-[24px] border border-gray-100 bg-gradient-to-br from-white to-slate-50/70 p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:from-gray-900 dark:to-slate-900/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{sourceLabel(entry.source_type, lang)}</p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{formatGradeDate(entry.graded_at, locale)}</p>
                      </div>
                      <ScoreBadge score={entry.score_percent} />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <StatusBadge label={status.label} tone={status.tone} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </SurfaceCard>
    </div>
  )
}
