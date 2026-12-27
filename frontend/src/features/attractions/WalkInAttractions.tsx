import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { numberWord } from './bookingTimeline'
import { closedDaysCopy } from './openingDays'
import { PhotoCredit } from './PhotoCredit'
import { localPhotosForAttraction } from './romeLocalPhotos'
import { walkInCopy } from './resultPresentation'
import { SaveButton } from './SaveButton'

export function WalkInAttractions({
  datesAreFixed,
  isSaved,
  onOpen,
  onToggleSaved,
  priorities,
  stayEndDate,
  stayStartDate,
}: {
  datesAreFixed: boolean
  isSaved: (attractionId: string) => boolean
  onOpen: (attractionId: string) => void
  onToggleSaved: (attractionId: string) => void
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
            <li key={attractionId}>
              {photo ? (
                <img alt={photo.alt} loading="lazy" src={photo.src} />
              ) : null}
              <h3>{attractionName}</h3>
              <p className="soft">
                {walkInCopy(officialEvidence.policy)}.{' '}
                {datesAreFixed
                  ? closedDaysCopy(priority, stayStartDate, stayEndDate)
                  : null}
              </p>
              {photo ? <PhotoCredit photo={photo} /> : null}
              <div className="ledger-actions">
                <button
                  aria-label={`Before you go to ${attractionName}`}
                  className="link-button"
                  onClick={() => onOpen(attractionId)}
                  type="button"
                >
                  Before you go
                </button>
                <SaveButton
                  isSaved={isSaved(attractionId)}
                  name={attractionName}
                  onToggle={() => onToggleSaved(attractionId)}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
