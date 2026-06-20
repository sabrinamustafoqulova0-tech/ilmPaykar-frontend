import api from './client'
import { StoreCreate, StoreUpdate, StoreRead, StoreListItem } from '../types/store'

export const storesApi = {
  list: (params?: { active_only?: boolean }) =>
    api.get<StoreListItem[]>('/stores', { params }).then(r => r.data),

  get: (id: number) =>
    api.get<StoreRead>(`/stores/${id}`).then(r => r.data),

  create: (data: StoreCreate) =>
    api.post<StoreRead>('/stores', data).then(r => r.data),

  update: (id: number, data: StoreUpdate) =>
    api.patch<StoreRead>(`/stores/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/stores/${id}`).then(r => r.data),
}
