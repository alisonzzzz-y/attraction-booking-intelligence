import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { fetchTrip } from '../../shared/api/trips'

// Forgets a deleted trip once the page has left it. Doing it earlier would make
// the page load the deleted trip again.
export function useForgetTrip(tripId?: string) {
  const queryClient = useQueryClient()
  const [deletedTripId, setDeletedTripId] = useState<string>()

  useEffect(() => {
    if (deletedTripId && deletedTripId !== tripId) {
      queryClient.removeQueries({ queryKey: ['trip', deletedTripId] })
    }
  }, [deletedTripId, queryClient, tripId])

  return setDeletedTripId
}

export function useSavedTrip(tripId?: string) {
  return useQuery({
    enabled: Boolean(tripId),
    queryFn: ({ signal }) => fetchTrip(tripId!, signal),
    queryKey: ['trip', tripId],
    // fetchTrip already retries temporary failures within one time budget.
    retry: false,
  })
}
