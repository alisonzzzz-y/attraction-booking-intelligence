import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchRomeAttractions } from '../../shared/api/romeAttractions'
import { fetchRomeBookingPriorities } from '../../shared/api/romeBookingPriorities'
import { fetchRomePlaces } from '../../shared/api/romePlaces'
import { orderByBookingTarget, provisionalOrder } from './bookingGuidance'
import { romeCatalogueIds } from './romeAttractionOverviews'
import { mergeRomeMapPlaces, ROME_MAP_REFERENCES } from './romeMapReferences'

export function useRomeResults({
  enabled,
  stayEndDate,
  stayStartDate,
}: {
  enabled: boolean
  stayEndDate: string
  stayStartDate: string
}) {
  // Temporary failures are retried inside each fetch function within one budget.
  const priorityQuery = useQuery({
    queryKey: ['rome-booking-priorities', stayStartDate, stayEndDate],
    queryFn: ({ signal }) =>
      fetchRomeBookingPriorities(stayStartDate, stayEndDate, signal),
    enabled,
    retry: false,
  })
  const ticketQuery = useQuery({
    queryKey: ['rome-attractions', stayStartDate, stayEndDate],
    queryFn: ({ signal }) =>
      fetchRomeAttractions(stayStartDate, stayEndDate, signal),
    enabled,
    retry: false,
  })
  const placeQuery = useQuery({
    queryKey: ['rome-places'],
    queryFn: ({ signal }) => fetchRomePlaces(signal),
    enabled,
    retry: false,
  })

  return useMemo(() => {
    const priorities = orderByBookingTarget(
      priorityQuery.data?.priorities ?? [],
    )
    const attractions = ticketQuery.data?.attractions ?? []
    const places = placeQuery.data?.attractions ?? []
    const orderedAttractionIds = [
      ...new Set([
        ...priorities.map((priority) => priority.attractionId),
        ...provisionalOrder(romeCatalogueIds),
        ...attractions.map((attraction) => attraction.id),
      ]),
    ]
    const attractionById = new Map(
      attractions.map((attraction) => [attraction.id, attraction]),
    )
    const priorityById = new Map(
      priorities.map((priority) => [priority.attractionId, priority]),
    )
    const placesByAttractionId = new Map<
      string,
      ReturnType<typeof mergeRomeMapPlaces>
    >()
    for (const place of mergeRomeMapPlaces(places)) {
      const current = placesByAttractionId.get(place.attractionId) ?? []
      placesByAttractionId.set(place.attractionId, [...current, place])
    }

    return {
      attractionById,
      mapPlaces: ROME_MAP_REFERENCES,
      orderedAttractionIds,
      placesByAttractionId,
      priorities,
      priorityById,
      priorityError: priorityQuery.error,
      priorityIsError: priorityQuery.isError,
      refetchPriority: priorityQuery.refetch,
      priorityIsPending: priorityQuery.isPending,
    }
  }, [
    placeQuery.data?.attractions,
    priorityQuery.data?.priorities,
    priorityQuery.error,
    priorityQuery.isError,
    priorityQuery.isPending,
    priorityQuery.refetch,
    ticketQuery.data?.attractions,
  ])
}
