import { Link } from 'react-router-dom'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { bookingGuidance } from './bookingGuidance'
import { planningRule } from './planningRules'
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
// are loading or unavailable, it lists every attraction with our own dates.
export function BookingLedger({
  datesAreFixed,
  isSaved,
  detailTo,
  map,
  onToggleSaved,
  rows,
  stayEndDate,
  stayStartDate,
}: {
  datesAreFixed: boolean
  isSaved: (attractionId: string) => boolean
  map: ListMapLink
  detailTo: (attractionId: string) => string
  onToggleSaved: (attractionId: string) => void
  rows: BookingRow[]
  stayEndDate: string
  stayStartDate: string
}) {
  const guidance = rows.map(({ attractionId, priority }) => {
    const rule = priority ?? planningRule(attractionId)
    return rule ? bookingGuidance(rule, stayStartDate) : undefined
  })
  // A stay that has started has no booking dates, so no column for them.
  const hasDates = guidance.some((item) => item?.targetDate)

  return (
    <ul className={`ledger${hasDates ? '' : ' ledger-undated'}`}>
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
            {hasDates ? (
              <div className="ledger-date">
                {targetDate ? (
                  <p className="display">
                    {guidance[index]!.originalTargetDate! < targetDate
                      ? 'Book now'
                      : formatDayMonth(targetDate, stayStartDate)}
                  </p>
                ) : null}
                {reason ? <p className="soft">{reason}</p> : null}
              </div>
            ) : null}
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
