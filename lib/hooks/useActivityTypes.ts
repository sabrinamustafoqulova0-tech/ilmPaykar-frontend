import { useQuery } from '@tanstack/react-query'

import { activityTypesApi } from '../api/activity-types'

const STALE = 5 * 60 * 1000

export function useActivityTypes() {
  return useQuery({
    queryKey: ['activity-types'],
    queryFn: () => activityTypesApi.list(),
    staleTime: STALE,
  })
}
