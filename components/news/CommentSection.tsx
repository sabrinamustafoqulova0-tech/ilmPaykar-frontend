'use client'

import { useState } from 'react'
import { useNewsComments, useAddComment } from '@/lib/hooks/useNews'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRelative } from '@/lib/utils/format'
import { MessageCircle, Reply } from 'lucide-react'
import { toast } from 'sonner'
import { NewsComment } from '@/lib/types/news'

interface CommentSectionProps {
  postId: number
}

export function CommentSection({ postId }: CommentSectionProps) {
  const { data: comments, isLoading } = useNewsComments(postId)
  const addComment = useAddComment()
  const [content, setContent] = useState('')
  const [replyTo, setReplyTo] = useState<number | null>(null)
  const [replyContent, setReplyContent] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return
    try {
      await addComment.mutateAsync({ id: postId, content })
      setContent('')
      toast.success('Комментарий добавлен')
    } catch {
      toast.error('Ошибка добавления комментария')
    }
  }

  const handleReply = async (parentId: number) => {
    if (!replyContent.trim()) return
    try {
      await addComment.mutateAsync({ id: postId, content: replyContent, parent_id: parentId })
      setReplyContent('')
      setReplyTo(null)
      toast.success('Ответ добавлен')
    } catch {
      toast.error('Ошибка')
    }
  }

  return (
    <div className="space-y-6">
      <h3 className="font-semibold flex items-center gap-2">
        <MessageCircle className="h-4 w-4" />
        Комментарии {comments && `(${comments.length})`}
      </h3>

      {/* Add comment */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <Textarea
          placeholder="Написать комментарий..."
          value={content}
          onChange={e => setContent(e.target.value)}
          rows={2}
        />
        <Button type="submit" size="sm" disabled={addComment.isPending || !content.trim()}>
          Отправить
        </Button>
      </form>

      {/* Comments list */}
      {isLoading ? (
        Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-16" />)
      ) : comments?.length === 0 ? (
        <p className="text-gray-400 text-sm text-center py-4">Нет комментариев. Будьте первым!</p>
      ) : (
        <div className="space-y-4">
          {comments?.map(comment => (
            <CommentItem
              key={comment.id}
              comment={comment}
              replyTo={replyTo}
              setReplyTo={setReplyTo}
              replyContent={replyContent}
              setReplyContent={setReplyContent}
              onReply={handleReply}
              isReplying={addComment.isPending}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function CommentItem({ comment, replyTo, setReplyTo, replyContent, setReplyContent, onReply, isReplying }: {
  comment: NewsComment
  replyTo: number | null
  setReplyTo: (id: number | null) => void
  replyContent: string
  setReplyContent: (v: string) => void
  onReply: (id: number) => void
  isReplying: boolean
}) {
  const authorName = comment.author_name || 'Пользователь'

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarImage src={comment.author_avatar ?? undefined} />
          <AvatarFallback className="text-xs">{authorName[0]}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
            <p className="text-sm font-medium">{authorName}</p>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">{comment.content}</p>
          </div>
          <div className="flex items-center gap-3 mt-1 px-1">
            <span className="text-xs text-gray-400">{formatRelative(comment.created_at)}</span>
            <button
              type="button"
              onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
              className="text-xs text-gray-400 hover:text-indigo-600 flex items-center gap-1"
            >
              <Reply className="h-3 w-3" /> Ответить
            </button>
          </div>

          {replyTo === comment.id && (
            <div className="mt-2 space-y-2">
              <Textarea
                placeholder={`Ответить ${authorName}...`}
                value={replyContent}
                onChange={e => setReplyContent(e.target.value)}
                rows={2}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => onReply(comment.id)} disabled={isReplying}>
                  Ответить
                </Button>
                <Button size="sm" type="button" variant="ghost" onClick={() => setReplyTo(null)}>
                  Отмена
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Replies */}
      {comment.replies?.length > 0 && (
        <div className="ml-11 space-y-3">
          {comment.replies.map(reply => {
            const replyAuthorName = reply.author_name || 'Пользователь'

            return (
              <div key={reply.id} className="flex gap-3">
                <Avatar className="h-7 w-7 flex-shrink-0">
                  <AvatarImage src={reply.author_avatar ?? undefined} />
                  <AvatarFallback className="text-xs">{replyAuthorName[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
                    <p className="text-xs font-medium">{replyAuthorName}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">{reply.content}</p>
                  </div>
                  <span className="text-xs text-gray-400 px-1">{formatRelative(reply.created_at)}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
