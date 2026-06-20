'use client'

import { LeaderboardEntry } from '@/lib/types/gamification'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { formatPoints } from '@/lib/utils/format'
import { useAuthStore } from '@/lib/stores/auth'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { cn } from '@/lib/utils'
import { Trophy } from 'lucide-react'

const RANK_COLORS = ['text-yellow-500', 'text-gray-400', 'text-amber-600']
const RANK_MEDALS = ['🥇', '🥈', '🥉']

const LABELS = {
  no_data:      { ru: 'Нет данных',   tj: 'Маълумот нест' },
  you:          { ru: 'Вы',           tj: 'Шумо' },
  level_short:  { ru: 'Ур.',          tj: 'Сатҳ' },
  points:       { ru: 'баллов',       tj: 'балл' },
}

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  const { user } = useAuthStore()
  const { lang } = useLang()

  if (entries.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Trophy className="h-10 w-10 mx-auto mb-2 opacity-30" />
        <p>{t(LABELS.no_data, lang)}</p>
      </div>
    )
  }

  return (
    <div className="divide-y">
      {entries.map(entry => {
        const isMe = entry.user_id === user?.id
        const medal = RANK_MEDALS[entry.rank - 1]
        const name = entry.user_name || '—'

        return (
          <div
            key={entry.user_id}
            className={cn(
              'flex items-center gap-3 py-3 px-4',
              isMe && 'bg-indigo-50 dark:bg-indigo-950 rounded-xl'
            )}
          >
            <div className="w-8 text-center">
              {medal ? (
                <span className="text-lg">{medal}</span>
              ) : (
                <span className={cn('font-bold text-sm', RANK_COLORS[entry.rank - 1] ?? 'text-gray-500')}>
                  #{entry.rank}
                </span>
              )}
            </div>

            <Avatar className="h-9 w-9">
              <AvatarImage src={entry.avatar_url ?? undefined} />
              <AvatarFallback className="text-sm">{name[0]}</AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-sm truncate">{name}</p>
                {isMe && <Badge className="text-xs bg-indigo-100 text-indigo-700">{t(LABELS.you, lang)}</Badge>}
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                {entry.store_name && <span>{entry.store_name}</span>}
                {entry.level > 0 && <span>· {t(LABELS.level_short, lang)} {entry.level}</span>}
              </div>
            </div>

            <div className="text-right">
              <p className="font-bold text-sm">{formatPoints(entry.points)}</p>
              <p className="text-xs text-gray-400">{t(LABELS.points, lang)}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
