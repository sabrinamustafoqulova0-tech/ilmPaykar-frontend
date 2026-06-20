'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  useGiftCategoryTree,
  useGiftFeaturedItems,
  useGiftItems,
  useGiftWishlist,
  useMyGiftOrders,
  useMyGiftStats,
  useCreateGiftOrder,
  useCancelGiftOrder,
  useToggleWishlist,
} from '@/lib/hooks/useGiftShop'
import { useMyGamification, useRedeemReward, useRewards } from '@/lib/hooks/useGamification'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { FulfillmentType, GiftItemRead, GiftOrderCreate } from '@/lib/types/gift-shop'
import type { Reward } from '@/lib/types/gamification'
import {
  Coins,
  Gift,
  Heart,
  Mail,
  MapPin,
  Package,
  Phone,
  Search,
  ShoppingCart,
  Sparkles,
  Star,
  UserRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

const STATUS_LABELS: Record<string, string> = {
  created: 'Новый',
  approved: 'Одобрен',
  ready: 'Готов к выдаче',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
  rejected: 'Отклонён',
}

const STATUS_COLORS: Record<string, string> = {
  created: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  approved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  ready: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  delivered: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  cancelled: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
}

type CatalogGiftItem = GiftItemRead & { source: 'gift'; key: string }
type CatalogRewardItem = Reward & {
  source: 'reward'
  key: string
  points_price: number
  is_in_stock: boolean
}
type CatalogItem = CatalogGiftItem | CatalogRewardItem

type CheckoutItem = {
  id: number
  name_ru: string
  image_url?: string | null
  points_price: number
  fulfillment_type?: FulfillmentType
}

const INITIAL_ORDER_FORM = {
  contact_name: '',
  contact_email: '',
  delivery_phone: '',
  delivery_address: '',
  user_note: '',
}

function buildCheckoutPayload(item: CheckoutItem, form: typeof INITIAL_ORDER_FORM): GiftOrderCreate {
  const fulfillmentType: FulfillmentType = item.fulfillment_type === 'digital'
    ? 'digital'
    : item.fulfillment_type ?? 'delivery'

  return {
    items: [{ item_id: item.id, quantity: 1 }],
    fulfillment_type: fulfillmentType,
    contact_name: form.contact_name.trim(),
    contact_email: form.contact_email.trim(),
    delivery_phone: form.delivery_phone.trim(),
    delivery_address: form.delivery_address.trim(),
    user_note: form.user_note.trim() || undefined,
  }
}

export default function LearnerGiftShopPage() {
  const [search, setSearch] = useState('')
  const [selectedCat, setSelectedCat] = useState<number | undefined>()
  const [mounted, setMounted] = useState(false)
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null)
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null)
  const [orderForm, setOrderForm] = useState(INITIAL_ORDER_FORM)

  useEffect(() => {
    setMounted(true)
  }, [])

  const { data: stats } = useMyGiftStats()
  const { data: gamification } = useMyGamification()
  const { data: legacyRewards } = useRewards()
  const { data: featured } = useGiftFeaturedItems(6)
  const { data: items, isLoading } = useGiftItems({ category_id: selectedCat, search: search || undefined, limit: 60 })
  const { data: categories } = useGiftCategoryTree()
  const { data: orders } = useMyGiftOrders({ limit: 20 })
  const { data: wishlist } = useGiftWishlist()
  const orderMut = useCreateGiftOrder()
  const redeemMut = useRedeemReward()
  const cancelMut = useCancelGiftOrder()
  const wishMut = useToggleWishlist()

  const isInWishlist = (itemId: number) => wishlist?.some((w: any) => w.item_id === itemId)

  const catalogItems = useMemo<CatalogItem[]>(() => {
    const giftItems: CatalogGiftItem[] = (items?.items ?? []).map((item) => ({
      ...item,
      source: 'gift',
      key: `gift-${item.id}`,
    }))

    if (selectedCat) return giftItems

    const searchValue = search.trim().toLowerCase()
    const rewardItems: CatalogRewardItem[] = (legacyRewards ?? [])
      .filter((reward) => {
        if (!searchValue) return true
        const name = reward.name_ru.toLowerCase()
        const description = reward.description_ru?.toLowerCase() ?? ''
        return name.includes(searchValue) || description.includes(searchValue)
      })
      .map((reward) => ({
        ...reward,
        source: 'reward',
        key: `reward-${reward.id}`,
        points_price: reward.cost_points,
        is_in_stock: reward.stock === null || reward.stock > 0,
      }))

    return [...giftItems, ...rewardItems]
  }, [items, legacyRewards, search, selectedCat])

  const canRedeemReward = (item: CatalogRewardItem) =>
    item.is_in_stock && (gamification?.current_balance ?? 0) >= item.points_price

  const canOrderGiftItem = (item: CatalogGiftItem) => item.can_order

  const isActionDisabled = (item: CatalogItem) => {
    if (item.source === 'reward') {
      return !canRedeemReward(item) || redeemMut.isPending
    }

    return !canOrderGiftItem(item) || orderMut.isPending
  }

  const getActionLabel = (item: CatalogItem) => {
    if (item.source === 'reward') {
      if (!item.is_in_stock) return 'Нет в наличии'
      if ((gamification?.current_balance ?? 0) < item.points_price) return 'Не хватает баллов'
      return 'Получить'
    }

    if (item.can_order) return 'Купить'
    return item.reason_cannot_order ?? 'Недоступно'
  }

  const openCheckout = (item: CheckoutItem) => {
    setCheckoutItem(item)
  }

  const handlePrimaryAction = async (item: CatalogItem) => {
    if (item.source === 'reward') {
      try {
        await redeemMut.mutateAsync(item.id)
        toast.success('Товар получен за баллы')
        setSelectedItem(null)
      } catch (e: any) {
        toast.error(e?.response?.data?.detail ?? 'Ошибка')
      }
      return
    }

    openCheckout({
      id: item.id,
      name_ru: item.name_ru,
      image_url: item.image_url,
      points_price: item.points_price,
      fulfillment_type: item.fulfillment_type as FulfillmentType,
    })
    setSelectedItem(null)
  }

  const handleSubmitOrder = async () => {
    if (!checkoutItem) return

    if (
      !orderForm.contact_name.trim() ||
      !orderForm.contact_email.trim() ||
      !orderForm.delivery_phone.trim() ||
      !orderForm.delivery_address.trim()
    ) {
      return toast.error('Заполните имя, телефон, почту и адрес')
    }

    try {
      await orderMut.mutateAsync(buildCheckoutPayload(checkoutItem, orderForm))
      toast.success('Заявка отправлена')
      setCheckoutItem(null)
      setSelectedItem(null)
      setOrderForm(INITIAL_ORDER_FORM)
    } catch (e: any) {
      toast.error(e?.response?.data?.detail ?? 'Ошибка')
    }
  }

  const detailDescription = selectedItem?.source === 'gift'
    ? selectedItem.description_ru || selectedItem.short_description_ru || 'Подробное описание пока не добавлено.'
    : selectedItem?.description_ru || 'Подробное описание пока не добавлено.'

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-600 via-pink-500 to-fuchsia-500 p-6 md:p-8 text-white shadow-xl shadow-rose-500/20',
          'transition-all duration-700',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
        )}
      >
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute top-8 right-32 w-16 h-16 rounded-full bg-white/5" />
        <div className="absolute bottom-4 right-16 w-8 h-8 rounded-full bg-white/5" />

        <div className="relative">
          <p className="text-rose-100/90 text-sm font-medium mb-1 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Награды
          </p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Магазин подарков</h1>
          <p className="text-rose-100/80 mt-2 text-sm md:text-base max-w-md leading-relaxed">
            Откройте товар, посмотрите детали и оформите заявку на получение.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 backdrop-blur-sm">
            <Coins className="h-4 w-4 text-amber-200" />
            <span className="text-sm text-rose-100/90">Доступно:</span>
            <span className="text-lg font-bold text-white">{gamification?.current_balance ?? 0}</span>
            <span className="text-sm text-rose-100/90">баллов</span>
          </div>
        </div>
      </div>

      {stats && (
        <div
          className={cn(
            'grid grid-cols-2 sm:grid-cols-5 gap-3',
            'transition-all duration-700 delay-100',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
          )}
        >
          {[
            { icon: Coins, value: gamification?.current_balance ?? 0, label: 'Текущий баланс', color: 'from-rose-400 to-pink-500' },
            { icon: Coins, value: stats.total_points_spent, label: 'Потрачено баллов', color: 'from-amber-400 to-orange-500' },
            { icon: ShoppingCart, value: stats.total_orders, label: 'Заказов', color: 'from-blue-400 to-indigo-500' },
            { icon: Package, value: stats.delivered_orders, label: 'Получено', color: 'from-emerald-400 to-green-500' },
            { icon: Heart, value: stats.wishlist_count, label: 'В избранном', color: 'from-rose-400 to-pink-500' },
          ].map((stat) => (
            <div
              key={stat.label}
              className={cn(
                'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                'border border-gray-100 dark:border-gray-700 p-4 text-center',
                'hover:shadow-md hover:-translate-y-0.5 transition-all duration-300',
              )}
            >
              <div className={cn('w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform duration-300', stat.color)}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
              <p className="text-xl font-bold">{stat.value}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {featured && featured.length > 0 && (
        <div
          className={cn(
            'transition-all duration-700 delay-200',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
          )}
        >
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-1 h-6 bg-gradient-to-b from-amber-400 to-orange-500 rounded-full" />
            <h2 className="text-lg font-bold bg-gradient-to-r from-amber-600 to-orange-500 dark:from-amber-400 dark:to-orange-300 bg-clip-text text-transparent">
              Избранные товары
            </h2>
            <Star className="h-4 w-4 text-amber-500" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {featured.map((item: GiftItemRead, i: number) => (
              <div
                key={item.id}
                className={cn(
                  'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                  'border border-gray-100 dark:border-gray-700',
                  'hover:shadow-lg hover:-translate-y-1 cursor-pointer',
                  'transition-all duration-300',
                )}
                style={{ transitionDelay: `${i * 50}ms` }}
                onClick={() => setSelectedItem({ ...item, source: 'gift', key: `featured-${item.id}` })}
              >
                <div className="relative h-36 bg-gradient-to-br from-rose-50 via-pink-50 to-fuchsia-50 dark:from-rose-900/20 dark:via-pink-900/20 dark:to-fuchsia-900/20 flex items-center justify-center overflow-hidden">
                  {item.image_url ? (
                    <img src={item.image_url} alt="" className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  ) : (
                    <Gift className="h-12 w-12 text-rose-200 dark:text-rose-800 group-hover:scale-110 transition-transform duration-300" />
                  )}
                  <div className="absolute top-2 left-2">
                    <Badge className="bg-amber-400/90 text-amber-900 text-[10px] font-semibold shadow-sm backdrop-blur-sm">
                      <Star className="h-3 w-3 mr-0.5" /> Хит
                    </Badge>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      wishMut.mutate({ itemId: item.id, add: !isInWishlist(item.id) })
                    }}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm flex items-center justify-center hover:scale-110 transition-transform"
                  >
                    <Heart className={cn('h-4 w-4 transition-colors', isInWishlist(item.id) ? 'fill-rose-500 text-rose-500' : 'text-gray-400')} />
                  </button>
                </div>
                <div className="p-3.5">
                  <p className="text-sm font-semibold truncate">{item.name_ru}</p>
                  <div className="flex items-center justify-between mt-2.5 gap-2">
                    <div className="flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5 text-amber-500" />
                      <span className="text-sm font-bold text-rose-600 dark:text-rose-400">{item.points_price}</span>
                      <span className="text-[10px] text-gray-400">баллов</span>
                    </div>
                    <Button
                      size="sm"
                      className="h-8 text-xs bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl shadow-sm shadow-rose-200 dark:shadow-none"
                      onClick={(e) => {
                        e.stopPropagation()
                        handlePrimaryAction({ ...item, source: 'gift', key: `featured-${item.id}` })
                      }}
                      disabled={!item.can_order || orderMut.isPending}
                    >
                      {item.can_order ? 'Купить' : item.reason_cannot_order ?? 'Недоступно'}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {categories && categories.length > 0 && (
        <div
          className={cn(
            'flex gap-2 overflow-x-auto pb-1 scrollbar-hide',
            'transition-all duration-700 delay-300',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
          )}
        >
          <button
            onClick={() => setSelectedCat(undefined)}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-300',
              !selectedCat
                ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md shadow-rose-200 dark:shadow-none'
                : 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 hover:shadow-md hover:-translate-y-0.5',
            )}
          >
            Все
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-300',
                selectedCat === cat.id
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md shadow-rose-200 dark:shadow-none'
                  : 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 hover:shadow-md hover:-translate-y-0.5',
              )}
            >
              {cat.icon && <span className="mr-1">{cat.icon}</span>}
              {cat.name_ru}
            </button>
          ))}
        </div>
      )}

      <Tabs defaultValue="catalog">
        <TabsList className="rounded-xl">
          <TabsTrigger value="catalog" className="rounded-lg">Каталог</TabsTrigger>
          <TabsTrigger value="orders" className="rounded-lg">Мои заказы ({orders?.items?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="wishlist" className="rounded-lg">Избранное ({wishlist?.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="mt-4">
          <div className="relative mb-4 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Поиск товаров..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 rounded-xl border-gray-200 dark:border-gray-700"
            />
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}
            </div>
          ) : catalogItems.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-900/30 flex items-center justify-center mb-4">
                <Package className="h-8 w-8 text-rose-300" />
              </div>
              <p className="font-semibold text-gray-700 dark:text-gray-200">Нет товаров</p>
              <p className="text-gray-400 text-sm mt-1">Товары скоро появятся</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {catalogItems.map((item, i) => (
                <div
                  key={item.key}
                  className={cn(
                    'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                    'border border-gray-100 dark:border-gray-700',
                    'hover:shadow-lg hover:-translate-y-1 cursor-pointer',
                    'transition-all duration-300',
                  )}
                  style={{ transitionDelay: `${i * 35}ms` }}
                  onClick={() => setSelectedItem(item)}
                >
                  <div className="relative h-32 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 flex items-center justify-center overflow-hidden">
                    {item.image_url ? (
                      <img src={item.image_url} alt="" className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <Gift className="h-10 w-10 text-gray-200 dark:text-gray-700 group-hover:scale-110 transition-transform duration-300" />
                    )}
                    {!item.is_in_stock && (
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
                        <span className="text-white text-xs font-semibold bg-black/50 px-3 py-1 rounded-full">Нет в наличии</span>
                      </div>
                    )}
                    {item.source === 'gift' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          wishMut.mutate({ itemId: item.id, add: !isInWishlist(item.id) })
                        }}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 hover:scale-110 transition-all duration-300"
                      >
                        <Heart className={cn('h-4 w-4 transition-colors', isInWishlist(item.id) ? 'fill-rose-500 text-rose-500' : 'text-gray-400')} />
                      </button>
                    )}
                    {item.source === 'reward' && (
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-white/85 text-rose-700 text-[10px] font-semibold shadow-sm backdrop-blur-sm dark:bg-gray-800/85 dark:text-rose-300">
                          Legacy
                        </Badge>
                      </div>
                    )}
                  </div>
                  <div className="p-3.5">
                    <p className="text-sm font-semibold truncate group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">{item.name_ru}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Coins className="h-3.5 w-3.5 text-amber-500" />
                      <span className="text-sm font-bold text-rose-600 dark:text-rose-400">{item.points_price}</span>
                      {item.source === 'gift' && item.original_points_price && (
                        <span className="text-xs text-gray-400 line-through">{item.original_points_price}</span>
                      )}
                      <span className="text-[10px] text-gray-400">баллов</span>
                    </div>
                    <Button
                      size="sm"
                      className="w-full mt-2.5 h-8 text-xs bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl shadow-sm shadow-rose-200 dark:shadow-none disabled:opacity-50"
                      onClick={(e) => {
                        e.stopPropagation()
                        handlePrimaryAction(item)
                      }}
                      disabled={isActionDisabled(item)}
                    >
                      {getActionLabel(item)}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="orders" className="mt-4">
          {!orders || orders.items.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center mb-4">
                <ShoppingCart className="h-8 w-8 text-blue-300" />
              </div>
              <p className="font-semibold text-gray-700 dark:text-gray-200">Нет заказов</p>
              <p className="text-gray-400 text-sm mt-1">Ваши заказы появятся здесь</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.items.map((order: any) => (
                <div
                  key={order.id}
                  className={cn(
                    'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                    'border border-gray-100 dark:border-gray-700 p-4',
                    'hover:shadow-md transition-all duration-300',
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 to-transparent dark:from-blue-900/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />
                  <div className="relative flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                        <Package className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">Заказ #{order.order_number}</p>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Coins className="h-3 w-3 text-amber-500" /> {order.total_points} баллов
                          </span>
                          <span className="text-xs text-gray-400">{order.total_items} шт.</span>
                        </div>
                        <p className="text-[10px] text-gray-400 mt-0.5">{new Date(order.created_at).toLocaleString('ru')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge className={cn('text-[10px]', STATUS_COLORS[order.status] ?? 'bg-gray-100')}>
                        {STATUS_LABELS[order.status] ?? order.status}
                      </Badge>
                      {order.status === 'created' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-gray-400 hover:text-red-500 hover:bg-red-50"
                          onClick={() => cancelMut.mutate({ id: order.id })}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="wishlist" className="mt-4">
          {!wishlist || wishlist.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-900/30 flex items-center justify-center mb-4">
                <Heart className="h-8 w-8 text-rose-300" />
              </div>
              <p className="font-semibold text-gray-700 dark:text-gray-200">Нет товаров в избранном</p>
              <p className="text-gray-400 text-sm mt-1">Добавляйте понравившиеся товары</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {wishlist.map((w: any) => (
                <div
                  key={w.id}
                  className={cn(
                    'group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800',
                    'border border-gray-100 dark:border-gray-700',
                    'hover:shadow-lg hover:-translate-y-1',
                    'transition-all duration-300',
                  )}
                >
                  <div className="relative h-28 bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 flex items-center justify-center overflow-hidden">
                    {w.item?.image_url ? (
                      <img src={w.item.image_url} alt="" className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <Gift className="h-10 w-10 text-rose-200 dark:text-rose-800" />
                    )}
                    <button
                      onClick={() => wishMut.mutate({ itemId: w.item_id, add: false })}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm flex items-center justify-center hover:scale-110 transition-transform"
                    >
                      <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                    </button>
                  </div>
                  <div className="p-3.5">
                    <p className="text-sm font-semibold truncate">{w.item?.name_ru ?? `Товар #${w.item_id}`}</p>
                    {w.item && (
                      <div className="flex items-center gap-1 mt-1">
                        <Coins className="h-3.5 w-3.5 text-amber-500" />
                        <span className="text-sm font-bold text-rose-600 dark:text-rose-400">{w.item.points_price}</span>
                        <span className="text-[10px] text-gray-400">баллов</span>
                      </div>
                    )}
                    <Button
                      size="sm"
                      className="w-full mt-2.5 h-8 text-xs bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl shadow-sm shadow-rose-200 dark:shadow-none"
                      onClick={() =>
                        openCheckout({
                          id: w.item_id,
                          name_ru: w.item?.name_ru ?? `Товар #${w.item_id}`,
                          image_url: w.item?.image_url ?? null,
                          points_price: w.item?.points_price ?? 0,
                          fulfillment_type: 'delivery',
                        })
                      }
                      disabled={!w.item?.is_in_stock || orderMut.isPending}
                    >
                      Купить
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(selectedItem)} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden sm:max-h-[90vh]">
          {selectedItem && (
            <div className="max-h-[90vh] overflow-y-auto">
              <div className="grid md:grid-cols-[1.1fr,0.9fr]">
                <div className="relative min-h-72 bg-gradient-to-br from-rose-50 via-pink-50 to-orange-50 dark:from-gray-900 dark:via-gray-900 dark:to-rose-950/30 flex items-center justify-center">
                  {selectedItem.image_url ? (
                    <img src={selectedItem.image_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Gift className="h-20 w-20 text-rose-200 dark:text-rose-900" />
                  )}
                </div>

                <div className="p-6 space-y-5">
                  <DialogHeader className="space-y-3 text-left">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <DialogTitle className="text-2xl">{selectedItem.name_ru}</DialogTitle>
                        <DialogDescription className="mt-1">
                          Подробная информация о товаре
                        </DialogDescription>
                      </div>
                      {selectedItem.source === 'reward' && (
                        <Badge className="bg-rose-50 text-rose-700 border-rose-200">Legacy</Badge>
                      )}
                    </div>

                    <div className="inline-flex items-center gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/20 px-4 py-2 w-fit">
                      <Coins className="h-4 w-4 text-amber-500" />
                      <span className="text-lg font-bold text-rose-600 dark:text-rose-300">{selectedItem.points_price}</span>
                      <span className="text-sm text-gray-500">баллов</span>
                    </div>
                  </DialogHeader>

                  <div className="space-y-4 text-sm text-gray-600 dark:text-gray-300">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-gray-400 mb-1">Описание</p>
                      <p className="leading-relaxed">{detailDescription}</p>
                    </div>

                    {selectedItem.source === 'gift' && selectedItem.delivery_info_ru && (
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-gray-400 mb-1">Как получить</p>
                        <p className="leading-relaxed">{selectedItem.delivery_info_ru}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-gray-100 dark:border-gray-800 p-3">
                        <p className="text-xs text-gray-400">Статус</p>
                        <p className="mt-1 font-semibold">
                          {selectedItem.is_in_stock ? 'В наличии' : 'Нет в наличии'}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-gray-100 dark:border-gray-800 p-3">
                        <p className="text-xs text-gray-400">Тип товара</p>
                        <p className="mt-1 font-semibold">
                          {selectedItem.source === 'gift' ? 'Товар из магазина' : 'Награда'}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-gray-100 dark:border-gray-800 p-3">
                        <p className="text-xs text-gray-400">Минимальный уровень</p>
                        <p className="mt-1 font-semibold">
                          {selectedItem.source === 'gift' ? selectedItem.min_level : 1}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-gray-100 dark:border-gray-800 p-3">
                        <p className="text-xs text-gray-400">Остаток</p>
                        <p className="mt-1 font-semibold">
                          {selectedItem.source === 'gift'
                            ? selectedItem.available_quantity ?? selectedItem.stock_quantity ?? 'Без лимита'
                            : selectedItem.stock ?? 'Без лимита'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <DialogFooter className="pt-2">
                    <Button variant="outline" onClick={() => setSelectedItem(null)} className="rounded-xl">
                      Закрыть
                    </Button>
                    <Button
                      className="rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white"
                      onClick={() => handlePrimaryAction(selectedItem)}
                      disabled={isActionDisabled(selectedItem)}
                    >
                      {getActionLabel(selectedItem)}
                    </Button>
                  </DialogFooter>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(checkoutItem)} onOpenChange={(open) => !open && setCheckoutItem(null)}>
        <DialogContent className="max-w-xl sm:max-h-[90vh] overflow-hidden p-0">
          {checkoutItem && (
            <div className="max-h-[90vh] overflow-y-auto">
              <div className="bg-gradient-to-r from-rose-600 via-pink-600 to-red-600 p-6 text-white">
                <DialogHeader>
                  <DialogTitle className="text-white text-xl">Оформление заявки</DialogTitle>
                  <DialogDescription className="text-rose-50/85">
                    Укажите контактные данные, чтобы администратор мог связаться с вами.
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-center gap-4 rounded-2xl border border-gray-100 dark:border-gray-800 p-4">
                  <div className="h-16 w-16 rounded-2xl overflow-hidden bg-rose-50 dark:bg-rose-950/20 flex items-center justify-center flex-shrink-0">
                    {checkoutItem.image_url ? (
                      <img src={checkoutItem.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Gift className="h-8 w-8 text-rose-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{checkoutItem.name_ru}</p>
                    <div className="flex items-center gap-1 mt-1 text-sm">
                      <Coins className="h-4 w-4 text-amber-500" />
                      <span className="font-bold text-rose-600 dark:text-rose-300">{checkoutItem.points_price}</span>
                      <span className="text-gray-400">баллов</span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <UserRound className="h-4 w-4 text-rose-500" /> Имя
                    </label>
                    <Input
                      value={orderForm.contact_name}
                      onChange={(e) => setOrderForm((current) => ({ ...current, contact_name: e.target.value }))}
                      className="mt-1 rounded-xl"
                      placeholder="Как к вам обращаться"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <Phone className="h-4 w-4 text-rose-500" /> Телефон
                    </label>
                    <Input
                      value={orderForm.delivery_phone}
                      onChange={(e) => setOrderForm((current) => ({ ...current, delivery_phone: e.target.value }))}
                      className="mt-1 rounded-xl"
                      placeholder="+992..."
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <Mail className="h-4 w-4 text-rose-500" /> Почта
                    </label>
                    <Input
                      type="email"
                      value={orderForm.contact_email}
                      onChange={(e) => setOrderForm((current) => ({ ...current, contact_email: e.target.value }))}
                      className="mt-1 rounded-xl"
                      placeholder="name@example.com"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-rose-500" /> Адрес
                    </label>
                    <Textarea
                      value={orderForm.delivery_address}
                      onChange={(e) => setOrderForm((current) => ({ ...current, delivery_address: e.target.value }))}
                      className="mt-1 rounded-xl resize-none"
                      rows={3}
                      placeholder="Укажите адрес или удобный ориентир"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Комментарий</label>
                    <Textarea
                      value={orderForm.user_note}
                      onChange={(e) => setOrderForm((current) => ({ ...current, user_note: e.target.value }))}
                      className="mt-1 rounded-xl resize-none"
                      rows={3}
                      placeholder="Дополнительные пожелания по заказу"
                    />
                  </div>
                </div>

                <p className="text-xs text-gray-400">
                  Эти данные попадут администратору вместе с вашей заявкой.
                </p>

                <DialogFooter>
                  <Button variant="outline" className="rounded-xl" onClick={() => setCheckoutItem(null)}>
                    Отмена
                  </Button>
                  <Button
                    className="rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white"
                    onClick={handleSubmitOrder}
                    disabled={orderMut.isPending}
                  >
                    {orderMut.isPending ? 'Отправка...' : 'Купить'}
                  </Button>
                </DialogFooter>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
