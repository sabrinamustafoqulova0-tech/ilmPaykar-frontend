'use client'

import { Achievement } from '@/lib/types/gamification'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { formatDate } from '@/lib/utils/format'
import { Award, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

export function AchievementCard({ achievement }: { achievement: Achievement }) {
  const { lang } = useLang()
  const earned = achievement.is_earned
  const iconLooksLikeImage = !!achievement.icon_url && /^(https?:)?\/\/|^\//.test(achievement.icon_url)
  const imageSrc = achievement.badge_url || (iconLooksLikeImage ? achievement.icon_url : null)
  const textIcon = !imageSrc && achievement.icon_url ? achievement.icon_url : null

  return (
    <Card className={cn('transition-all', !earned && 'opacity-50 grayscale')}>
      <CardContent className="p-4 flex gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center flex-shrink-0 relative">
          {imageSrc ? (
            <img src={imageSrc} alt="" className="w-8 h-8 object-contain" />
          ) : textIcon ? (
            <span className="text-2xl leading-none" aria-hidden="true">{textIcon}</span>
          ) : (
            <Award className="h-6 w-6 text-white" />
          )}
          {!earned && (
            <div className="absolute inset-0 bg-black/30 rounded-xl flex items-center justify-center">
              <Lock className="h-4 w-4 text-white" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">
            {t({ ru: achievement.name_ru, tj: achievement.name_tj }, lang)}
          </p>
          <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">
            {t({ ru: achievement.description_ru, tj: achievement.description_tj }, lang)}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="secondary" className="text-xs">+{achievement.points_reward} {t({ ru: 'баллов', tj: 'балл' }, lang)}</Badge>
            {earned && achievement.earned_at && (
              <span className="text-xs text-green-600">{formatDate(achievement.earned_at)}</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
