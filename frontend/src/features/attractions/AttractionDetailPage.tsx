import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { RomeAttraction } from '../../shared/api/romeAttractions'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { AttractionDays } from './AttractionDays'
import { AttractionNotes } from './AttractionNotes'
import { bookingGuidance, type BookingRule } from './bookingGuidance'
import { BookingStrip } from './BookingStrip'
import {
  formatDayMonth,
  isOfficialSaleDate,
  targetReason,
  type BookingStep,
} from './bookingTimeline'
import { cameFromResults } from './detailLink'
import { mapPins } from './mapPins'
import { nearestPins } from './nearbyAttractions'
import { PhotoCredit } from './PhotoCredit'
import { planningRule, walkInPolicy } from './planningRules'
import { walkInCopy } from './resultPresentation'
import {
  nameInSentence,
  romeAttractionOverview,
} from './romeAttractionOverviews'
import { localPhotosForAttraction } from './romeLocalPhotos'
import type { MapPlace } from './romeMapReferences'
import { RomeResultsMap } from './RomeResultsMap'
import { SaveButton } from './SaveButton'

// The tall opening photo needs its subject in view. The Borghese Gallery opens
// with its facade, because its first photo is a ceiling.
const openingPhotos: Record<string, { index?: number; position: string }> = {
  'baths-of-caracalla': { position: '82% 50%' },
  'borghese-gallery': { index: 1, position: '50% 50%' },
  'capitoline-museums': { index: 1, position: '52% 50%' },
  'castel-sant-angelo': { position: '12% 50%' },
  'colosseum-archaeological-park': { position: '96% 50%' },
  'domus-aurea': { position: '74% 50%' },
  pantheon: { position: '90% 50%' },
  'vatican-museums-sistine-chapel': { position: '64% 50%' },
}

