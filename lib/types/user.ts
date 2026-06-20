import { UserRole } from './auth'

export interface User {
  id: number
  phone: string
  // Backend sends full_name; full_name_ru/tj come from some endpoints
  full_name: string
  full_name_ru?: string
  full_name_tj?: string | null
  // Backend sends system_role; role is a legacy alias
  system_role: string
  role?: UserRole
  role_id?: number | null
  role_name?: string | null
  store_id: number | null
  store_name?: string | null
  avatar_url?: string | null
  is_active: boolean
  position?: string | null
  created_at: string
  points?: number
  level?: number
}

export interface Store {
  id: number
  code: string
  name_ru: string
  name_tj: string
  city: string | null
  is_active: boolean
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page?: number
  page_size?: number
  pages?: number
}
