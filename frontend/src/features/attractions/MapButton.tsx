import type { ListMapLink } from './listMapLink'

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
      <span>{map.pinLabel(attractionId)}</span>
      Map
    </button>
  )
}
