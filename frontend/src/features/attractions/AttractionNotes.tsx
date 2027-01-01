import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import {
  bookingGuidance,
  formatPlanningDate,
  needsRecheck,
  type BookingRule,
} from './bookingGuidance'
import { formatDayMonth } from './bookingTimeline'
import { ROME_MAP_REFERENCES } from './romeMapReferences'

type OfficialEvidence = RomeBookingPriority['officialEvidence']

// The reason for the booking date, beside what the official site says.
export function AttractionNotes({
  evidence,
  rule,
  stayStartDate,
}: {
  evidence?: OfficialEvidence
  rule: BookingRule
  stayStartDate: string
}) {
  const { onSale, originalTargetDate, release, targetDate, why } =
    bookingGuidance(rule, stayStartDate)
  const isWalkIn = rule.priority === 'CAN_WAIT'

  return (
    <section aria-labelledby="why-title" className="detail-why">
      <div>
        <h2 id="why-title">
          {!targetDate
            ? isWalkIn
              ? 'Why you can wait'
              : 'The booking date'
            : originalTargetDate! < targetDate
              ? 'Why now'
              : `Why ${formatDayMonth(targetDate, stayStartDate)}`}
        </h2>
        <p>{why}</p>
        {targetDate ? (
          <p>
            We count back from {formatPlanningDate(stayStartDate)}, your first
            possible day. If you visit later, move the date by the same number
            of days.
          </p>
        ) : null}
      </div>

      {evidence || onSale ? (
        <div className="detail-rule">
          {evidence ? (
            <>
              <h3>{ticketHeading(evidence.policy, rule.attractionId)}</h3>
              <p>{evidence.factualBasis}</p>
              {evidence.details?.includedItems?.length ? (
                <ul>
                  {evidence.details.includedItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : null}
          {onSale ? (
            <>
              <h3>When tickets go on sale</h3>
              <p>
                {onSale}{' '}
                {release ? (
                  <>
                    <a
                      href={release.sourceUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Official sale dates
                    </a>
                    , checked {formatPlanningDate(release.checkedOn)}.
                  </>
                ) : null}
              </p>
            </>
          ) : null}
          {evidence ? (
            <p className="detail-source">
              <a href={evidence.sourceUrl} rel="noreferrer" target="_blank">
                Official source
              </a>
              , checked {formatPlanningDate(evidence.checkedOn)}.
              {needsRecheck(evidence.checkedOn)
                ? ' That is more than 90 days ago, so confirm the rule on the official site.'
                : null}
              {isWalkIn && evidence.bookingUrl !== evidence.sourceUrl ? (
                <>
                  {' '}
                  <a
                    href={evidence.bookingUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Official tickets
                  </a>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

function ticketHeading(
  policy: OfficialEvidence['policy'],
  attractionId: string,
) {
  const placeCount = ROME_MAP_REFERENCES.filter(
    (place) => place.attractionId === attractionId,
  ).length
  if (policy === 'FREE_GENERAL_ENTRY') return 'What free entry covers'
  if (policy === 'OPTIONAL_PAID_AREA') return 'What the optional ticket covers'
  if (placeCount === 2) return 'One ticket, both places'
  if (placeCount === 3) return 'One ticket, all three places'
  return 'What the ticket covers'
}
