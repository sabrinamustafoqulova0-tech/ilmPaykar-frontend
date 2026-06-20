export interface Conversation {
  id: number
  conversation_type: 'direct' | 'group' | 'support'
  title: string | null
  description: string | null
  avatar_url: string | null

  // For direct chats - other user info
  other_user_id: number | null
  other_user_name: string | null
  other_user_avatar: string | null
  other_user_online: boolean | null

  // Last message preview
  last_message_preview: string | null
  last_message_at: string | null
  last_message_sender_id: number | null

  // Unread count
  unread_count: number

  // Settings
  is_muted: boolean
  is_archived: boolean

  // Support ticket
  support_ticket_id: number | null
  support_ticket_status: string | null

  created_at: string
}

export interface Message {
  id: number
  conversation_id: number
  sender_id: number
  sender_name: string | null
  sender_avatar: string | null
  message_type: 'text' | 'image' | 'file' | 'system'
  content: string
  reply_to_id: number | null
  reply_preview: string | null
  is_edited: boolean
  is_deleted: boolean
  attachments: MessageAttachment[]
  created_at: string
}

export interface MessageAttachment {
  id: number
  file_name: string
  file_url: string
  file_size: number
  mime_type: string
  thumbnail_url: string | null
  width: number | null
  height: number | null
}

export interface UnreadSummary {
  total_unread: number
  conversations_with_unread: number
  support_tickets_unread: number
}

export interface SupportTicket {
  id: number
  ticket_number: string
  subject: string
  category: string
  priority: string
  status: string
  user_id: number
  user_name: string | null
  assigned_to: number | null
  assigned_name: string | null
  conversation_id: number | null
  unread_count: number
  created_at: string
  first_response_at: string | null
  resolved_at: string | null
  rating: number | null
}
