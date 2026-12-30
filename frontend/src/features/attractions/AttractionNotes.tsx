import type { ReactNode } from 'react'
import type { RomeAttraction } from '../../shared/api/romeAttractions'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import {
  bookingGuidance,
  formatPlanningDate,
  needsRecheck,
} from './bookingGuidance'
import { formatDayMonth } from './bookingTimeline'
import { planningRule } from './planningRules'
import type { MapPlace } from './romeMapReferences'
import {
  availabilityCopy,
  formatPrice,
  formatRetrievedAt,
  offeringTypeCopy,
} from './resultPresentation'

// The reason for the booking date, with sources and small print folded below.
export function AttractionNotes({
  attraction,
  attractionId,
  places,
  priority,
  priorityIsPending,
  stayStartDate,
}: {
  attraction?: RomeAttraction
  attractionId: string
  places: MapPlace[]
  priority?: RomeBookingPriority
  priorityIsPending: boolean
  stayStartDate: string
}) {
  const rule = priority ?? planningRule(attractionId)
  const guidance = rule ? bookingGuidance(rule, stayStartDate) : undefined
  const evidence = priority?.officialEvidence
  const isLate =
    guidance?.targetDate && guidance.originalTargetDate! < guidance.targetDate
  const placesWithAddress = places.filter((place) => place.formattedAddress)

  return (
    <section aria-labelledby="why-title" className="detail-why">
      <div>
        <h2 id="why-title">
          {!guidance
            ? 'The booking date'
            : isLate
              ? 'Why now'
              : guidance.targetDate
                ? `Why ${formatDayMonth(guidance.targetDate, stayStartDate)}`
                : priority?.priority === 'CAN_WAIT'
                  ? 'Why you can wait'
                  : 'The booking date'}
        </h2>
        <p>
          {guidance?.why ??
            (priorityIsPending
              ? 'We are still loading the official booking rule.'
              : 'The official booking rule is temporarily unavailable. We do not work out how urgent a booking is from third-party ticket data.')}
        </p>
        {evidence && needsRecheck(evidence.checkedOn) ? (
          <p role="note">
            We last checked this official rule on{' '}
            {formatPlanningDate(evidence.checkedOn)}, more than 90 days ago. It
            may have changed, so confirm it on the official site.
          </p>
        ) : null}
      </div>

      <div className="detail-notes">
        {guidance?.onSale ? (
          <Note isOpen title="When tickets go on sale">
            <p>{guidance.onSale}</p>
            {guidance.release ? (
              <p>
                <a
                  href={guidance.release.sourceUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Official sale dates
                </a>
                , checked {formatPlanningDate(guidance.release.checkedOn)}.
              </p>
            ) : null}
          </Note>
        ) : null}
        {guidance?.targetDate ? (
          <Note title="If you visit later in your stay">
            <p>
              We count back from {formatPlanningDate(stayStartDate)}, your first
              possible day. If you visit later, move the date by the same number
              of days. Dates use Rome time.
            </p>
          </Note>
        ) : null}
        <Note title="Sources and checks">
          {evidence && priority ? (
            <p>
              <a href={evidence.sourceUrl} rel="noreferrer" target="_blank">
                Official source
              </a>
              , checked {formatPlanningDate(evidence.checkedOn)}. Booking rule{' '}
              {priority.ruleVersion}.
            </p>
          ) : (
            <p>
              {priorityIsPending
                ? 'Still loading the official source.'
                : 'The official booking rule is temporarily unavailable.'}
            </p>
          )}
          <p>Map positions come from Wikidata.</p>
        </Note>
        {placesWithAddress.length > 0 ? (
          <Note title={placesWithAddress.length > 1 ? 'Addresses' : 'Address'}>
            {placesWithAddress.map((place) => (
              <p key={place.componentId}>
                {places.length > 1 ? <strong>{place.name}: </strong> : null}
                {place.formattedAddress}
              </p>
            ))}
            <p>
              <span className="google-maps-attribution" translate="no">
                Google Maps
              </span>
              , retrieved {formatRetrievedAt(placesWithAddress[0].retrievedAt!)}{' '}
              UTC.
            </p>
          </Note>
        ) : null}
        <Note title="Third-party tickets">
          {attraction ? (
            <ThirdPartyTicket attraction={attraction} />
          ) : (
            <p>
              We do not show a verified third-party option for this attraction.
              Please use the official website.
            </p>
          )}
        </Note>
      </div>
    </section>
  )
}

function Note({
  children,
  isOpen = false,
  title,
}: {
  children: ReactNode
  isOpen?: boolean
  title: string
}) {
  return (
    <details open={isOpen}>
      <summary>
        {title}
        <svg aria-hidden="true" viewBox="0 0 20 20">
          <path d="M3 10h14" />
          <path className="note-plus" d="M10 3v14" />
        </svg>
      </summary>
      {children}
    </details>
  )
}

function ThirdPartyTicket({ attraction }: { attraction: RomeAttraction }) {
  const offering = offeringTypeCopy(attraction.offeringType)
  const availability = availabilityCopy(attraction.availabilityStatus)
  const { environment, provider, referenceUrl, retrievedAt } = attraction.source

  return (
    <>
      <p>
        <strong>
          {offering.label}, {formatPrice(attraction) ?? 'price not provided'}
        </strong>
      </p>
      <p>{offering.detail}</p>
      <p>
        {availability.title}. {availability.detail}
      </p>
      <p>
        {environment === 'SANDBOX' ? 'Sandbox test data' : 'Data'} from{' '}
        {provider}, not live availability. Retrieved{' '}
        {formatRetrievedAt(retrievedAt)} UTC.
      </p>
      {referenceUrl ? (
        <p>
          <a href={referenceUrl} rel="noreferrer" target="_blank">
            Open third-party option
          </a>
        </p>
      ) : null}
    </>
  )
}
