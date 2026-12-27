import { useMemo, useState } from 'react'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { mapPins } from './mapPins'
import { RomeResultsMap } from './RomeResultsMap'

export function AttractionMap({
  attractionIds,
  priorityById,
}: {
  attractionIds: string[]
  priorityById: Map<string, RomeBookingPriority>
}) {
  const [selectedAttractionId, setSelectedAttractionId] = useState<string>()
  const pins = useMemo(
    () => mapPins(attractionIds, priorityById),
    [attractionIds, priorityById],
  )

  return (
    <section aria-labelledby="map-title" className="map-section">
      <div className="page-section section-heading">
        <h2 id="map-title">Where they are</h2>
        {priorityById.size > 0 ? (
          <p className="soft">
            Numbers follow the booking order. White pins need no booking.
          </p>
        ) : null}
      </div>
      <RomeResultsMap
        onSelect={setSelectedAttractionId}
        pins={pins}
        selectedAttractionId={selectedAttractionId}
      />
      <ul aria-label="Places on the map" className="page-section map-legend">
        {pins.map((pin) => (
          <li key={pin.attractionId}>
            <button
              aria-pressed={pin.attractionId === selectedAttractionId}
              onClick={() => setSelectedAttractionId(pin.attractionId)}
              type="button"
            >
              <span>{pin.label}</span> {pin.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
