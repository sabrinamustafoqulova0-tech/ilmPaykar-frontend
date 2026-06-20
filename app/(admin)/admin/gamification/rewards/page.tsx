'use client'

import Image from 'next/image'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { useLang } from '@/app/providers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useDeleteReward, useRewards, useUpdateReward } from '@/lib/hooks/useGamification'
import {
  useCreateGiftItem,
  useDeleteGiftItem,
  useGiftItems,
  useUpdateGiftItem,
  useUploadGiftItemImage,
} from '@/lib/hooks/useGiftShop'
import type { GiftItemCreate, GiftItemRead } from '@/lib/types/gift-shop'
import type { Reward, RewardUpdatePayload } from '@/lib/types/gamification'
import { cn } from '@/lib/utils'
import { formatPoints } from '@/lib/utils/format'
import { t } from '@/lib/utils/locale'
import {
  ChevronRight,
  CheckCircle2,
  Gift,
  Image as ImageIcon,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

const INITIAL_FORM: Partial<GiftItemCreate> = {
  fulfillment_type: 'delivery',
  points_price: 100,
  min_level: 1,
  is_active: true,
  is_featured: false,
}

type AdminGiftItem = GiftItemRead & { source: 'gift'; key: string }
type AdminRewardItem = Reward & { source: 'reward'; key: string }
type AdminItem = AdminGiftItem | AdminRewardItem
type RewardFilterType = 'all' | 'active' | 'lowStock' | 'featured'

const ITEM_STATUS_CONFIG = {
  active: {
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    borderColor: 'border-l-emerald-400',
    label: 'Активен',
  },
  inactive: {
    color: 'text-gray-600',
    bg: 'bg-gray-50',
    borderColor: 'border-l-gray-300',
    label: 'Скрыт',
  },
  lowStock: {
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    borderColor: 'border-l-amber-400',
    label: 'Заканчивается',
  },
} as const

function useCountUp(target: number, ms = 900) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!target) {
      setValue(0)
      return
    }

    let current = 0
    const step = Math.ceil(target / (ms / 16))
    const id = setInterval(() => {
      current += step
      if (current >= target) {
        setValue(target)
        clearInterval(id)
      } else {
        setValue(current)
      }
    }, 16)

    return () => clearInterval(id)
  }, [target, ms])

  return value
}

function FadeIn({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => setShow(true), delay)
    return () => clearTimeout(timeout)
  }, [delay])

  return (
    <div
      className={cn(
        'transition-all duration-500',
        show ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  )
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300',
        active
          ? 'scale-105 bg-amber-600 text-white shadow-lg shadow-amber-200'
          : 'border border-gray-200 bg-white text-gray-500 hover:bg-amber-50',
      )}
    >
      {children}
    </button>
  )
}

function isGiftItem(item: AdminItem): item is AdminGiftItem {
  return item.source === 'gift'
}

function getItemDescription(item: AdminItem, lang: 'ru' | 'tj') {
  if (isGiftItem(item)) {
    return t(
      {
        ru: item.short_description_ru || item.description_ru || '',
        tj: item.short_description_tj || item.description_tj || '',
      },
      lang,
    )
  }

  return t(
    {
      ru: item.description_ru || '',
      tj: item.description_tj || '',
    },
    lang,
  )
}

function getItemStock(item: AdminItem) {
  return isGiftItem(item)
    ? (item.available_quantity ?? item.stock_quantity)
    : (item.stock ?? item.quantity_available ?? null)
}

function getItemPoints(item: AdminItem) {
  return isGiftItem(item) ? item.points_price : item.cost_points
}

function getItemStatus(item: AdminItem): keyof typeof ITEM_STATUS_CONFIG {
  if (!item.is_active) return 'inactive'
  const stock = getItemStock(item)
  if (stock !== null && stock !== undefined && stock < 5) return 'lowStock'
  return 'active'
}

