'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { useGiftItems, useGiftAdminStats, useCreateGiftItem, useGiftCategoryTree, useCreateGiftCategory, useUpdateGiftStock, useUploadGiftItemImage } from '@/lib/hooks/useGiftShop'
import { GiftItemCreate, GiftCategoryCreate } from '@/lib/types/gift-shop'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Gift, Plus, Package, ShoppingCart, Star, AlertTriangle, X, Search, FolderTree, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

/* ───── animated counter ───── */
function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!target) { setV(0); return }
    let start = 0
    const step = Math.ceil(target / (ms / 16))
    const id = setInterval(() => { start += step; if (start >= target) { setV(target); clearInterval(id) } else setV(start) }, 16)
    return () => clearInterval(id)
  }, [target, ms])
  return v
}

/* ───── stagger wrapper ───── */
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t) }, [delay])
  return <div className={cn('transition-all duration-500', show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4', className)}>{children}</div>
}

/* ───── filter pill ───── */
function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn(
      'px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-300',
      active ? 'bg-rose-600 text-white shadow-lg shadow-rose-200 scale-105' : 'bg-white text-gray-500 hover:bg-rose-50 border border-gray-200'
    )}>{children}</button>
  )
}

type ItemFilterType = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock' | 'featured'

export default function AdminGiftShopPage() {
  const [search, setSearch] = useState('')
  const [itemFilter, setItemFilter] = useState<ItemFilterType>('all')
  const [itemForm, setItemForm] = useState<Partial<GiftItemCreate>>({ fulfillment_type: 'pickup', points_price: 100 })
  const [catForm, setCatForm] = useState<Partial<GiftCategoryCreate>>({})
  const [itemOpen, setItemOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [itemImageFile, setItemImageFile] = useState<File | null>(null)
  const [itemImagePreview, setItemImagePreview] = useState<string | null>(null)
  const itemImageInputRef = useRef<HTMLInputElement>(null)

  const { data: stats } = useGiftAdminStats()
  const { data: items, isLoading } = useGiftItems({ limit: 100, sort_by: 'newest' })
  const { data: categories } = useGiftCategoryTree()
  const createItemMut = useCreateGiftItem()
  const uploadItemImageMut = useUploadGiftItemImage()
  const createCatMut = useCreateGiftCategory()
  const stockMut = useUpdateGiftStock()

  // Animated counters
  const cTotal = useCountUp(items?.items.length ?? 0)
  const cActive = useCountUp(stats?.active_items ?? 0)
  const cPending = useCountUp(stats?.pending_orders ?? 0)

  // Filter items
  const filteredItems = items?.items.filter((item: any) => {
    if (itemFilter === 'all') return true
    if (itemFilter === 'in_stock') return item.is_in_stock
    if (itemFilter === 'low_stock') return item.stock_quantity !== null && item.stock_quantity <= 5 && item.is_in_stock
    if (itemFilter === 'out_of_stock') return !item.is_in_stock
    if (itemFilter === 'featured') return item.is_featured
    return true
  }).filter((item: any) => {
    if (!search) return true
    return item.name_ru.toLowerCase().includes(search.toLowerCase())
  })

  const inStockCount = items?.items.filter((i: any) => i.is_in_stock).length ?? 0
  const lowStockCount = items?.items.filter((i: any) => i.stock_quantity !== null && i.stock_quantity <= 5 && i.is_in_stock).length ?? 0
  const featuredCount = items?.items.filter((i: any) => i.is_featured).length ?? 0

  const resetItemForm = () => {
    setItemForm({ fulfillment_type: 'pickup', points_price: 100 })
    setItemImageFile(null)
    setItemImagePreview(null)
    if (itemImageInputRef.current) {
      itemImageInputRef.current.value = ''
    }
  }

  const handleItemImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setItemImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setItemImagePreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleCreateItem = async () => {
    if (!itemForm.name_ru || !itemForm.name_tj || !itemForm.points_price) return toast.error('Заполните обязательные поля')
    try {
      const payload: GiftItemCreate = { ...itemForm } as GiftItemCreate
      if (itemImageFile) {
        const upload = await uploadItemImageMut.mutateAsync(itemImageFile)
        payload.image_url = upload.image_url
      }
      await createItemMut.mutateAsync(payload)
      toast.success('Товар создан')
      resetItemForm()
      setItemOpen(false)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  const handleCreateCat = async () => {
    if (!catForm.name_ru || !catForm.name_tj) return toast.error('Заполните название')
    try {
      await createCatMut.mutateAsync(catForm as GiftCategoryCreate)
      toast.success('Категория создана')
      setCatForm({})
      setCatOpen(false)
    } catch (e: any) { toast.error(e?.response?.data?.detail ?? 'Ошибка') }
  }

  return (
    <div className="space-y-6">
      {/* ═══ Hero Banner ═══ */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-pink-600 to-red-700 p-8 text-white">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-pink-400/15 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-red-400/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Gift className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Магазин подарков</h1>
                <p className="text-white/70 text-sm">Каталог товаров, заказы и управление баллами</p>
              </div>
            </div>
          </div>
          <Button
            onClick={() => setItemOpen(true)}
            className="bg-white/20 backdrop-blur-sm hover:bg-white/30 border border-white/20 text-white shadow-lg"
          >
            <Plus className="h-4 w-4 mr-2" /> Новый товар
          </Button>
        </div>

        {/* KPI row */}
        <div className="relative grid grid-cols-3 gap-4 mt-6">
          {[
            { label: 'Товаров', value: cTotal, icon: Package },
            { label: 'Активных', value: cActive, icon: Gift },
            { label: 'Заказов', value: cPending, icon: ShoppingCart },
          ].map((s, i) => (
            <FadeIn key={s.label} delay={i * 100}>
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
                <s.icon className="h-5 w-5 text-white/60 mb-1" />
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-white/60">{s.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>

      {/* ═══ Search & Filters ═══ */}
      <FadeIn delay={200}>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Поиск товаров..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 rounded-xl border-gray-200"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <FilterPill active={itemFilter === 'all'} onClick={() => setItemFilter('all')}>Все ({items?.items.length ?? 0})</FilterPill>
            <FilterPill active={itemFilter === 'in_stock'} onClick={() => setItemFilter('in_stock')}>В наличии ({inStockCount})</FilterPill>
            <FilterPill active={itemFilter === 'featured'} onClick={() => setItemFilter('featured')}>Избранные ({featuredCount})</FilterPill>
            <FilterPill active={itemFilter === 'low_stock'} onClick={() => setItemFilter('low_stock')}>Мало ({lowStockCount})</FilterPill>
          </div>
        </div>
      </FadeIn>

      {/* ═══ Quick Actions Row ═══ */}
      <FadeIn delay={250}>
        <div className="flex gap-3">
          <Button
            asChild
            variant="outline"
            className="rounded-xl border-gray-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
          >
            <Link href="/admin/gift-shop/orders">
              <ShoppingCart className="h-4 w-4 mr-2" /> Заказы ({stats?.pending_orders ?? 0})
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => setCategoriesOpen(true)}
            className="rounded-xl border-gray-200 hover:bg-pink-50 hover:text-pink-700 hover:border-pink-200"
          >
            <FolderTree className="h-4 w-4 mr-2" /> Категории ({categories?.length ?? 0})
          </Button>
        </div>
      </FadeIn>

      {/* ═══ Items List ═══ */}
      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : !filteredItems || filteredItems.length === 0 ? (
        <FadeIn delay={300}>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center mx-auto mb-4">
                <Package className="h-8 w-8 text-rose-300" />
              </div>
              <p className="text-gray-400 font-medium">
                {search || itemFilter !== 'all' ? 'Товары не найдены' : 'Нет товаров'}
              </p>
              <p className="text-xs text-gray-300 mt-1">
                {search || itemFilter !== 'all' ? 'Попробуйте изменить фильтры' : 'Создайте первый товар'}
              </p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item: any, idx: number) => (
            <FadeIn key={item.id} delay={150 + idx * 60}>
              <Card className={cn(
                'group rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5',
                'border-l-4',
                !item.is_in_stock ? 'border-l-red-400 hover:shadow-red-100' : 
                item.stock_quantity !== null && item.stock_quantity <= 5 ? 'border-l-amber-400 hover:shadow-amber-100' : 
                item.is_featured ? 'border-l-rose-400 hover:shadow-rose-100' : 
                'border-l-emerald-400 hover:shadow-emerald-100'
              )}>
                <CardContent className="p-5 flex items-center gap-4">
                  {item.image_url ? (
                    <img src={item.image_url} alt="" className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center flex-shrink-0">
                      <Gift className="h-6 w-6 text-rose-500" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm truncate">{item.name_ru}</p>
                      {item.is_featured && (
                        <Badge className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
                          <Star className="h-3 w-3 mr-1" /> Избранный
                        </Badge>
                      )}
                      {!item.is_in_stock && (
                        <Badge className="text-[10px] bg-red-50 text-red-700 border-red-200">Нет в наличии</Badge>
                      )}
                      {item.stock_quantity !== null && item.stock_quantity <= 5 && item.is_in_stock && (
                        <Badge className="text-[10px] bg-orange-50 text-orange-700 border-orange-200">
                          <AlertTriangle className="h-3 w-3 mr-1" /> {item.stock_quantity} шт
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
                      <Badge variant="outline" className="text-[10px] bg-rose-50 text-rose-700 border-rose-200">
                        {item.points_price} баллов
                      </Badge>
                      {item.original_points_price && (
                        <span className="line-through text-gray-400">{item.original_points_price}</span>
                      )}
                      {item.category_name && <span>{item.category_name}</span>}
                      <span>Уровень {item.min_level ?? 1}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => stockMut.mutate({ id: item.id, change: 10 })}
                      className="text-xs rounded-xl h-9 px-3 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                    >
                      +10
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          ))}
        </div>
      )}

      {/* ═══ Categories Dialog ═══ */}
      <Dialog open={categoriesOpen} onOpenChange={setCategoriesOpen}>
        <DialogContent className="max-w-2xl rounded-2xl p-0 overflow-hidden max-h-[80vh] overflow-y-auto">
          <div className="bg-gradient-to-r from-pink-600 via-rose-600 to-red-600 p-6 text-white sticky top-0 z-10">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center justify-between text-lg">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                    <FolderTree className="h-5 w-5" />
                  </div>
                  Категории
                </div>
                <Button
                  size="sm"
                  onClick={() => { setCategoriesOpen(false); setCatOpen(true) }}
                  className="bg-white/20 hover:bg-white/30 border border-white/20 text-white"
                >
                  <Plus className="h-4 w-4 mr-1" /> Создать
                </Button>
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6">
            {!categories || categories.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-pink-50 flex items-center justify-center mx-auto mb-4">
                  <FolderTree className="h-8 w-8 text-pink-300" />
                </div>
                <p className="text-gray-400 font-medium">Нет категорий</p>
                <p className="text-xs text-gray-300 mt-1">Создайте первую категорию</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {categories.map((cat) => (
                  <Card key={cat.id} className="rounded-2xl border-l-4 border-l-pink-400 hover:shadow-md transition-all">
                    <CardContent className="p-4 text-center">
                      <span className="text-3xl">{cat.icon ?? '🎁'}</span>
                      <p className="text-sm font-semibold mt-2">{cat.name_ru}</p>
                      <p className="text-[10px] text-gray-400">{cat.items_count} товаров</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══ Create Item Dialog ═══ */}
      <Dialog
        open={itemOpen}
        onOpenChange={(open) => {
          setItemOpen(open)
          if (!open) resetItemForm()
        }}
      >
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden max-h-[90vh] overflow-y-auto">
          <div className="bg-gradient-to-r from-rose-600 via-pink-600 to-red-600 p-6 text-white sticky top-0 z-10">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Plus className="h-5 w-5" />
                </div>
                Новый товар
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Фото товара</label>
              <input
                ref={itemImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleItemImageSelect}
              />
              {itemImagePreview ? (
                <div className="relative mt-1 overflow-hidden rounded-2xl border border-gray-200">
                  <img src={itemImagePreview} alt="" className="h-40 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setItemImageFile(null)
                      setItemImagePreview(null)
                      if (itemImageInputRef.current) itemImageInputRef.current.value = ''
                    }}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-xl bg-black/50 text-white transition hover:bg-black/70"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => itemImageInputRef.current?.click()}
                  className="mt-1 flex h-32 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/70 text-gray-400 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-500"
                >
                  <ImageIcon className="h-6 w-6" />
                  <span className="text-xs">Выберите изображение товара</span>
                </button>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Название (рус) *</label>
              <Input 
                value={itemForm.name_ru ?? ''} 
                onChange={e => setItemForm(f => ({ ...f, name_ru: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Название (тадж) *</label>
              <Input 
                value={itemForm.name_tj ?? ''} 
                onChange={e => setItemForm(f => ({ ...f, name_tj: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Описание (рус)</label>
              <Textarea 
                value={itemForm.description_ru ?? ''} 
                onChange={e => setItemForm(f => ({ ...f, description_ru: e.target.value }))} 
                rows={2}
                className="mt-1 rounded-xl resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Описание (тадж)</label>
              <Textarea
                value={itemForm.description_tj ?? ''}
                onChange={e => setItemForm(f => ({ ...f, description_tj: e.target.value }))}
                rows={2}
                className="mt-1 rounded-xl resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Цена (баллы) *</label>
                <Input 
                  type="number" 
                  value={itemForm.points_price ?? ''} 
                  onChange={e => setItemForm(f => ({ ...f, points_price: +e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Старая цена</label>
                <Input 
                  type="number" 
                  value={itemForm.original_points_price ?? ''} 
                  onChange={e => setItemForm(f => ({ ...f, original_points_price: +e.target.value || undefined }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Остаток</label>
                <Input 
                  type="number" 
                  value={itemForm.stock_quantity ?? ''} 
                  onChange={e => setItemForm(f => ({ ...f, stock_quantity: +e.target.value || undefined }))} 
                  placeholder="∞"
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Мин. уровень</label>
                <Input 
                  type="number" 
                  value={itemForm.min_level ?? 1} 
                  onChange={e => setItemForm(f => ({ ...f, min_level: +e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>
            {categories && categories.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-700">Категория</label>
                <Select 
                  value={String(itemForm.category_id ?? '')} 
                  onValueChange={(v: string) => setItemForm(f => ({ ...f, category_id: +v }))}
                >
                  <SelectTrigger className="mt-1 rounded-xl">
                    <SelectValue placeholder="Выберите категорию" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name_ru}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button variant="outline" onClick={() => { resetItemForm(); setItemOpen(false) }} className="rounded-xl">Отмена</Button>
            <Button 
              onClick={handleCreateItem} 
              disabled={createItemMut.isPending || uploadItemImageMut.isPending}
              className="rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700"
            >
              {createItemMut.isPending || uploadItemImageMut.isPending ? 'Создание...' : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══ Create Category Dialog ═══ */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-pink-600 via-rose-600 to-red-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2 text-lg">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <FolderTree className="h-5 w-5" />
                </div>
                Новая категория
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Название (рус)</label>
              <Input 
                value={catForm.name_ru ?? ''} 
                onChange={e => setCatForm(f => ({ ...f, name_ru: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Название (тадж)</label>
              <Input 
                value={catForm.name_tj ?? ''} 
                onChange={e => setCatForm(f => ({ ...f, name_tj: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Иконка (emoji)</label>
              <Input 
                value={catForm.icon ?? ''} 
                onChange={e => setCatForm(f => ({ ...f, icon: e.target.value }))}
                placeholder="🎁"
                className="mt-1 rounded-xl"
              />
            </div>
          </div>
          <DialogFooter className="px-6 pb-6 gap-2">
            <Button variant="outline" onClick={() => setCatOpen(false)} className="rounded-xl">Отмена</Button>
            <Button 
              onClick={handleCreateCat} 
              disabled={createCatMut.isPending}
              className="rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700"
            >
              {createCatMut.isPending ? 'Создание...' : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
