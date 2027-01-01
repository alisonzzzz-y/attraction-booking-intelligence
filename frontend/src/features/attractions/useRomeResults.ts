import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchRomeBookingPriorities } from '../../shared/api/romeBookingPriorities'
import type { Stay } from '../trips/stay'
import { orderByBookingTarget, provisionalOrder } from './bookingGuidance'
import { romeCatalogueIds } from './romeAttractionOverviews'

export function useRomeResults({ stayEndDate, stayStartDate }: Stay) {
  // Temporary failures are retried inside the fetch function within one budget.
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['rome-booking-priorities', stayStartDate, stayEndDate],
    queryFn: ({ signal }) =>
      fetchRomeBookingPriorities(stayStartDate, stayEndDate, signal),
    retry: false,
  })

  return useMemo(() => {
    const priorities = orderByBookingTarget(data?.priorities ?? [])
    return {
      error,
      isPending,
      orderedAttractionIds: [
        ...new Set([
          ...priorities.map((priority) => priority.attractionId),
          ...provisionalOrder(romeCatalogueIds),
        ]),
      ],
      priorities,
      priorityById: new Map(
        priorities.map((priority) => [priority.attractionId, priority]),
      ),
      refetch,
    }
  }, [data, error, isPending, refetch])
}
