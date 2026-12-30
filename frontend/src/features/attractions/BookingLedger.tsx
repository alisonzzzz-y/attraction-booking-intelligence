import { Link } from 'react-router-dom'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { bookingGuidance } from './bookingGuidance'
import { formatDayMonth, targetReason } from './bookingTimeline'
import { detailLinkId, fromResults } from './detailLink'
import { type ListMapLink, resultRowProps } from './listMapLink'
import { MapButton } from './MapButton'
import { closedDaysCopy } from './openingDays'
import { PhotoCredit } from './PhotoCredit'
import { romeAttractionOverview } from './romeAttractionOverviews'
import { localPhotosForAttraction } from './romeLocalPhotos'
import { SaveButton } from './SaveButton'

type BookingRow = { attractionId: string; priority?: RomeBookingPriority }

// One row for each attraction that needs a booking. While the official rules
// are loading or unavailable, it lists every attraction without a date.
export function BookingLedger({
  datesAreFixed,
  isSaved,
  detailTo,
  map,
  missingDateText,
  onToggleSaved,
  rows,
  stayEndDate,
  stayStartDate,
}: {
  datesAreFixed: boolean
  isSaved: (attractionId: string) => boolean
  map: ListMapLink
  missingDateText: string
  detailTo: (attractionId: string) => string
  onToggleSaved: (attractionId: string) => void
  rows: BookingRow[]
  stayEndDate: string
  stayStartDate: string
}) {
  const guidance = rows.map(({ priority }) =>
    priority ? bookingGuidance(priority, stayStartDate) : undefined,
  )

  return (
    <ul className="ledger">
      {rows.map(({ attractionId, priority }, index) => {
        const overview = romeAttractionOverview(attractionId)
        const name = priority?.attractionName ?? overview?.name ?? attractionId
        const photo = localPhotosForAttraction(attractionId)[0]
        const targetDate = guidance[index]?.targetDate
        const reason = guidance[index]
          ? targetReason(guidance[index], stayStartDate)
          : ''
        return (
          <li
            className="ledger-row"
            key={attractionId}
            {...resultRowProps(attractionId, map)}
          >
            <div className="ledger-date">
              <p className="display">
                {!targetDate
                  ? missingDateText
                  : guidance[index]!.originalTargetDate! < targetDate
                    ? 'Book now'
                    : formatDayMonth(targetDate, stayStartDate)}
              </p>
              {reason ? <p className="soft">{reason}</p> : null}
            </div>
            <div className="ledger-text">
              <h3>{name}</h3>
              <p className="soft">
                {priority?.officialEvidence.factualBasis ?? overview?.text}{' '}
                {datesAreFixed && priority
                  ? closedDaysCopy(priority, stayStartDate, stayEndDate)
                  : null}
              </p>
              <div className="ledger-actions">
                <Link
                  aria-label={`How to book ${name}`}
                  id={detailLinkId(attractionId)}
                  state={fromResults}
                  to={detailTo(attractionId)}
                >
                  How to book
                </Link>
                <SaveButton
                  isSaved={isSaved(attractionId)}
                  name={name}
                  onToggle={() => onToggleSaved(attractionId)}
                />
                <MapButton attractionId={attractionId} map={map} name={name} />
              </div>
            </div>
            {photo ? (
              <div className="ledger-photo">
                <img alt={photo.alt} loading="lazy" src={photo.src} />
                <PhotoCredit photo={photo} />
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
