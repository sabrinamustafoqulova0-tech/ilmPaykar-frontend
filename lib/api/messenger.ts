import api from './client'
import { Conversation, Message, UnreadSummary, SupportTicket } from '../types/messenger'

export const messengerApi = {
  conversations: (): Promise<Conversation[]> =>
    api.get('/messenger/conversations').then(r => r.data),

  conversation: (id: number): Promise<Conversation> =>
    api.get(`/messenger/conversations/${id}`).then(r => r.data),

  messages: (conversationId: number, params?: { before_id?: number; limit?: number }): Promise<Message[]> =>
    api.get(`/messenger/conversations/${conversationId}/messages`, { params }).then(r => r.data),

  send: (conversationId: number, content: string) =>
    api.post(`/messenger/conversations/${conversationId}/send`, { content }).then(r => r.data),

  uploadAttachment: (
    conversationId: number,
    file: File,
  ): Promise<{ id: number; filename: string; file_url: string; file_type: string; content_type: string; file_size: number; created_at: string }> => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post(`/messenger/conversations/${conversationId}/upload`, fd).then(r => r.data)
  },

  sendWithAttachments: (
    conversationId: number,
    data: { content?: string; attachment_ids: number[]; reply_to_id?: number | null }
  ): Promise<Message> => {
    const params = new URLSearchParams()
    if (data.content) params.append('content', data.content)
    if (data.reply_to_id != null) params.append('reply_to_id', String(data.reply_to_id))
    for (const id of data.attachment_ids) params.append('attachment_ids', String(id))
    const query = params.toString()
    const url = query
      ? `/messenger/conversations/${conversationId}/send-with-attachment?${query}`
      : `/messenger/conversations/${conversationId}/send-with-attachment`
    return api.post(url).then(r => r.data)
  },

  markRead: (conversationId: number) =>
    api.post(`/messenger/conversations/${conversationId}/read`).then(r => r.data),

  create: (data: { member_ids: number[]; conversation_type: 'direct' | 'group'; title?: string; description?: string }) =>
    api.post('/messenger/conversations', data).then(r => r.data),

  unread: (): Promise<UnreadSummary> =>
    api.get('/messenger/unread').then(r => r.data),

  createSupportTicket: (data: { subject: string; message: string; category?: string; priority?: string }): Promise<SupportTicket> =>
    api.post('/messenger/support', data).then(r => r.data),

  getSupportTickets: (): Promise<SupportTicket[]> =>
    api.get('/messenger/support').then(r => r.data),

  // Admin support queue
  adminSupportQueue: (params?: { status?: string; category?: string }): Promise<SupportTicket[]> =>
    api.get('/messenger/support/admin/queue', { params }).then(r => r.data),

  adminSupportStats: () =>
    api.get('/messenger/support/admin/stats').then(r => r.data),

  adminAssignTicket: (ticketId: number): Promise<SupportTicket> =>
    api.post(`/messenger/support/admin/${ticketId}/assign`).then(r => r.data),
}
