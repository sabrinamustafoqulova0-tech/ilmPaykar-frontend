import api, { resolveApiUrl } from './client'
import {
  GiftCategoryCreate, GiftCategoryRead, GiftCategoryTree,
  GiftItemCreate, GiftItemRead,
  GiftOrderCreate, GiftOrderRead, GiftOrderStatusUpdate,
  GiftReviewCreate, GiftReviewRead,
  GiftShopStats, UserGiftShopStats, WishlistItemRead,
} from '../types/gift-shop'
import { PaginatedResponse } from '../types/user'

const GIFT_SHOP_API_BASE = '/gifts'

function normalizeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value) return undefined
  return resolveApiUrl(value)
}

function normalizeGiftItem(item: Record<string, unknown>): GiftItemRead {
  return {
    ...(item as unknown as GiftItemRead),
    image_url: normalizeUrl(item.image_url),
    gallery: Array.isArray(item.gallery)
      ? item.gallery.map((entry) => normalizeUrl(entry) ?? String(entry))
      : undefined,
  }
}

function normalizeGiftOrder(order: Record<string, unknown>): GiftOrderRead {
  const items = Array.isArray(order.items) ? order.items : []

  return {
    ...(order as unknown as GiftOrderRead),
    items: items.map((item) => ({
      ...(item as GiftOrderRead['items'][number]),
      item_image_url: normalizeUrl((item as Record<string, unknown>).item_image_url),
    })),
  }
}

function normalizeWishlistItem(item: Record<string, unknown>): WishlistItemRead {
  const giftItem = item.item as Record<string, unknown> | undefined

  return {
    ...(item as unknown as WishlistItemRead),
    item: giftItem ? normalizeGiftItem(giftItem) : (item.item as WishlistItemRead['item']),
  }
}

