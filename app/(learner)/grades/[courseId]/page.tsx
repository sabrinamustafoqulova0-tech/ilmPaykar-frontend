'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Sparkles,
} from 'lucide-react'

import { useLang } from '@/app/providers'
import { SurfaceCard, MetricCard, SectionHeading, ScoreBadge, StatusBadge, EmptyState, formatGradeDate } from '@/components/grades/gradebook-ui'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useCourse } from '@/lib/hooks/useCourses'
import { useMyCourseGrades, useMyGrades } from '@/lib/hooks/useGrades'
import { t } from '@/lib/utils/locale'

const LABELS = {
  back: { ru: 'Назад к оценкам', tj: 'Бозгашт ба баҳоҳо' },
  subtitle: { ru: 'Детальный журнал оценивания по выбранному курсу.', tj: 'Журнали муфассали баҳогузорӣ барои курси интихобшуда.' },
  score: { ru: 'Итоговый балл', tj: 'Холи ниҳоӣ' },
  progress: { ru: 'Прогресс курса', tj: 'Пешрафти курс' },
  items: { ru: 'Проверено элементов', tj: 'Элементҳои санҷидашуда' },
  entries: { ru: 'Журнал оценок', tj: 'Журнали баҳоҳо' },
  entries_desc: { ru: 'История всех проверенных элементов по этому курсу.', tj: 'Таърихи ҳамаи элементҳои санҷидашуда барои ин курс.' },
  source: { ru: 'Источник', tj: 'Манбаъ' },
  result: { ru: 'Результат', tj: 'Натиҷа' },
  status: { ru: 'Статус', tj: 'Ҳолат' },
  date: { ru: 'Дата', tj: 'Сана' },
  no_entries: { ru: 'Для этого курса пока нет записей в журнале', tj: 'Барои ин курс ҳоло сабтҳо дар журнал нестанд' },
  no_entries_desc: { ru: 'Когда преподаватель или система выставят оценку, история появится здесь.', tj: 'Вақте ки омӯзгор ё система баҳо мегузорад, таърих дар ин ҷо пайдо мешавад.' },
  quiz: { ru: 'Тест', tj: 'Тест' },
  assignment: { ru: 'Задание', tj: 'Вазифа' },
  scorm: { ru: 'SCORM', tj: 'SCORM' },
  h5p: { ru: 'H5P', tj: 'H5P' },
  manual: { ru: 'Ручная оценка', tj: 'Баҳои дастӣ' },
  passed: { ru: 'Сдано', tj: 'Гузашт' },
  failed: { ru: 'Не сдано', tj: 'Нагузашт' },
  pending: { ru: 'На проверке', tj: 'Дар санҷиш' },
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

function statusMeta(passed: boolean | null, lang: 'ru' | 'tj') {
  if (passed === null) return { label: t(LABELS.pending, lang), tone: 'slate' as const }
  if (passed) return { label: t(LABELS.passed, lang), tone: 'emerald' as const }
  return { label: t(LABELS.failed, lang), tone: 'rose' as const }
}

export default function CourseGradesPage() {
  const params = useParams<{ courseId: string }>()
  const courseId = Number(params.courseId)
  const { lang } = useLang()
  const locale = lang === 'tj' ? 'tg-TJ' : 'ru-RU'

  const { data: course } = useCourse(courseId)
  const { data: summaryList, isLoading: summaryLoading } = useMyCourseGrades()
  const { data: gradebook, isLoading: gradebookLoading } = useMyGrades({ course_id: courseId, limit: 100 })

  const courseSummary = summaryList?.find(item => item.course_id === courseId)
  const title = course
    ? (lang === 'tj' ? course.title_tj : course.title_ru)
    : courseSummary
      ? (lang === 'tj' ? courseSummary.course_title_tj : courseSummary.course_title_ru)
      : `#${courseId}`

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 animate-in fade-in duration-500">
      <Button asChild variant="ghost" size="sm" className="w-fit rounded-full">
        <Link href="/grades">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t(LABELS.back, lang)}
        </Link>
      </Button>

      <section className="relative overflow-hidden rounded-[34px] border border-sky-100 bg-gradient-to-br from-sky-600 via-cyan-500 to-emerald-500 p-6 text-white shadow-xl shadow-sky-500/20 md:p-8">
        <div className="absolute -top-14 -right-12 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-white/15 shadow-lg backdrop-blur-sm">
                <BookOpen className="h-7 w-7" />
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-medium text-sky-50/90">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t(LABELS.entries, lang)}
                </p>
                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
              </div>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-sky-50/85 md:text-base">{t(LABELS.subtitle, lang)}</p>
          </div>

          <div className="rounded-[24px] border border-white/20 bg-white/10 p-4 backdrop-blur-sm lg:w-[280px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-50/70">{t(LABELS.score, lang)}</p>
            <p className="mt-3 text-3xl font-bold">{courseSummary?.score ?? '—'}</p>
            <p className="mt-1 text-xs text-sky-50/70">{t(LABELS.items, lang)}: {courseSummary?.graded_items_count ?? 0}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        {summaryLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-[26px]" />)
        ) : (
          <>
            <MetricCard label={t(LABELS.score, lang)} value={courseSummary?.score ?? '—'} icon={GraduationCap} tone="emerald" />
            <MetricCard label={t(LABELS.progress, lang)} value={`${courseSummary?.progress_percent ?? 0}%`} icon={BookOpen} tone="sky" />
            <MetricCard label={t(LABELS.items, lang)} value={courseSummary?.graded_items_count ?? 0} icon={ClipboardCheck} tone="amber" />
          </>
        )}
      </div>

      <SurfaceCard>
        <SectionHeading
          title={t(LABELS.entries, lang)}
          description={t(LABELS.entries_desc, lang)}
        />
        <div className="p-6">
          {gradebookLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-[18px]" />)}
            </div>
          ) : !gradebook?.entries?.length ? (
            <EmptyState
              title={t(LABELS.no_entries, lang)}
              description={t(LABELS.no_entries_desc, lang)}
            />
          ) : (
            <div className="overflow-hidden rounded-[24px] border border-gray-100 dark:border-gray-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80 dark:bg-slate-900/40">
                    <TableHead>{t(LABELS.source, lang)}</TableHead>
                    <TableHead>{t(LABELS.result, lang)}</TableHead>
                    <TableHead>{t(LABELS.status, lang)}</TableHead>
                    <TableHead>{t(LABELS.date, lang)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gradebook.entries.map(entry => {
                    const status = statusMeta(entry.passed, lang)
                    return (
                      <TableRow key={entry.id} className="hover:bg-sky-50/40 dark:hover:bg-sky-950/10">
                        <TableCell className="font-medium text-gray-900 dark:text-white">{sourceLabel(entry.source_type, lang)}</TableCell>
                        <TableCell><ScoreBadge score={entry.score_percent} /></TableCell>
                        <TableCell><StatusBadge label={status.label} tone={status.tone} /></TableCell>
                        <TableCell>{formatGradeDate(entry.graded_at, locale)}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </SurfaceCard>
    </div>
  )
}