export function AttractionDetailPage({
  attraction,
  attractionId,
  datesAreFixed,
  isSaved,
  onRetry,
  onToggleSaved,
  orderedAttractionIds,
  places,
  priorityById,
  priorityIsPending,
  resultsTo,
  stayEndDate,
  stayStartDate,
  steps,
}: {
  attraction?: RomeAttraction
  attractionId: string
  datesAreFixed: boolean
  isSaved: boolean
  onRetry: () => void
  onToggleSaved: () => void
  orderedAttractionIds: string[]
  places: MapPlace[]
  priorityById: Map<string, RomeBookingPriority>
  priorityIsPending: boolean
  // Link to the results list, or to one attraction, for the same trip.
  resultsTo: (attractionId?: string) => string
  stayEndDate: string
  stayStartDate: string
  steps: BookingStep[]
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [saveWasPressed, setSaveWasPressed] = useState(false)

  const priority = priorityById.get(attractionId)
  const overview = romeAttractionOverview(attractionId)
  const name = priority?.attractionName ?? overview?.name ?? attractionId
  const evidence = priority?.officialEvidence
  const items = evidence?.details?.includedItems ?? []
  const isWalkIn = priority?.priority === 'CAN_WAIT'

  const photos = localPhotosForAttraction(attractionId)
  const { index: openingIndex = 0, position } = openingPhotos[attractionId] ?? {
    position: '50% 50%',
  }
  const openingPhoto = photos[openingIndex]
  const secondPhoto = photos[openingIndex === 0 ? 1 : 0]

  // Opening an attraction replaces the whole page, so start reading at the top.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <article className="detail">
      <header className="detail-hero">
        <div className="detail-intro">
          <Link
            onClick={(event) => {
              // Going back keeps the reader's place in the list.
              if (
                !cameFromResults(location.state) ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey
              ) {
                return
              }
              event.preventDefault()
              navigate(-1)
            }}
            to={resultsTo()}
          >
            Back to all ten
          </Link>
          <h1 ref={titleRef} tabIndex={-1}>
            {name}
          </h1>
          <p className="soft">
            {evidence?.details?.overview ?? overview?.text}
          </p>

          <div className="detail-date">
            <BookingDate
              attractionId={attractionId}
              onRetry={onRetry}
              priority={priority}
              priorityIsPending={priorityIsPending}
              stayStartDate={stayStartDate}
            />
            <div className="detail-actions">
              <a
                className="button"
                href={
                  (isWalkIn ? evidence?.sourceUrl : evidence?.bookingUrl) ??
                  overview?.sourceUrl
                }
                rel="noreferrer"
                target="_blank"
              >
                {priority && !isWalkIn
                  ? 'Open official booking'
                  : 'Open official site'}
              </a>
              <SaveButton
                isSaved={isSaved}
                name={name}
                onToggle={() => {
                  setSaveWasPressed(true)
                  onToggleSaved()
                }}
              />
            </div>
            <p aria-live="polite" className="soft detail-save-note">
              {saveWasPressed
                ? `${isSaved ? 'Added to' : 'Removed from'} your list. Save the trip on the results page to keep it.`
                : null}
            </p>
          </div>
        </div>
        {openingPhoto ? (
          <figure>
            <img
              alt={openingPhoto.alt}
              src={openingPhoto.src}
              style={{ objectPosition: position }}
            />
            <figcaption>
              <PhotoCredit photo={openingPhoto} />
            </figcaption>
          </figure>
        ) : null}
      </header>

      {evidence?.openingDays ? (
        <AttractionDays
          datesAreFixed={datesAreFixed}
          openingDays={evidence.openingDays}
          stayEndDate={stayEndDate}
          stayStartDate={stayStartDate}
        />
      ) : null}

      <AttractionNotes
        attraction={attraction}
        attractionId={attractionId}
        places={places}
        priority={priority}
        priorityIsPending={priorityIsPending}
        stayStartDate={stayStartDate}
      />

      {secondPhoto ? (
        <section
          aria-labelledby={evidence ? 'ticket-title' : undefined}
          className={`detail-ticket${evidence ? '' : ' detail-ticket-photo-only'}`}
        >
          <figure>
            <img alt={secondPhoto.alt} loading="lazy" src={secondPhoto.src} />
            <figcaption>
              <PhotoCredit photo={secondPhoto} />
            </figcaption>
          </figure>
          {evidence ? (
            <div>
              <h2 id="ticket-title">
                {ticketHeading(evidence.policy, places.length)}
              </h2>
              <p className="soft">{evidence.factualBasis}</p>
              {items.length > 0 ? (
                <ul>
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
              <a
                href={isWalkIn ? evidence.bookingUrl : evidence.sourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                {isWalkIn ? 'Official tickets' : 'Official ticket page'}
              </a>
            </div>
          ) : null}
        </section>
      ) : null}

      <Nearby
        attractionId={attractionId}
        name={name}
        orderedAttractionIds={orderedAttractionIds}
        places={places}
        priorityById={priorityById}
        resultsTo={resultsTo}
        stayStartDate={stayStartDate}
      />

      {steps.length > 0 ? (
        <NextBooking
          attractionId={attractionId}
          resultsTo={resultsTo}
          stayStartDate={stayStartDate}
          steps={steps}
        />
      ) : null}
    </article>
  )
}

function BookingDate({
  attractionId,
  onRetry,
  priority,
  priorityIsPending,
  stayStartDate,
}: {
  attractionId: string
  onRetry: () => void
  priority?: RomeBookingPriority
  priorityIsPending: boolean
  stayStartDate: string
}) {
  const rule = priority ?? planningRule(attractionId)
  const policy = walkInPolicy(attractionId)
  return (
    <div>
      {rule ? (
        <DateOfRule rule={rule} stayStartDate={stayStartDate} />
      ) : policy ? (
        <WalkIn policy={policy} />
      ) : null}
      {priority || priorityIsPending ? null : (
        <p className="soft" role="alert">
          The official details are temporarily unavailable.{' '}
          <button className="link-button" onClick={onRetry} type="button">
            Try again
          </button>
        </p>
      )}
    </div>
  )
}

function WalkIn({ policy }: { policy: Parameters<typeof walkInCopy>[0] }) {
  return (
    <>
      <p className="display">Walk in</p>
      <p className="soft">{walkInCopy(policy)}</p>
    </>
  )
}

function DateOfRule({
  rule,
  stayStartDate,
}: {
  rule: BookingRule
  stayStartDate: string
}) {
  const guidance = bookingGuidance(rule, stayStartDate)
  const { originalTargetDate, targetDate } = guidance
  if (!targetDate) {
    const policy = rule.officialEvidence?.policy
    if (rule.priority === 'CAN_WAIT' && policy) {
      return <WalkIn policy={policy} />
    }
    return (
      <>
        <p className="display">No date yet</p>
        <p className="soft">{guidance.why}</p>
      </>
    )
  }
  return (
    <>
      <p className="display">
        {originalTargetDate! < targetDate
          ? 'Book now'
          : `${isOfficialSaleDate(guidance) ? 'On sale' : 'Book by'} ${formatDayMonth(targetDate, '').replace(' ', '\u00a0')}`}
      </p>
      <p className="soft">{targetReason(guidance, stayStartDate)}</p>
    </>
  )
}

function ticketHeading(
  policy: RomeBookingPriority['officialEvidence']['policy'],
  placeCount: number,
) {
  if (policy === 'FREE_GENERAL_ENTRY') return 'What free entry covers'
  if (policy === 'OPTIONAL_PAID_AREA') return 'What the optional ticket covers'
  if (placeCount === 2) return 'One ticket, both places'
  if (placeCount === 3) return 'One ticket, all three places'
  return 'What the ticket covers'
}

// "Book by 21 May.", after the distance to a nearby attraction.
function shortBookingCopy(
  priority: RomeBookingPriority | undefined,
  stayStartDate: string,
) {
  if (!priority) return ''
  if (priority.priority === 'CAN_WAIT') {
    return `${walkInCopy(priority.officialEvidence.policy)}.`
  }
  const guidance = bookingGuidance(priority, stayStartDate)
  const { originalTargetDate, targetDate } = guidance
  if (!targetDate) return ''
  if (originalTargetDate! < targetDate) return 'Book now.'
  return `${isOfficialSaleDate(guidance) ? 'On sale' : 'Book by'} ${formatDayMonth(targetDate, stayStartDate)}.`
}

function Nearby({
  attractionId,
  name,
  orderedAttractionIds,
  places,
  priorityById,
  resultsTo,
  stayStartDate,
}: {
  attractionId: string
  name: string
  orderedAttractionIds: string[]
  places: MapPlace[]
  priorityById: Map<string, RomeBookingPriority>
  resultsTo: (attractionId?: string) => string
  stayStartDate: string
}) {
  const { nearest, pins } = useMemo(() => {
    const allPins = mapPins(orderedAttractionIds, priorityById)
    const nearest = nearestPins(allPins, attractionId)
    return {
      nearest,
      pins: allPins.filter(
        (pin) =>
          pin.attractionId === attractionId ||
          nearest.some((near) => near.pin === pin),
      ),
    }
  }, [attractionId, orderedAttractionIds, priorityById])

  return (
    <section aria-labelledby="near-title" className="detail-near">
      <div>
        <h2 id="near-title">Near {nameInSentence(attractionId, name)}</h2>
        <ul>
          {nearest.map(({ distance, pin }) => (
            <li key={pin.attractionId}>
              <h3>
                <Link to={resultsTo(pin.attractionId)}>{pin.name}</Link>
              </h3>
              <p className="soft">
                About {distance.toFixed(1)} km in a straight line.{' '}
                {shortBookingCopy(
                  priorityById.get(pin.attractionId),
                  stayStartDate,
                )}
              </p>
            </li>
          ))}
        </ul>
        {places.map((place) =>
          place.googleMapsUri ? (
            <p key={place.componentId}>
              <a href={place.googleMapsUri} rel="noreferrer" target="_blank">
                {place.name} in Google Maps
              </a>
            </p>
          ) : null,
        )}
      </div>
      <RomeResultsMap pins={pins} selection={{ attractionId }} />
    </section>
  )
}

// What to book after this one. A walk-in attraction points to the first booking.
function NextBooking({
  attractionId,
  resultsTo,
  stayStartDate,
  steps,
}: {
  attractionId: string
  resultsTo: (attractionId?: string) => string
  stayStartDate: string
  steps: BookingStep[]
}) {
  const bookings = steps.flatMap((step) =>
    step.bookings.map((booking) => ({ ...booking, step })),
  )
  const current = bookings.findIndex(
    ({ priority }) => priority.attractionId === attractionId,
  )
  const next = bookings[current + 1]

  if (!next) {
    return (
      <section className="page-section detail-next">
        <div className="section-heading">
          <h2>Then you arrive on {formatDayMonth(stayStartDate)}</h2>
          <Link className="button" to={resultsTo()}>
            See all ten
          </Link>
        </div>
      </section>
    )
  }

  const { guidance, priority, step } = next
  const name = nameInSentence(priority.attractionId, priority.attractionName)
  const date = step.isNow
    ? 'now'
    : `${isOfficialSaleDate(guidance) ? 'on sale' : 'by'} ${formatDayMonth(step.date, stayStartDate)}`

  return (
    <section className="detail-next">
      <div className="page-section section-heading">
        <h2>
          {current < 0
            ? `Book ${name} first, ${date}`
            : `Then ${name}, ${date}`}
        </h2>
        <Link className="button" to={resultsTo(priority.attractionId)}>
          See {name}
        </Link>
      </div>
      <BookingStrip
        highlightedAttractionId={priority.attractionId}
        stayStartDate={stayStartDate}
        steps={steps}
      />
    </section>
  )
}
