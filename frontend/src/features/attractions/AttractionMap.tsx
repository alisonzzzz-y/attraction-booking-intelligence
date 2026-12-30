import { RESULTS_MAP_ID, type MapSelection } from './listMapLink'
import { RomeResultsMap, type MapPin } from './RomeResultsMap'

export function AttractionMap({
  hasBookingOrder,
  onSelect,
  pins,
  selection,
}: {
  hasBookingOrder: boolean
  onSelect: (attractionId: string) => void
  pins: MapPin[]
  selection?: MapSelection
}) {
  return (
    <section
      aria-labelledby="map-title"
      className="map-panel"
      id={RESULTS_MAP_ID}
    >
      <h2 className="visually-hidden" id="map-title">
        Where they are
      </h2>
      <RomeResultsMap onSelect={onSelect} pins={pins} selection={selection} />
      {hasBookingOrder ? (
        <p className="soft">
          Numbers follow the booking order. White pins need no booking.
        </p>
      ) : null}
    </section>
  )
}
