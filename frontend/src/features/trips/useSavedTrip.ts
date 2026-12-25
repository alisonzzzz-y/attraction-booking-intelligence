import { useQuery } from '@tanstack/react-query'
import { fetchTrip } from '../../shared/api/trips'

export function useSavedTrip(tripId?: string) {
  return useQuery({
    enabled: Boolean(tripId),
    queryFn: ({ signal }) => fetchTrip(tripId!, signal),
    queryKey: ['trip', tripId],
    // fetchTrip already retries temporary failures within one time budget.
    retry: false,
  })
}
