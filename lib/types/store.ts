export interface StoreCreate {
  code: string
  name_ru: string
  name_tj: string
  city?: string
  region?: string
  address?: string
}

export interface StoreUpdate {
  name_ru?: string
  name_tj?: string
  city?: string
  region?: string
  address?: string
  is_active?: boolean
}

export interface StoreRead {
  id: number
  code: string
  name_ru: string
  name_tj: string
  city: string | null
  region: string | null
  address: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface StoreListItem {
  id: number
  code: string
  name_ru: string
  name_tj: string
  city: string | null
  is_active: boolean
}
