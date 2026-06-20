import api from './client'
import { RoleCreate, RoleUpdate, RoleRead, RoleListItem } from '../types/role'

export const rolesApi = {
  list: (params?: { active_only?: boolean }) =>
    api.get<RoleListItem[]>('/roles', { params }).then(r => r.data),

  get: (id: number) =>
    api.get<RoleRead>(`/roles/${id}`).then(r => r.data),

  create: (data: RoleCreate) =>
    api.post<RoleRead>('/roles', data).then(r => r.data),

  update: (id: number, data: RoleUpdate) =>
    api.patch<RoleRead>(`/roles/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/roles/${id}`).then(r => r.data),
}