function parseOptionalNumber(value: unknown) {
  if (value === '' || value === null || value === undefined) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function buildFormFromGiftItem(item: GiftItemRead): Partial<GiftItemCreate> {
  return {
    name_ru: item.name_ru,
    name_tj: item.name_tj,
    short_description_ru: item.short_description_ru ?? '',
    short_description_tj: item.short_description_tj ?? '',
    description_ru: item.description_ru ?? '',
    description_tj: item.description_tj ?? '',
    delivery_info_ru: item.delivery_info_ru ?? '',
    delivery_info_tj: item.delivery_info_tj ?? '',
    points_price: item.points_price,
    stock_quantity: item.stock_quantity ?? undefined,
    min_level: item.min_level,
    max_per_user: item.max_per_user ?? undefined,
    fulfillment_type: item.fulfillment_type as GiftItemCreate['fulfillment_type'],
    is_active: item.is_active,
    is_featured: item.is_featured,
    image_url: item.image_url ?? undefined,
  }
}

function buildFormFromReward(item: Reward): Partial<GiftItemCreate> {
  return {
    name_ru: item.name_ru,
    name_tj: item.name_tj ?? item.name_ru,
    description_ru: item.description_ru ?? '',
    description_tj: item.description_tj ?? '',
    points_price: item.cost_points,
    stock_quantity: item.quantity_available ?? undefined,
    min_level: item.min_level ?? 1,
    max_per_user: item.max_per_user ?? undefined,
    is_active: item.is_active,
    image_url: item.image_url ?? undefined,
  }
}

export default function AdminRewardsPage() {
  const { lang } = useLang()
  const { data: itemsResponse, isLoading: isGiftLoading } = useGiftItems({ limit: 500, sort_by: 'newest' })
  const { data: rewardsResponse, isLoading: isRewardsLoading } = useRewards()
  const createItemMut = useCreateGiftItem()
  const updateItemMut = useUpdateGiftItem()
  const deleteItemMut = useDeleteGiftItem()
  const updateRewardMut = useUpdateReward()
  const deleteRewardMut = useDeleteReward()
  const uploadItemImageMut = useUploadGiftItemImage()

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<AdminItem | null>(null)
  const [form, setForm] = useState<Partial<GiftItemCreate>>(INITIAL_FORM)
  const [itemImageFile, setItemImageFile] = useState<File | null>(null)
  const [itemImagePreview, setItemImagePreview] = useState<string | null>(null)
  const [pendingDeleteKey, setPendingDeleteKey] = useState<string | null>(null)
  const [rewardFilter, setRewardFilter] = useState<RewardFilterType>('all')
  const itemImageInputRef = useRef<HTMLInputElement>(null)

  const isLoading = isGiftLoading || isRewardsLoading
  const giftItems: AdminGiftItem[] = (itemsResponse?.items ?? []).map((item) => ({
    ...item,
    source: 'gift',
    key: `gift-${item.id}`,
  }))
  const rewardItems: AdminRewardItem[] = (rewardsResponse ?? []).map((item) => ({
    ...item,
    source: 'reward',
    key: `reward-${item.id}`,
  }))
  const items: AdminItem[] = [...giftItems, ...rewardItems].sort((a, b) => {
    const aTime = new Date(a.created_at ?? 0).getTime()
    const bTime = new Date(b.created_at ?? 0).getTime()
    return bTime - aTime
  })

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    return items.filter((item) => {
      if (rewardFilter === 'active' && !item.is_active) return false
      if (rewardFilter === 'lowStock') {
        const stock = getItemStock(item)
        if (stock === null || stock === undefined || stock >= 5) return false
      }
      if (rewardFilter === 'featured' && (!isGiftItem(item) || !item.is_featured)) return false
      if (!query) return true

      const name = t({ ru: item.name_ru, tj: item.name_tj }, lang).toLowerCase()
      const description = getItemDescription(item, lang).toLowerCase()

      return name.includes(query) || description.includes(query)
    })
  }, [items, lang, rewardFilter, search])

  const stats = useMemo(() => {
    return {
      total: items.length,
      active: items.filter((item) => item.is_active).length,
      lowStock: items.filter((item) => {
        const stock = getItemStock(item)
        return stock !== null && stock !== undefined && stock < 5
      }).length,
      featured: items.filter((item) => isGiftItem(item) && item.is_featured).length,
    }
  }, [items])

  const cTotal = useCountUp(stats.total)
  const cActive = useCountUp(stats.active)
  const cLowStock = useCountUp(stats.lowStock)

  const resetForm = () => {
    setForm(INITIAL_FORM)
    setEditingItem(null)
    setItemImageFile(null)
    setItemImagePreview(null)
    if (itemImageInputRef.current) itemImageInputRef.current.value = ''
  }

  const openCreateModal = () => {
    resetForm()
    setModalOpen(true)
  }

  const openEditModal = (item: AdminItem) => {
    setEditingItem(item)
    setForm(isGiftItem(item) ? buildFormFromGiftItem(item) : buildFormFromReward(item))
    setItemImageFile(null)
    setItemImagePreview(item.image_url ?? null)
    if (itemImageInputRef.current) itemImageInputRef.current.value = ''
    setModalOpen(true)
  }

  const handleItemImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setItemImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setItemImagePreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async () => {
    const nameRu = form.name_ru?.trim()
    const nameTj = form.name_tj?.trim() || nameRu
    const descriptionRu = form.description_ru?.trim()
    const pointsPrice = Number(form.points_price)

    if (!nameRu || !nameTj || !Number.isFinite(pointsPrice) || pointsPrice <= 0) {
      return toast.error('Заполните название и стоимость товара')
    }

    try {
      let imageUrl = form.image_url
      if (itemImageFile) {
        const upload = await uploadItemImageMut.mutateAsync(itemImageFile)
        imageUrl = upload.image_url
      }

      if (editingItem && !isGiftItem(editingItem)) {
        const payload: RewardUpdatePayload = {
          name_ru: nameRu,
          name_tj: nameTj,
          description_ru: descriptionRu || undefined,
          description_tj: form.description_tj?.trim() || descriptionRu || undefined,
          points_cost: pointsPrice,
          quantity_available: parseOptionalNumber(form.stock_quantity),
          min_level: Math.max(1, Number(form.min_level) || 1),
          is_active: form.is_active ?? true,
          image_url: imageUrl ?? undefined,
        }
        await updateRewardMut.mutateAsync({ id: editingItem.id, data: payload })
        toast.success('Товар обновлён')
      } else {
        const shortDescriptionRu = form.short_description_ru?.trim()
        const deliveryInfoRu = form.delivery_info_ru?.trim()
        const payload: GiftItemCreate = {
          name_ru: nameRu,
          name_tj: nameTj,
          short_description_ru: shortDescriptionRu || undefined,
          short_description_tj: form.short_description_tj?.trim() || shortDescriptionRu || undefined,
          description_ru: descriptionRu || undefined,
          description_tj: form.description_tj?.trim() || descriptionRu || undefined,
          delivery_info_ru: deliveryInfoRu || undefined,
          delivery_info_tj: form.delivery_info_tj?.trim() || deliveryInfoRu || undefined,
          points_price: pointsPrice,
          stock_quantity: parseOptionalNumber(form.stock_quantity),
          min_level: Math.max(1, Number(form.min_level) || 1),
          max_per_user: parseOptionalNumber(form.max_per_user),
          fulfillment_type: form.fulfillment_type ?? 'delivery',
          is_active: form.is_active ?? true,
          is_featured: form.is_featured ?? false,
          image_url: imageUrl ?? undefined,
        }

        if (editingItem && isGiftItem(editingItem)) {
          await updateItemMut.mutateAsync({ id: editingItem.id, data: payload })
          toast.success('Товар обновлён')
        } else {
          await createItemMut.mutateAsync(payload)
          toast.success('Товар добавлен')
        }
      }

      setModalOpen(false)
      resetForm()
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Не удалось сохранить товар')
    }
  }

  const handleDelete = async (item: AdminItem) => {
    const confirmed = window.confirm(`Удалить товар «${item.name_ru}»?`)
    if (!confirmed) return

    setPendingDeleteKey(item.key)
    try {
      if (isGiftItem(item)) {
        await deleteItemMut.mutateAsync(item.id)
      } else {
        await deleteRewardMut.mutateAsync(item.id)
      }
      toast.success('Товар удалён')
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Не удалось удалить товар')
    } finally {
      setPendingDeleteKey(null)
    }
  }

  const modalTitle = editingItem ? 'Редактировать товар' : 'Добавить товар'
  const modalDescription = editingItem
    ? 'Обновите информацию о товаре, чтобы пользователи сразу увидели актуальные данные.'
    : 'После сохранения товар сразу появится в магазине для пользователей.'
  const editingLegacyReward = Boolean(editingItem && !isGiftItem(editingItem))

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-12">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-600 via-yellow-500 to-orange-600 p-8 text-white">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl animate-pulse" />
        <div
          className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-yellow-400/15 blur-2xl animate-pulse"
          style={{ animationDelay: '1s' }}
        />
        <div
          className="absolute right-1/3 top-1/2 h-32 w-32 rounded-full bg-orange-400/10 blur-2xl animate-pulse"
          style={{ animationDelay: '2s' }}
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <Gift className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Награды и товары</h1>
              <p className="text-sm text-white/70">Управление магазином за баллы и legacy-наградами</p>
            </div>
          </div>

          <Button
            onClick={openCreateModal}
            className="border border-white/20 bg-white/20 text-white shadow-lg backdrop-blur-sm hover:bg-white/30"
          >
            <Plus className="mr-2 h-4 w-4" /> Добавить товар
          </Button>
        </div>

        <div className="relative mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: 'Всего товаров', value: cTotal, icon: ShoppingBag },
            { label: 'Активные', value: cActive, icon: CheckCircle2 },
            { label: 'Заканчиваются', value: cLowStock, icon: Package },
          ].map((stat, index) => (
            <FadeIn key={stat.label} delay={index * 100}>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <stat.icon className="mb-1 h-5 w-5 text-white/60" />
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-white/60">{stat.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>

      <FadeIn delay={200}>
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 transition-colors" />
            <Input
              placeholder="Поиск товара по названию или описанию..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 rounded-xl border-gray-200 pl-10 focus-visible:ring-amber-500/30"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <FilterPill active={rewardFilter === 'all'} onClick={() => setRewardFilter('all')}>
              Все ({stats.total})
            </FilterPill>
            <FilterPill active={rewardFilter === 'active'} onClick={() => setRewardFilter('active')}>
              Активные ({stats.active})
            </FilterPill>
            <FilterPill active={rewardFilter === 'lowStock'} onClick={() => setRewardFilter('lowStock')}>
              Заканчиваются ({stats.lowStock})
            </FilterPill>
            <FilterPill active={rewardFilter === 'featured'} onClick={() => setRewardFilter('featured')}>
              В подборке ({stats.featured})
            </FilterPill>
          </div>
        </div>
      </FadeIn>

      {isLoading ? (
        <div className="space-y-3">
          {Array(5)
            .fill(0)
            .map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-2xl" />
            ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
                <Gift className="h-8 w-8 text-amber-300" />
              </div>
              <p className="font-medium text-gray-400">
                {search || rewardFilter !== 'all' ? 'Товары не найдены' : 'Нет товаров'}
              </p>
              <p className="mt-1 text-xs text-gray-300">
                {search || rewardFilter !== 'all' ? 'Попробуйте изменить фильтры' : 'Добавьте первый товар в магазин'}
              </p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item, index) => {
            const name = t({ ru: item.name_ru ?? '', tj: item.name_tj }, lang)
            const description = getItemDescription(item, lang)
            const stock = getItemStock(item)
            const status = ITEM_STATUS_CONFIG[getItemStatus(item)]
            const isDeleting = pendingDeleteKey === item.key

            return (
              <FadeIn key={item.key} delay={150 + index * 60}>
                <Card
                  className={cn(
                    'group overflow-hidden rounded-2xl border-l-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-100',
                    status.borderColor,
                  )}
                >
                  <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-amber-50">
                        {item.image_url ? (
                          <Image
                            src={item.image_url}
                            alt={name}
                            width={56}
                            height={56}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <Gift className="h-6 w-6 text-amber-600" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold md:text-base">{name}</p>
                          <Badge className={cn('border-0 text-[10px] font-medium', status.bg, status.color)}>
                            {status.label}
                          </Badge>
                          <Badge variant="outline" className="border-gray-200 bg-gray-50 text-[10px]">
                            {isGiftItem(item) ? 'Gift Shop' : 'Legacy'}
                          </Badge>
                          {isGiftItem(item) && item.is_featured && (
                            <Badge className="border-0 bg-amber-100 text-[10px] text-amber-700">
                              В подборке
                            </Badge>
                          )}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1 text-amber-700">
                            <TrendingUp className="h-3 w-3" />
                            {formatPoints(getItemPoints(item))}
                          </span>
                          <span className="flex items-center gap-1">
                            <Package className="h-3 w-3" />
                            {stock !== null && stock !== undefined ? `${stock} шт.` : 'Без лимита'}
                          </span>
                          <span>Уровень {item.min_level ?? 1}</span>
                          {isGiftItem(item) && item.max_per_user ? <span>Лимит {item.max_per_user}/чел.</span> : null}
                        </div>

                        <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                          {description || 'Описание пока не добавлено'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 md:pl-4">
                      <Button variant="outline" className="rounded-xl" onClick={() => openEditModal(item)}>
                        <Pencil className="mr-2 h-4 w-4" /> Редактировать
                      </Button>
                      <Button
                        variant="outline"
                        className="rounded-xl text-red-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleDelete(item)}
                        disabled={isDeleting}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        {isDeleting ? 'Удаление...' : 'Удалить'}
                      </Button>
                      <div className="hidden h-8 w-8 items-center justify-center rounded-xl bg-amber-50 opacity-0 transition-all duration-300 group-hover:opacity-100 md:flex">
                        <ChevronRight className="h-4 w-4 text-amber-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </FadeIn>
            )
          })}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open)
          if (!open) resetForm()
        }}
      >
        <DialogContent className="max-w-2xl rounded-[1.8rem] border-0 p-0 shadow-2xl overflow-hidden sm:max-h-[90vh]">
          <div className="max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-amber-600 via-yellow-500 to-orange-600 px-6 py-6 text-white">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3 text-white">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15">
                    {editingItem ? <Pencil className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                  </div>
                  {modalTitle}
                </DialogTitle>
                <DialogDescription className="text-white/75">
                  {modalDescription}
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="grid gap-4 p-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Фото товара</label>
                  <Button type="button" variant="outline" className="rounded-xl" onClick={() => itemImageInputRef.current?.click()}>
                    <ImageIcon className="h-4 w-4 mr-2" /> Выбрать файл
                  </Button>
                </div>
                <input
                  ref={itemImageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleItemImageSelect}
                />
                {itemImagePreview ? (
                  <div className="relative mt-2 overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700">
                    <img src={itemImagePreview} alt="" className="h-48 w-full object-cover" />
                    {itemImageFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setItemImageFile(null)
                          setItemImagePreview(editingItem?.image_url ?? null)
                          if (itemImageInputRef.current) itemImageInputRef.current.value = ''
                        }}
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-xl bg-black/50 text-white transition hover:bg-black/70"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => itemImageInputRef.current?.click()}
                    className="mt-2 flex h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/70 text-gray-400 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600 dark:border-gray-700 dark:bg-gray-900/40"
                  >
                    <ImageIcon className="h-6 w-6" />
                    <span className="text-xs">Загрузить изображение товара</span>
                  </button>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Название товара</label>
                <Input
                  value={form.name_ru ?? ''}
                  onChange={(e) => setForm((current) => ({ ...current, name_ru: e.target.value }))}
                  className="mt-1 rounded-xl"
                  placeholder="Например, Power Bank"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Название на таджикском</label>
                <Input
                  value={form.name_tj ?? ''}
                  onChange={(e) => setForm((current) => ({ ...current, name_tj: e.target.value }))}
                  className="mt-1 rounded-xl"
                  placeholder="Если пусто, будет использовано русское"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Стоимость в баллах</label>
                <Input
                  type="number"
                  min={1}
                  value={form.points_price ?? ''}
                  onChange={(e) => setForm((current) => ({ ...current, points_price: Number(e.target.value) }))}
                  className="mt-1 rounded-xl"
                />
              </div>

              {!editingLegacyReward && (
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Краткое описание</label>
                  <Input
                    value={form.short_description_ru ?? ''}
                    onChange={(e) => setForm((current) => ({ ...current, short_description_ru: e.target.value }))}
                    className="mt-1 rounded-xl"
                    placeholder="Одна короткая фраза для карточки товара"
                  />
                </div>
              )}

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Подробное описание</label>
                <Textarea
                  value={form.description_ru ?? ''}
                  onChange={(e) => setForm((current) => ({ ...current, description_ru: e.target.value }))}
                  rows={4}
                  className="mt-1 rounded-xl resize-none"
                  placeholder="Что это за товар, для чего он нужен и что важно знать перед покупкой"
                />
              </div>

              {!editingLegacyReward && (
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Информация для покупателя</label>
                  <Textarea
                    value={form.delivery_info_ru ?? ''}
                    onChange={(e) => setForm((current) => ({ ...current, delivery_info_ru: e.target.value }))}
                    rows={3}
                    className="mt-1 rounded-xl resize-none"
                    placeholder="Например: сроки выдачи, особенности доставки или что нужно взять с собой"
                  />
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Остаток</label>
                <Input
                  type="number"
                  min={0}
                  value={form.stock_quantity ?? ''}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      stock_quantity: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  className="mt-1 rounded-xl"
                  placeholder="Пусто = без лимита"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Мин. уровень</label>
                <Input
                  type="number"
                  min={1}
                  value={form.min_level ?? 1}
                  onChange={(e) => setForm((current) => ({ ...current, min_level: Number(e.target.value) }))}
                  className="mt-1 rounded-xl"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Лимит на пользователя</label>
                <Input
                  type="number"
                  min={1}
                  value={form.max_per_user ?? ''}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      max_per_user: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  className="mt-1 rounded-xl"
                  placeholder="Пусто = без лимита"
                />
              </div>

              <div className="md:col-span-2 flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant={form.is_active ? 'default' : 'outline'}
                  className="rounded-xl"
                  onClick={() => setForm((current) => ({ ...current, is_active: !(current.is_active ?? true) }))}
                >
                  {form.is_active ? 'Товар виден пользователям' : 'Товар скрыт'}
                </Button>
                {!editingLegacyReward && (
                  <Button
                    type="button"
                    variant={form.is_featured ? 'default' : 'outline'}
                    className="rounded-xl"
                    onClick={() => setForm((current) => ({ ...current, is_featured: !(current.is_featured ?? false) }))}
                  >
                    {form.is_featured ? 'В подборке' : 'Обычный товар'}
                  </Button>
                )}
              </div>
            </div>

            <DialogFooter className="px-6 pb-6">
              <Button variant="outline" onClick={() => setModalOpen(false)} className="rounded-xl">
                Отмена
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={
                  createItemMut.isPending ||
                  updateItemMut.isPending ||
                  updateRewardMut.isPending ||
                  uploadItemImageMut.isPending
                }
                className="rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white hover:from-amber-700 hover:to-orange-700"
              >
                {createItemMut.isPending || updateItemMut.isPending || updateRewardMut.isPending || uploadItemImageMut.isPending
                  ? 'Сохранение...'
                  : editingItem
                    ? 'Сохранить изменения'
                    : 'Добавить товар'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
