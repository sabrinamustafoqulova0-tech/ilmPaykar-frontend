export interface RoleCreate {
  code: string
  name_ru: string
  name_tj: string
  description_ru?: string
  description_tj?: string
  role_type?: string
  permissions?: string[]
}

export interface RoleUpdate {
  name_ru?: string
  name_tj?: string
  description_ru?: string
  description_tj?: string
  role_type?: string
  permissions?: string[]
  is_active?: boolean
}

export interface RoleRead {
  id: number
  code: string
  name_ru: string
  name_tj: string
  description_ru: string | null
  description_tj: string | null
  role_type: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface RoleListItem {
  id: number
  code: string
  name_ru: string
  name_tj: string
  role_type: string
  is_active: boolean
}
