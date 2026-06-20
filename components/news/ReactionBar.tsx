'use client'

import { ReactionType, NewsPost } from '@/lib/types/news'
import { useReact } from '@/lib/hooks/useNews'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: 'like', emoji: '👍', label: 'Нравится' },
  { type: 'love', emoji: '❤️', label: 'Люблю' },
  { type: 'celebrate', emoji: '🎉', label: 'Отлично' },
  { type: 'insightful', emoji: '💡', label: 'Полезно' },
  { type: 'curious', emoji: '🤔', label: 'Интересно' },
]

interface ReactionBarProps {
  post: NewsPost
}

export function ReactionBar({ post }: ReactionBarProps) {
  const react = useReact()
  const reactionCounts = REACTIONS.reduce((acc, { type }) => {
    acc[type] = post.reactions?.[type] ?? post.reactions_summary?.find(item => item.reaction_type === type)?.count ?? 0
    return acc
  }, {} as Record<ReactionType, number>)

  const handleReaction = async (type: ReactionType) => {
    try {
      const newReaction = post.my_reaction === type ? null : type
      await react.mutateAsync({ id: post.id, reaction: newReaction })
    } catch {
      toast.error('Ошибка')
    }
  }

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {REACTIONS.map(({ type, emoji, label }) => {
        const count = reactionCounts[type] ?? 0
        const isActive = post.my_reaction === type
        return (
          <button
            key={type}
            onClick={() => handleReaction(type)}
            title={label}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-sm transition-all border',
              isActive
                ? 'bg-indigo-100 border-indigo-300 text-indigo-700 dark:bg-indigo-900 dark:border-indigo-700'
                : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100 dark:bg-gray-800 dark:border-gray-700'
            )}
          >
            <span>{emoji}</span>
            {count > 0 && <span className="text-xs font-medium">{count}</span>}
          </button>
        )
      })}
    </div>
  )
}
