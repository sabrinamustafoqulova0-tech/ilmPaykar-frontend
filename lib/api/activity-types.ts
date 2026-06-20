import api from './client'
import { ActivityTypeRead } from '../types/course-builder'

export const activityTypesApi = {
  list: () => api.get<ActivityTypeRead[]>('/activity-types').then(r => r.data),
}
