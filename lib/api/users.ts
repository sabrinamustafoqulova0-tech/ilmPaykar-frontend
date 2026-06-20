import api from './client'
import { User, PaginatedResponse, Store } from '../types/user'

export interface BulkResult {
  success: boolean
  message: string
  updated_count?: number
  deleted_count?: number
  deactivated_count?: number
  activated_count?: number
  assigned_count?: number
}

export interface Role {
  id: number
  code: string
  name_ru: string
  name_tj: string
  role_type: string
  is_active: boolean
}

export interface UserUpdateData {
  full_name?: string
  store_id?: number | null
  role_id?: number | null
  system_role?: string
  position?: string
  department?: string
}

export interface UserCreateData {
  phone: string
  full_name: string
  store_id?: number | null
  role_id?: number | null
  system_role?: string
  position?: string
}

export const usersApi = {
  list: (params?: {
    page?: number
    page_size?: number
    user_id?: number        // filter by exact ID
    role_id?: number        // filter by role FK id
    system_role?: string    // filter by system_role code
    store_id?: number
    search?: string
    status?: string         // 'active' | 'inactive'
    sort_by?: string        // 'id' | 'full_name'
    sort_order?: string     // 'asc' | 'desc'
  }): Promise<PaginatedResponse<User>> =>
    api.get('/users', { params }).then(r => r.data),

  get: (id: number): Promise<User> =>
    api.get(`/users/${id}`).then(r => r.data),

  create: (data: UserCreateData): Promise<User> =>
    api.post('/users', data).then(r => r.data),

  update: (id: number, data: UserUpdateData) =>
    api.patch(`/users/${id}`, data).then(r => r.data),

  delete: (id: number): Promise<{ success: boolean; message: string }> =>
    api.delete(`/users/${id}`).then(r => r.data),

  forceDelete: (id: number): Promise<{ success: boolean; message: string }> =>
    api.delete(`/users/${id}/force-delete`).then(r => r.data),

  stores: (): Promise<Store[]> =>
    api.get('/stores').then(r => r.data),

  roles: (): Promise<Role[]> =>
    api.get('/roles').then(r => r.data),

  bulkDeactivate: (userIds: number[]): Promise<BulkResult> =>
    api.post('/users/bulk-deactivate', { user_ids: userIds }).then(r => r.data),

  bulkActivate: (userIds: number[]): Promise<BulkResult> =>
    api.post('/users/bulk-activate', userIds).then(r => r.data),

  bulkAssignRole: (userIds: number[], roleId: number): Promise<BulkResult> =>
    api.post(`/users/bulk-assign-role?role_id=${roleId}`, userIds).then(r => r.data),

  bulkDelete: (userIds: number[]): Promise<BulkResult> =>
    api.post('/users/bulk-delete', userIds).then(r => r.data),
}
