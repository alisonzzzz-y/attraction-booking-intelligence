import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { formatWeekday } from '../attractions/bookingTimeline'
import { shortAttractionName } from '../attractions/romeAttractionOverviews'

const MAX_DAYS_WITH_TEXT = 7

export function OpeningDaysTable({
  days,
  priorities,
}: {
  days: string[]
  priorities: RomeBookingPriority[]
}) {
  return (
    <div
      aria-label="Opening days"
      className={`day-table${days.length > MAX_DAYS_WITH_TEXT ? ' day-table-long' : ''}`}
      role="region"
      // A long stay scrolls sideways, also with the keyboard.
      tabIndex={0}
    >
      <table>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Attraction</span>
            </th>
            {days.map((day) => (
              <th key={day} scope="col">
                {formatWeekday(day, 'short')}
                <span className="display">{Number(day.slice(8))}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {priorities.map(
            ({ attractionId, attractionName, officialEvidence }) => {
              const closed = officialEvidence.openingDays?.closedDuringStay
              return (
                <tr key={attractionId}>
                  <th scope="row">
                    {shortAttractionName(attractionId, attractionName)}
                  </th>
                  {days.map((day) => (
                    <td key={day}>
                      {!closed ? (
                        <span className="day-unknown">Not checked</span>
                      ) : closed.includes(day) ? (
                        <span className="day-closed">Closed</span>
                      ) : (
                        <span
                          aria-label="Open"
                          className="day-open"
                          role="img"
                        />
                      )}
                    </td>
                  ))}
                </tr>
              )
            },
          )}
        </tbody>
      </table>
    </div>
  )
}