export const giftShopApi = {
  // Categories
  listCategories: (params?: { parent_id?: number; is_active?: boolean }): Promise<GiftCategoryRead[]> =>
    api.get(`${GIFT_SHOP_API_BASE}/categories`, { params }).then(r =>
      (r.data as GiftCategoryRead[]).map((item) => ({
        ...item,
        image_url: normalizeUrl(item.image_url),
      })),
    ),

  getCategoryTree: (): Promise<GiftCategoryTree[]> =>
    api.get(`${GIFT_SHOP_API_BASE}/categories/tree`).then(r => {
      const normalizeNode = (node: GiftCategoryTree): GiftCategoryTree => ({
        ...node,
        image_url: normalizeUrl(node.image_url),
        children: node.children?.map(normalizeNode) ?? [],
      })

      return (r.data as GiftCategoryTree[]).map(normalizeNode)
    }),

  createCategory: (data: GiftCategoryCreate): Promise<GiftCategoryRead> =>
    api.post(`${GIFT_SHOP_API_BASE}/categories`, data).then(r => ({
      ...(r.data as GiftCategoryRead),
      image_url: normalizeUrl(r.data.image_url),
    })),

  updateCategory: (id: number, data: Partial<GiftCategoryCreate>): Promise<GiftCategoryRead> =>
    api.patch(`${GIFT_SHOP_API_BASE}/categories/${id}`, data).then(r => ({
      ...(r.data as GiftCategoryRead),
      image_url: normalizeUrl(r.data.image_url),
    })),

  deleteCategory: (id: number): Promise<{ message: string }> =>
    api.delete(`${GIFT_SHOP_API_BASE}/categories/${id}`).then(r => r.data),

  // Items
  listItems: (params?: {
    category_id?: number; search?: string; is_featured?: boolean;
    in_stock_only?: boolean; min_price?: number; max_price?: number;
    tags?: string; sort_by?: string; limit?: number; offset?: number
  }): Promise<PaginatedResponse<GiftItemRead>> =>
    api.get(`${GIFT_SHOP_API_BASE}/items`, { params }).then(r => ({
      ...(r.data as PaginatedResponse<GiftItemRead>),
      items: ((r.data as PaginatedResponse<Record<string, unknown>>).items ?? []).map(normalizeGiftItem),
    })),

  getFeaturedItems: (limit?: number): Promise<GiftItemRead[]> =>
    api.get(`${GIFT_SHOP_API_BASE}/items/featured`, { params: { limit } }).then(r =>
      (r.data as Record<string, unknown>[]).map(normalizeGiftItem),
    ),

  getItem: (id: number): Promise<GiftItemRead> =>
    api.get(`${GIFT_SHOP_API_BASE}/items/${id}`).then(r => normalizeGiftItem(r.data as Record<string, unknown>)),

  createItem: (data: GiftItemCreate): Promise<GiftItemRead> =>
    api.post(`${GIFT_SHOP_API_BASE}/items`, data).then(r => normalizeGiftItem(r.data as Record<string, unknown>)),

  uploadItemImage: (file: File): Promise<{ image_url: string }> => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post(`${GIFT_SHOP_API_BASE}/items/upload-image`, fd).then(r => r.data)
  },

  updateItem: (id: number, data: Partial<GiftItemCreate>): Promise<GiftItemRead> =>
    api.patch(`${GIFT_SHOP_API_BASE}/items/${id}`, data).then(r => normalizeGiftItem(r.data as Record<string, unknown>)),

  deleteItem: (id: number): Promise<{ message: string }> =>
    api.delete(`${GIFT_SHOP_API_BASE}/items/${id}`).then(r => r.data),

  updateStock: (id: number, quantityChange: number): Promise<{ message: string }> =>
    api.post(`${GIFT_SHOP_API_BASE}/items/${id}/stock`, null, { params: { quantity_change: quantityChange } }).then(r => r.data),

  // Orders (learner)
  createOrder: (data: GiftOrderCreate): Promise<GiftOrderRead> =>
    api.post(`${GIFT_SHOP_API_BASE}/orders`, data).then(r => normalizeGiftOrder(r.data as Record<string, unknown>)),

  myOrders: (params?: { status?: string; limit?: number; offset?: number }): Promise<PaginatedResponse<GiftOrderRead>> =>
    api.get(`${GIFT_SHOP_API_BASE}/orders`, { params }).then(r => ({
      ...(r.data as PaginatedResponse<GiftOrderRead>),
      items: ((r.data as PaginatedResponse<Record<string, unknown>>).items ?? []).map(normalizeGiftOrder),
    })),

  getOrder: (id: number): Promise<GiftOrderRead> =>
    api.get(`${GIFT_SHOP_API_BASE}/orders/${id}`).then(r => normalizeGiftOrder(r.data as Record<string, unknown>)),

  cancelOrder: (id: number, reason?: string): Promise<{ message: string }> =>
    api.post(`${GIFT_SHOP_API_BASE}/orders/${id}/cancel`, null, { params: { reason } }).then(r => r.data),

  // Admin orders
  adminOrders: (params?: { status?: string; store_id?: number; search?: string; limit?: number; offset?: number }): Promise<PaginatedResponse<GiftOrderRead>> =>
    api.get(`${GIFT_SHOP_API_BASE}/admin/orders`, { params }).then(r => ({
      ...(r.data as PaginatedResponse<GiftOrderRead>),
      items: ((r.data as PaginatedResponse<Record<string, unknown>>).items ?? []).map(normalizeGiftOrder),
    })),

  updateOrderStatus: (id: number, data: GiftOrderStatusUpdate): Promise<{ message: string }> =>
    api.post(`${GIFT_SHOP_API_BASE}/admin/orders/${id}/status`, data).then(r => r.data),

  approveOrder: (id: number, note?: string): Promise<{ message: string }> =>
    api.post(`${GIFT_SHOP_API_BASE}/admin/orders/${id}/approve`, null, { params: { note } }).then(r => r.data),

  readyOrder: (id: number, note?: string): Promise<{ message: string }> =>
    api.post(`${GIFT_SHOP_API_BASE}/admin/orders/${id}/ready`, null, { params: { note } }).then(r => r.data),

  deliverOrder: (id: number, note?: string): Promise<{ message: string }> =>
    api.post(`${GIFT_SHOP_API_BASE}/admin/orders/${id}/deliver`, null, { params: { note } }).then(r => r.data),

  rejectOrder: (id: number, reason: string): Promise<{ message: string }> =>
    api.post(`${GIFT_SHOP_API_BASE}/admin/orders/${id}/reject`, null, { params: { reason } }).then(r => r.data),

  // Wishlist
  getWishlist: (params?: { limit?: number; offset?: number }): Promise<WishlistItemRead[]> =>
    api.get(`${GIFT_SHOP_API_BASE}/wishlist`, { params }).then(r =>
      (r.data as Record<string, unknown>[]).map(normalizeWishlistItem),
    ),

  addToWishlist: (itemId: number): Promise<{ message: string }> =>
    api.post(`${GIFT_SHOP_API_BASE}/wishlist/${itemId}`).then(r => r.data),

  removeFromWishlist: (itemId: number): Promise<{ message: string }> =>
    api.delete(`${GIFT_SHOP_API_BASE}/wishlist/${itemId}`).then(r => r.data),

  // Reviews
  getItemReviews: (itemId: number, params?: { limit?: number; offset?: number }): Promise<GiftReviewRead[]> =>
    api.get(`${GIFT_SHOP_API_BASE}/items/${itemId}/reviews`, { params }).then(r =>
      (r.data as GiftReviewRead[]).map((review) => ({
        ...review,
        images: review.images?.map((entry) => normalizeUrl(entry) ?? entry),
      })),
    ),

  createReview: (data: GiftReviewCreate): Promise<GiftReviewRead> =>
    api.post(`${GIFT_SHOP_API_BASE}/reviews`, data).then(r => r.data),

  // Stats
  myStats: (): Promise<UserGiftShopStats> =>
    api.get(`${GIFT_SHOP_API_BASE}/stats/me`).then(r => r.data),

  adminStats: (): Promise<GiftShopStats> =>
    api.get(`${GIFT_SHOP_API_BASE}/admin/stats`).then(r => r.data),
}
