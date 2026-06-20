'use client'

import { Course } from '@/lib/types/course'
import { Progress } from '@/components/ui/progress'
import { BookOpen, Clock, Users, Play, Video, FileBox } from 'lucide-react'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import Link from 'next/link'

interface CourseCardProps {
  course: Course
  progress?: number
  linkPrefix?: string
}

const STATUS_LABELS: Record<string, { label: { ru: string; tj: string }; color: string }> = {
  published: {
    label: { ru: 'Опубликован', tj: 'Нашр шуд' },
    color: 'bg-emerald-500/90 text-white',
  },
  draft: {
    label: { ru: 'Черновик', tj: 'Пешнавис' },
    color: 'bg-gray-500/90 text-white',
  },
  archived: {
    label: { ru: 'Архив', tj: 'Бойгонӣ' },
    color: 'bg-orange-500/90 text-white',
  },
}

const TYPE_ICON: Record<string, React.ReactNode> = {
  video: <Video className="h-3 w-3" />,
  scorm: <FileBox className="h-3 w-3" />,
  standard: <BookOpen className="h-3 w-3" />,
}

const LABELS = {
  minutes: { ru: 'мин', tj: 'д.' },
  modules: { ru: 'модулей', tj: 'модулҳо' },
  progress: { ru: 'Прогресс', tj: 'Пешрафт' },
}

export function CourseCard({ course, progress, linkPrefix = '/courses' }: CourseCardProps) {
  const { lang } = useLang()
  const status = STATUS_LABELS[course.status] ?? STATUS_LABELS.draft

  return (
    <Link href={`${linkPrefix}/${course.id}`}>
      <div className="group h-full rounded-2xl border-2 border-white dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden hover:shadow-xl hover:border-emerald-200 dark:hover:border-emerald-800 hover:-translate-y-1 transition-all duration-400 cursor-pointer">
        {/* Cover */}
        <div className="relative aspect-video bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 overflow-hidden">
          {(course.cover_url || course.thumbnail_url) ? (
            <img
              src={(course.cover_url || course.thumbnail_url)!}
              alt={course.title_ru}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100/80 dark:bg-emerald-900/40 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <BookOpen className="h-8 w-8 text-emerald-400 dark:text-emerald-600" />
              </div>
            </div>
          )}

          {/* Play overlay on hover */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 transition-all duration-300 shadow-lg">
              <Play className="h-5 w-5 text-emerald-600 dark:text-emerald-400 ml-0.5" />
            </div>
          </div>

          {/* Status badge */}
          {course.status !== 'published' && (
            <span className={`absolute top-2.5 right-2.5 text-[10px] px-2 py-0.5 rounded-lg font-semibold backdrop-blur-sm ${status.color}`}>
              {t(status.label, lang)}
            </span>
          )}

          {/* Course type badge */}
          <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-lg bg-black/40 text-white backdrop-blur-sm">
            {TYPE_ICON[course.course_type] || TYPE_ICON.standard}
            {course.course_type === 'video' ? 'Видео' : course.course_type === 'scorm' ? 'SCORM' : 'Курс'}
          </span>

          {/* Progress bar at bottom of cover */}
          {progress !== undefined && progress > 0 && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/20">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-300 min-h-[2.5rem]">
            {t({ ru: course.title_ru, tj: course.title_tj }, lang)}
          </h3>

          {(course.description_ru || course.short_description_ru) && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5 line-clamp-2">
              {t({ ru: course.short_description_ru || course.description_ru || '', tj: course.description_tj }, lang)}
            </p>
          )}

          <div className="flex items-center gap-3 mt-3 text-xs text-gray-400 dark:text-gray-500">
            {(course.duration_minutes || course.estimated_minutes > 0) && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {course.duration_minutes || course.estimated_minutes} {t(LABELS.minutes, lang)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <BookOpen className="h-3 w-3" />
              {course.modules_count} {t(LABELS.modules, lang)}
            </span>
            {course.enrolled_count !== undefined && course.enrolled_count > 0 && (
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                {course.enrolled_count}
              </span>
            )}
          </div>

          {progress !== undefined && (
            <div className="mt-3">
              <div className="flex justify-between text-[10px] text-gray-400 dark:text-gray-500 mb-1">
                <span>{t(LABELS.progress, lang)}</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
