import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import {
  romeAttractionOverview,
  shortAttractionName,
} from './romeAttractionOverviews'
import { ROME_MAP_REFERENCES } from './romeMapReferences'
import type { MapPin } from './RomeResultsMap'

// One pin for each attraction. The first location stands for a group such as
// the Colosseum, Roman Forum and Palatine Hill.
export function mapPins(
  attractionIds: string[],
  priorityById: Map<string, RomeBookingPriority>,
): MapPin[] {
  return attractionIds.flatMap((attractionId, index) => {
    const place = ROME_MAP_REFERENCES.find(
      (reference) => reference.attractionId === attractionId,
    )
    if (!place) return []
    const priority = priorityById.get(attractionId)
    return {
      attractionId,
      label: priority ? String(index + 1) : '',
      latitude: place.location.latitude,
      longitude: place.location.longitude,
      name: shortAttractionName(
        attractionId,
        romeAttractionOverview(attractionId)?.name ?? place.name,
      ),
      needsBooking: priority?.priority !== 'CAN_WAIT',
    }
  })
}
