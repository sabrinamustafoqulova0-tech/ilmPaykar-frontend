import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { giftShopApi } from '../api/gift-shop'
import { GiftCategoryCreate, GiftItemCreate, GiftOrderCreate, GiftReviewCreate } from '../types/gift-shop'

const STALE = 2 * 60 * 1000

// Categories
export const useGiftCategories = (parentId?: number) =>
  useQuery({ queryKey: ['gift-categories', parentId], queryFn: () => giftShopApi.listCategories({ parent_id: parentId }), staleTime: STALE })

export const useGiftCategoryTree = () =>
  useQuery({ queryKey: ['gift-category-tree'], queryFn: () => giftShopApi.getCategoryTree(), staleTime: STALE })

// Items
export const useGiftItems = (params?: Parameters<typeof giftShopApi.listItems>[0]) =>
  useQuery({ queryKey: ['gift-items', params], queryFn: () => giftShopApi.listItems(params), staleTime: STALE })

export const useGiftFeaturedItems = (limit?: number) =>
  useQuery({ queryKey: ['gift-featured', limit], queryFn: () => giftShopApi.getFeaturedItems(limit), staleTime: STALE })

export const useGiftItem = (id: number) =>
  useQuery({ queryKey: ['gift-item', id], queryFn: () => giftShopApi.getItem(id), enabled: id > 0, staleTime: STALE })

// Orders (learner)
export const useMyGiftOrders = (params?: Parameters<typeof giftShopApi.myOrders>[0]) =>
  useQuery({ queryKey: ['my-gift-orders', params], queryFn: () => giftShopApi.myOrders(params), staleTime: STALE })

// Wishlist
export const useGiftWishlist = () =>
  useQuery({ queryKey: ['gift-wishlist'], queryFn: () => giftShopApi.getWishlist(), staleTime: STALE })

// Stats
export const useMyGiftStats = () =>
  useQuery({ queryKey: ['my-gift-stats'], queryFn: () => giftShopApi.myStats(), staleTime: STALE })

export const useGiftAdminStats = () =>
  useQuery({ queryKey: ['gift-admin-stats'], queryFn: () => giftShopApi.adminStats(), staleTime: STALE })

// Admin orders
export const useAdminGiftOrders = (params?: Parameters<typeof giftShopApi.adminOrders>[0]) =>
  useQuery({ queryKey: ['admin-gift-orders', params], queryFn: () => giftShopApi.adminOrders(params), staleTime: STALE })

// Mutations
export const useCreateGiftCategory = () => {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: GiftCategoryCreate) => giftShopApi.createCategory(data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['gift-categories'] }); qc.invalidateQueries({ queryKey: ['gift-category-tree'] }) } })
}

export const useCreateGiftItem = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: GiftItemCreate) => giftShopApi.createItem(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gift-items'] })
      qc.invalidateQueries({ queryKey: ['gift-featured'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}

export const useUploadGiftItemImage = () =>
  useMutation({ mutationFn: (file: File) => giftShopApi.uploadItemImage(file) })

export const useUpdateGiftItem = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<GiftItemCreate> }) => giftShopApi.updateItem(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['gift-items'] })
      qc.invalidateQueries({ queryKey: ['gift-featured'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
      qc.invalidateQueries({ queryKey: ['gift-item', variables.id] })
    },
  })
}

export const useDeleteGiftItem = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => giftShopApi.deleteItem(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gift-items'] })
      qc.invalidateQueries({ queryKey: ['gift-featured'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}

export const useCreateGiftOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: GiftOrderCreate) => giftShopApi.createOrder(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-gift-orders'] })
      qc.invalidateQueries({ queryKey: ['my-gift-stats'] })
      qc.invalidateQueries({ queryKey: ['admin-gift-orders'] })
      qc.invalidateQueries({ queryKey: ['gamification', 'me'] })
      qc.invalidateQueries({ queryKey: ['gift-items'] })
      qc.invalidateQueries({ queryKey: ['gift-featured'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}

export const useCancelGiftOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) => giftShopApi.cancelOrder(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-gift-orders'] })
      qc.invalidateQueries({ queryKey: ['my-gift-stats'] })
      qc.invalidateQueries({ queryKey: ['admin-gift-orders'] })
      qc.invalidateQueries({ queryKey: ['gamification', 'me'] })
      qc.invalidateQueries({ queryKey: ['gift-items'] })
      qc.invalidateQueries({ queryKey: ['gift-featured'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}

export const useApproveGiftOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, note }: { id: number; note?: string }) => giftShopApi.approveOrder(id, note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-gift-orders'] })
      qc.invalidateQueries({ queryKey: ['gift-items'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}

export const useDeliverGiftOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, note }: { id: number; note?: string }) => giftShopApi.deliverOrder(id, note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-gift-orders'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}

export const useReadyGiftOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, note }: { id: number; note?: string }) => giftShopApi.readyOrder(id, note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-gift-orders'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}

export const useRejectGiftOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => giftShopApi.rejectOrder(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-gift-orders'] })
      qc.invalidateQueries({ queryKey: ['gift-items'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}

export const useToggleWishlist = () => {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ itemId, add }: { itemId: number; add: boolean }) => add ? giftShopApi.addToWishlist(itemId) : giftShopApi.removeFromWishlist(itemId), onSuccess: () => qc.invalidateQueries({ queryKey: ['gift-wishlist'] }) })
}

export const useCreateGiftReview = () => {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: GiftReviewCreate) => giftShopApi.createReview(data), onSuccess: () => qc.invalidateQueries({ queryKey: ['gift-items'] }) })
}

export const useUpdateGiftStock = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, change }: { id: number; change: number }) => giftShopApi.updateStock(id, change),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gift-items'] })
      qc.invalidateQueries({ queryKey: ['gift-featured'] })
      qc.invalidateQueries({ queryKey: ['gift-admin-stats'] })
    },
  })
}
