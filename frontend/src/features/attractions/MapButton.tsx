import type { ListMapLink } from './listMapLink'
import { PinShape } from './PinShape'

export function MapButton({
  attractionId,
  map,
  name,
}: {
  attractionId: string
  map: ListMapLink
  name: string
}) {
  return (
    <button
      aria-label={`Show ${name} on the map`}
      aria-pressed={map.selectedAttractionId === attractionId}
      className="map-button"
      onClick={() => map.onShowOnMap(attractionId)}
      type="button"
    >
      <PinShape label={map.pinLabel(attractionId)} />
      Map
    </button>
  )
}
