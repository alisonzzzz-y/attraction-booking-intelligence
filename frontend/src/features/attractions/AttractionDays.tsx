import type { CSSProperties } from 'react'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { formatPlanningDate } from './bookingGuidance'
import { formatWeekday, stayDays } from './bookingTimeline'
import { visitDaysHeading } from './openingDays'

type OpeningDays = NonNullable<
  RomeBookingPriority['officialEvidence']['openingDays']
>

const DAYS_IN_A_WEEK = 7

// The days of the stay, with the closed ones greyed out.
export function AttractionDays({
  openingDays,
  stayEndDate,
  stayStartDate,
}: {
  openingDays: OpeningDays
  stayEndDate: string
  stayStartDate: string
}) {
  const days = stayDays(stayStartDate, stayEndDate)

  return (
    <section aria-labelledby="days-title" className="page-section detail-days">
      <div className="detail-days-heading">
        <h2 id="days-title">
          {visitDaysHeading(days, openingDays.closedDuringStay)}
        </h2>
        <p className="soft">{openingDays.summary}</p>
      </div>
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
