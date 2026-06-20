'use client'

import { useMyGamification, useMyAchievements, useRewards, useRedeemReward } from '@/lib/hooks/useGamification'
import { PointsCard } from '@/components/gamification/PointsCard'
import { AchievementCard } from '@/components/gamification/AchievementCard'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLang } from '@/app/providers'
import { t } from '@/lib/utils/locale'
import { formatPoints } from '@/lib/utils/format'
import { Trophy, Gift, Flame, Sparkles, Star, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { toast } from 'sonner'
import Image from 'next/image'

const LABELS = {
  gamification:       { ru: 'Геймификация',                                          tj: 'Геймификатсия' },
  title:              { ru: 'Достижения и награды',                                  tj: 'Дастовардҳо ва мукофотҳо' },
  subtitle:           { ru: 'Зарабатывайте баллы, получайте достижения и обменивайте на награды', tj: 'Балл ҷамъ кунед, дастовардҳо гиред ва ба мукофот иваз кунед' },
  leaderboard:        { ru: 'Рейтинг',                                               tj: 'Рейтинг' },
  days:               { ru: 'дней',                                                  tj: 'рӯз' },
  streak_label:       { ru: 'Серия дней подряд',                                     tj: 'Силсилаи рӯзҳои пайдарпай' },
  rank_label:         { ru: 'Позиция в рейтинге',                                   tj: 'Мавқеъ дар рейтинг' },
  tab_achievements:   { ru: 'Достижения',                                            tj: 'Дастовардҳо' },
  tab_rewards:        { ru: 'Магазин наград',                                        tj: 'Мағозаи мукофотҳо' },
  no_achievements:    { ru: 'Достижения ещё не получены',                            tj: 'Дастовардҳо ҳанӯз гирифта нашудаанд' },
  no_ach_hint:        { ru: 'Проходите курсы и выполняйте задания',                  tj: 'Курсҳоро гузаред ва вазифаҳоро иҷро кунед' },
  no_rewards:         { ru: 'Награды ещё не добавлены',                              tj: 'Мукофотҳо ҳанӯз илова нашудаанд' },
  no_rewards_hint:    { ru: 'Скоро здесь появятся призы',                            tj: 'Ба наздикӣ дар ин ҷо ҷоизаҳо пайдо мешаванд' },
  points_label:       { ru: 'баллов',                                                tj: 'балл' },
  btn_redeem:         { ru: 'Получить',                                              tj: 'Гирифтан' },
  btn_no_afford:      { ru: 'Мало баллов',                                           tj: 'Балл кам' },
  btn_out_of_stock:   { ru: 'Нет в наличии',                                         tj: 'Мавҷуд нест' },
  toast_success:      { ru: 'Награда получена!',                                     tj: 'Мукофот гирифта шуд!' },
  toast_error:        { ru: 'Недостаточно баллов или ошибка',                        tj: 'Балл нарасид ё хатогӣ' },
}

export default function GamificationPage() {
  const { lang } = useLang()
  const { data: profile, isLoading: profileLoading } = useMyGamification()
  const { data: achievements, isLoading: achLoading } = useMyAchievements()
  const { data: rewards, isLoading: rewardsLoading } = useRewards()
  const redeem = useRedeemReward()

  const handleRedeem = async (id: number) => {
    try {
      await redeem.mutateAsync(id)
      toast.success(t(LABELS.toast_success, lang))
    } catch {
      toast.error(t(LABELS.toast_error, lang))
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-500">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-yellow-500 p-6 md:p-8 text-white shadow-xl shadow-amber-500/20 animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute top-6 right-24 w-14 h-14 rounded-full bg-white/5" />

        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-amber-100/90 text-sm font-medium mb-1 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> {t(LABELS.gamification, lang)}
            </p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{t(LABELS.title, lang)}</h1>
            <p className="text-amber-100/80 mt-2 text-sm md:text-base max-w-md leading-relaxed">
              {t(LABELS.subtitle, lang)}
            </p>
          </div>
          <Link href="/gamification/leaderboard">
            <Button className="bg-white/15 hover:bg-white/25 border border-white/20 text-white backdrop-blur-sm">
              <Trophy className="h-4 w-4 mr-1.5" /> {t(LABELS.leaderboard, lang)}
              <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Points card */}
      {profileLoading ? (
        <Skeleton className="h-52 rounded-2xl animate-in fade-in duration-500" />
      ) : profile && (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          <PointsCard profile={profile} lang={lang} />
        </div>
      )}

      {/* Streak & Rank */}
      {profile && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={cn(
            'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
            'border border-gray-100 dark:border-gray-700',
            'border-t-[3px] border-t-transparent',
            'p-5 shadow-sm',
            'hover:shadow-xl hover:-translate-y-1',
            'hover:shadow-orange-200/60 dark:hover:shadow-orange-900/40',
            'hover:border-t-orange-400 dark:hover:border-t-orange-500',
            'transition-all duration-300 ease-out animate-in fade-in slide-in-from-bottom-2',
          )}>
            <div className="absolute inset-0 bg-gradient-to-br from-orange-50/60 to-transparent dark:from-orange-900/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />
            <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-50 group-hover:opacity-80 group-hover:scale-125 transition-all duration-500 bg-orange-100 dark:bg-orange-800/30" />
            <div className="relative flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:shadow-md transition-all duration-300">
                <Flame className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{profile.streak_days} {t(LABELS.days, lang)}</p>
                <p className="text-sm text-gray-400">{t(LABELS.streak_label, lang)}</p>
              </div>
            </div>
          </div>

          <div className={cn(
            'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
            'border border-gray-100 dark:border-gray-700',
            'border-t-[3px] border-t-transparent',
            'p-5 shadow-sm',
            'hover:shadow-xl hover:-translate-y-1',
            'hover:shadow-violet-200/60 dark:hover:shadow-violet-900/40',
            'hover:border-t-violet-400 dark:hover:border-t-violet-500',
            'transition-all duration-300 ease-out animate-in fade-in slide-in-from-bottom-2',
          )}>
            <div className="absolute inset-0 bg-gradient-to-br from-violet-50/60 to-transparent dark:from-violet-900/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />
            <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-50 group-hover:opacity-80 group-hover:scale-125 transition-all duration-500 bg-violet-100 dark:bg-violet-800/30" />
            <div className="relative flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:shadow-md transition-all duration-300">
                <Star className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold text-violet-600 dark:text-violet-400">#{profile.rank ?? '—'}</p>
                <p className="text-sm text-gray-400">{t(LABELS.rank_label, lang)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <Tabs defaultValue="achievements" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        <TabsList className="rounded-xl">
          <TabsTrigger value="achievements" className="rounded-lg">{t(LABELS.tab_achievements, lang)}</TabsTrigger>
          <TabsTrigger value="rewards" className="rounded-lg">{t(LABELS.tab_rewards, lang)}</TabsTrigger>
        </TabsList>

        <TabsContent value="achievements" className="mt-4">
          {achLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl animate-in fade-in duration-500" style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }} />)}
            </div>
          ) : achievements?.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center animate-in fade-in duration-500">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center mb-4">
                <Trophy className="h-8 w-8 text-amber-300" />
              </div>
              <p className="font-semibold text-gray-700 dark:text-gray-200">{t(LABELS.no_achievements, lang)}</p>
              <p className="text-gray-400 text-sm mt-1">{t(LABELS.no_ach_hint, lang)}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {achievements?.map((a, i) => (
                <div
                  key={a.id}
                  className="animate-in fade-in slide-in-from-bottom-2"
                  style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                >
                  <AchievementCard achievement={a} />
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="rewards" className="mt-4">
          {rewardsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl animate-in fade-in duration-500" style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }} />)}
            </div>
          ) : rewards?.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center animate-in fade-in duration-500">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center mb-4">
                <Gift className="h-8 w-8 text-amber-300" />
              </div>
              <p className="font-semibold text-gray-700 dark:text-gray-200">{t(LABELS.no_rewards, lang)}</p>
              <p className="text-gray-400 text-sm mt-1">{t(LABELS.no_rewards_hint, lang)}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {rewards?.map((reward, i) => {
                const canAfford = (profile?.available_points ?? 0) >= reward.cost_points
                const inStock = reward.stock === null || (reward.stock ?? 0) > 0
                const name = t({ ru: reward.name_ru, tj: reward.name_tj }, lang)
                return (
                  <div key={reward.id} className={cn(
                    'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                    'border border-gray-100 dark:border-gray-700',
                    'hover:shadow-lg hover:-translate-y-0.5',
                    'transition-all duration-300 flex flex-col animate-in fade-in slide-in-from-bottom-2',
                  )}
                  style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}>
                    <div className="aspect-video bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 flex items-center justify-center">
                      {reward.image_url ? (
                        <Image src={reward.image_url} alt={name} width={120} height={80} className="object-contain" />
                      ) : (
                        <Gift className="h-10 w-10 text-amber-300" />
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <p className="font-semibold text-sm">{name}</p>
                      {reward.description_ru && (
                        <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                          {t({ ru: reward.description_ru, tj: reward.description_tj }, lang)}
                        </p>
                      )}
                      <div className="mt-auto pt-3 flex items-center justify-between">
                        <Badge className="bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-700 dark:from-amber-900/30 dark:to-yellow-900/30 dark:text-amber-300 border-amber-200/50">
                          {formatPoints(reward.cost_points)} {t(LABELS.points_label, lang)}
                        </Badge>
                        <Button
                          size="sm"
                          disabled={!canAfford || !inStock || !reward.is_active || redeem.isPending}
                          onClick={() => handleRedeem(reward.id)}
                          className={canAfford && inStock
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-sm shadow-amber-500/20'
                            : ''}
                          variant={canAfford && inStock ? 'default' : 'outline'}
                        >
                          {!inStock ? t(LABELS.btn_out_of_stock, lang) : canAfford ? t(LABELS.btn_redeem, lang) : t(LABELS.btn_no_afford, lang)}
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
