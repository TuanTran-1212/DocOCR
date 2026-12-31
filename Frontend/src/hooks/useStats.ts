import { useQuery } from '@tanstack/react-query'
import { getStats } from '@/services/statsService'
import type { StatsFilters } from '@/types'
import { queryKeys } from './queryKeys'

export function useStats(filters: StatsFilters) {
  return useQuery({
    queryKey: queryKeys.stats(filters),
    queryFn: () => getStats(filters),
  })
}
