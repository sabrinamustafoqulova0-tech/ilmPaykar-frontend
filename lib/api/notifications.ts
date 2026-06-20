import api from './client'
import {
  Notification,
  NotificationApiItem,
  UnreadCount,
  UnreadCountApiResponse,
} from '../types/notifications'
import { PaginatedResponse } from '../types/user'

function normalizeNotification(item: NotificationApiItem): Notification {
  return {
    id: item.id,
    type: item.notification_type,
    title: item.title_ru,
    message: item.message_ru,
    is_read: item.is_read,
    created_at: item.created_at,
    title_ru: item.title_ru,
    title_tj: item.title_tj,
    message_ru: item.message_ru,
    message_tj: item.message_tj,
    action_url: item.action_url,
    reference_type: item.reference_type,
    reference_id: item.reference_id,
    priority: item.priority,
  }
}

export const notificationsApi = {
  list: (params?: { page?: number; page_size?: number; is_read?: boolean }): Promise<PaginatedResponse<Notification>> =>
    api.get<PaginatedResponse<NotificationApiItem>>('/notifications', { params }).then(r => ({
      ...r.data,
      items: r.data.items.map(normalizeNotification),
    })),

  unreadCount: (): Promise<UnreadCount> =>
    api.get<UnreadCountApiResponse>('/notifications/unread-count').then(r => ({
      count: r.data.unread_count,
    })),

  markRead: (id: number) =>
    api.post(`/notifications/${id}/read`).then(r => r.data),

  markAllRead: () =>
    api.post('/notifications/read-all').then(r => r.data),

  delete: (id: number) =>
    api.delete(`/notifications/${id}`).then(r => r.data),
}
