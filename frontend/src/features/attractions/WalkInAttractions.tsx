import { Link } from 'react-router-dom'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { numberWord } from './bookingTimeline'
import { detailLinkId, fromResults } from './detailLink'
import { type ListMapLink, resultRowProps } from './listMapLink'
import { MapButton } from './MapButton'
import { closedDaysCopy } from './openingDays'
import { PhotoCredit } from './PhotoCredit'
import { localPhotosForAttraction } from './romeLocalPhotos'
import { walkInCopy } from './resultPresentation'

export function WalkInAttractions({
  detailTo,
  map,
  priorities,
  stayEndDate,
  stayStartDate,
}: {
  map: ListMapLink
  detailTo: (attractionId: string) => string
  priorities: RomeBookingPriority[]
  stayEndDate: string
  stayStartDate: string
}) {
  if (priorities.length === 0) return null

  return (
    <section className="page-section walk-in" aria-labelledby="walk-in-title">
      <h2 id="walk-in-title">
        {numberWord(priorities.length)} you can walk into
      </h2>
      <p className="soft">
        No booking needed for an ordinary visit. Check the official page before
        you go.
      </p>
      <ul className="walk-in-list">
        {priorities.map((priority) => {
          const { attractionId, attractionName, officialEvidence } = priority
          const photo = localPhotosForAttraction(attractionId)[0]
          return (
            <li key={attractionId} {...resultRowProps(attractionId, map)}>
              {photo ? (
                <img alt={photo.alt} loading="lazy" src={photo.src} />
              ) : null}
              <h3>{attractionName}</h3>
              <p className="soft">
                {walkInCopy(officialEvidence.policy)}.{' '}
                {closedDaysCopy(priority, stayStartDate, stayEndDate)}
              </p>
              {photo ? <PhotoCredit photo={photo} /> : null}
              <div className="ledger-actions">
                <Link
                  aria-label={`Before you go to ${attractionName}`}
                  id={detailLinkId(attractionId)}
                  state={fromResults}
                  to={detailTo(attractionId)}
                >
                  Before you go
                </Link>
                <MapButton
                  attractionId={attractionId}
                  map={map}
                  name={attractionName}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
