export interface NotificationApiItem {
  id: number
  notification_type: string
  title_ru: string
  title_tj?: string | null
  message_ru: string
  message_tj?: string | null
  icon?: string | null
  image_url?: string | null
  color?: string | null
  action_url?: string | null
  action_type?: string | null
  reference_type?: string | null
  reference_id?: number | null
  priority?: string | null
  is_read: boolean
  read_at?: string | null
  created_at: string
}

export interface Notification {
  id: number
  type: string
  title: string
  message: string
  is_read: boolean
  created_at: string
  title_ru?: string
  title_tj?: string | null
  message_ru?: string
  message_tj?: string | null
  action_url?: string | null
  reference_type?: string | null
  reference_id?: number | null
  priority?: string | null
}

export interface UnreadCountApiResponse {
  unread_count: number
}

export interface UnreadCount {
  count: number
}
