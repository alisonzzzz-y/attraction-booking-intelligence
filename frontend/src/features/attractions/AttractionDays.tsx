import type { CSSProperties } from 'react'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { formatPlanningDate } from './bookingGuidance'
import { formatWeekday, stayDays } from './bookingTimeline'
import { visitDaysHeading } from './openingDays'

type OpeningDays = NonNullable<
  RomeBookingPriority['officialEvidence']['openingDays']
>

const DAYS_IN_A_WEEK = 7

// The days of the stay, with the closed ones greyed out. Flexible dates have no
// days to show yet, so only the published rule appears.
export function AttractionDays({
  datesAreFixed,
  openingDays,
  stayEndDate,
  stayStartDate,
}: {
  datesAreFixed: boolean
  openingDays: OpeningDays
  stayEndDate: string
  stayStartDate: string
}) {
  const days = datesAreFixed ? stayDays(stayStartDate, stayEndDate) : []

  return (
    <section aria-labelledby="days-title" className="page-section detail-days">
      <div className="detail-days-heading">
        <h2 id="days-title">
          {datesAreFixed
            ? visitDaysHeading(days, openingDays.closedDuringStay)
            : 'Opening days'}
        </h2>
        <p className="soft">{openingDays.summary}</p>
      </div>
      {days.length > 0 ? (
        <ol
          className={`day-numerals${days.length > DAYS_IN_A_WEEK ? ' day-numerals-long' : ''}`}
          style={{ '--days': days.length } as CSSProperties}
        >
          {days.map((day) => {
            const isClosed = openingDays.closedDuringStay.includes(day)
            return (
              <li className={isClosed ? 'day-is-closed' : undefined} key={day}>
                <span className="display">{Number(day.slice(8))}</span>
                <span>
                  {formatWeekday(
                    day,
                    days.length > DAYS_IN_A_WEEK ? 'short' : 'long',
                  )}
                </span>
                <span>{isClosed ? 'Closed' : 'Open'}</span>
              </li>
            )
          })}
        </ol>
      ) : null}
      <p className="detail-days-source soft">
        <a href={openingDays.sourceUrl} rel="noreferrer" target="_blank">
          Official opening days
        </a>
        , checked {formatPlanningDate(openingDays.checkedOn)}. Not ticket
        availability.
      </p>
    </section>
  )
}
