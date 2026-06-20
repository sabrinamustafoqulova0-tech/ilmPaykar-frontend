export type GiftOrderStatus = 'created' | 'approved' | 'ready' | 'delivered' | 'cancelled' | 'rejected'
export type FulfillmentType = 'pickup' | 'delivery' | 'digital'

export interface GiftCategoryCreate {
  name_ru: string
  name_tj: string
  description_ru?: string
  description_tj?: string
  parent_id?: number
  icon?: string
  image_url?: string
  color?: string
  sort_order?: number
  is_active?: boolean
}

export interface GiftCategoryRead extends GiftCategoryCreate {
  id: number
  created_at: string
  updated_at: string
  items_count: number
}

export interface GiftCategoryTree extends GiftCategoryRead {
  children: GiftCategoryTree[]
}

export interface GiftItemCreate {
  category_id?: number
  name_ru: string
  name_tj: string
  description_ru?: string
  description_tj?: string
  short_description_ru?: string
  short_description_tj?: string
  sku?: string
  image_url?: string
  gallery?: string[]
  points_price: number
  original_points_price?: number
  stock_quantity?: number
  low_stock_threshold?: number
  min_level?: number
  max_per_user?: number
  max_per_order?: number
  fulfillment_type?: FulfillmentType
  pickup_store_ids?: number[]
  delivery_info_ru?: string
  delivery_info_tj?: string
  is_active?: boolean
  is_featured?: boolean
  available_from?: string
  available_until?: string
  sort_order?: number
  tags?: string[]
}

export interface GiftItemRead {
  id: number
  category_id?: number
  category_name?: string
  name_ru: string
  name_tj: string
  description_ru?: string
  description_tj?: string
  short_description_ru?: string
  short_description_tj?: string
  sku?: string
  image_url?: string
  gallery?: string[]
  points_price: number
  original_points_price?: number
  discount_percent?: number
  stock_quantity?: number
  available_quantity?: number
  is_in_stock: boolean
  min_level: number
  max_per_user?: number
  max_per_order: number
  fulfillment_type: string
  pickup_store_ids?: number[]
  delivery_info_ru?: string
  delivery_info_tj?: string
  is_active: boolean
  is_featured: boolean
  available_from?: string
  available_until?: string
  tags?: string[]
  total_ordered: number
  total_delivered: number
  can_order: boolean
  reason_cannot_order?: string
  created_at: string
}

export interface GiftItemListRead {
  id: number
  category_id?: number
  name_ru: string
  name_tj: string
  short_description_ru?: string
  image_url?: string
  points_price: number
  original_points_price?: number
  is_in_stock: boolean
  is_featured: boolean
  min_level: number
  tags?: string[]
}

export interface OrderItemCreate {
  item_id: number
  quantity?: number
}

export interface GiftOrderCreate {
  items: OrderItemCreate[]
  fulfillment_type?: FulfillmentType
  pickup_store_id?: number
  contact_name?: string
  contact_email?: string
  delivery_address?: string
  delivery_phone?: string
  user_note?: string
}

export interface GiftOrderItemRead {
  id: number
  item_id: number
  item_name_ru: string
  item_name_tj: string
  item_image_url?: string
  quantity: number
  points_price: number
  total_points: number
  digital_code?: string
  digital_delivered_at?: string
}

export interface GiftOrderRead {
  id: number
  order_number: string
  user_id: number
  user_name?: string
  contact_name?: string
  contact_email?: string
  total_points: number
  total_items: number
  status: GiftOrderStatus
  status_display: string
  fulfillment_type: string
  pickup_store_id?: number
  pickup_store_name?: string
  delivery_address?: string
  delivery_phone?: string
  user_note?: string
  admin_note?: string
  cancel_reason?: string
  created_at: string
  updated_at: string
  items: GiftOrderItemRead[]
}

export interface GiftOrderStatusUpdate {
  status: GiftOrderStatus
  note?: string
}

export interface GiftReviewCreate {
  item_id: number
  order_id: number
  rating: number
  title?: string
  text?: string
  images?: string[]
}

export interface GiftReviewRead {
  id: number
  item_id: number
  user_id: number
  user_name?: string
  order_id: number
  rating: number
  title?: string
  text?: string
  images?: string[]
  helpful_count: number
  is_approved: boolean
  created_at: string
}

export interface GiftShopStats {
  total_items: number
  active_items: number
  featured_items: number
  low_stock_items: number
  out_of_stock_items: number
  total_orders: number
  pending_orders: number
  delivered_orders: number
  total_points_spent: number
  top_items: Array<{ id: number; name: string; orders: number }>
  orders_by_status: Record<string, number>
}

export interface UserGiftShopStats {
  total_orders: number
  total_points_spent: number
  pending_orders: number
  delivered_orders: number
  wishlist_count: number
  reviews_count: number
}

export interface WishlistItemRead {
  id: number
  item_id: number
  item: GiftItemListRead
  added_at: string
  notify_on_sale: boolean
  notify_on_restock: boolean
}
