export interface OTPRequest {
  phone: string
}

export interface OTPVerify {
  phone: string
  code: string
}

export interface TokenPair {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface MeResponse {
  id: number
  phone: string
  full_name: string
  full_name_ru?: string
  full_name_tj?: string | null
  employee_code?: string | null
  position?: string | null
  system_role: UserRole
  role: UserRole
  language_pref?: string
  store_id: number | null
  store_name: string | null
  role_id?: number | null
  role_name?: string | null
  avatar_url: string | null
  is_active?: boolean
  points?: number
  level?: number
  level_name_ru?: string | null
  level_name_tj?: string | null
}

export type UserRole = 'learner' | 'sys_admin' | 'ld_admin' | 'hr_admin' | 'store_admin' | 'director'

export const ADMIN_ROLES: UserRole[] = ['sys_admin', 'ld_admin', 'hr_admin', 'store_admin', 'director']
