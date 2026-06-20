'use client'

import { GamificationProfile } from '@/lib/types/gamification'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatPoints } from '@/lib/utils/format'
import { t, Lang } from '@/lib/utils/locale'
import { Trophy, Zap, Target } from 'lucide-react'

const LABELS = {
  level:          { ru: 'Уровень',                      tj: 'Сатҳ' },
  progress:       { ru: 'Прогресс до следующего уровня', tj: 'Пешрафт то сатҳи навбатӣ' },
  total_points:   { ru: 'Всего баллов',                  tj: 'Ҳамагӣ балл' },
  available:      { ru: 'Доступно',                      tj: 'Дастрас' },
  points_label:   { ru: 'баллов',                        tj: 'балл' },
}

interface PointsCardProps {
  profile: GamificationProfile
  lang: Lang
}

export function PointsCard({ profile, lang }: PointsCardProps) {
  const levelName = (lang === 'tj' && profile.level_name_tj)
    ? profile.level_name_tj
    : profile.level_name_ru ?? `${t(LABELS.level, lang)} ${profile.level}`

  return (
    <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-indigo-100 text-sm">{t(LABELS.level, lang)} {profile.level}</p>
            <p className="text-2xl font-bold mt-1">{levelName}</p>
          </div>
          <Trophy className="h-10 w-10 text-yellow-300" />
        </div>

        <div className="mt-6">
          <div className="flex justify-between text-sm text-indigo-100 mb-2">
            <span>{t(LABELS.progress, lang)}</span>
            <span>{Math.round(profile.progress_to_next)}%</span>
          </div>
          <Progress value={profile.progress_to_next} className="h-2 bg-indigo-400" />
          {profile.next_level_points && (
            <p className="text-xs text-indigo-200 mt-1">
              {formatPoints(profile.total_points)} / {formatPoints(profile.next_level_points)} {t(LABELS.points_label, lang)}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 mt-6">
          <div className="bg-white/10 rounded-xl p-3">
            <div className="flex items-center gap-2 text-indigo-100 text-xs mb-1">
              <Zap className="h-3 w-3" /> {t(LABELS.total_points, lang)}
            </div>
            <p className="font-bold text-lg">{formatPoints(profile.total_points)}</p>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="flex items-center gap-2 text-indigo-100 text-xs mb-1">
              <Target className="h-3 w-3" /> {t(LABELS.available, lang)}
            </div>
            <p className="font-bold text-lg">{formatPoints(profile.available_points)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
