import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { AttractionDays } from './AttractionDays'
import { AttractionNotes } from './AttractionNotes'
import { bookingGuidance, type BookingRule } from './bookingGuidance'
import {
  formatDayMonth,
  isOfficialSaleDate,
  targetReason,
} from './bookingTimeline'
import { cameFromResults } from './detailLink'
import { PhotoCredit } from './PhotoCredit'
import { planningRule } from './planningRules'
import { walkInCopy } from './resultPresentation'
import { romeAttractionOverview } from './romeAttractionOverviews'
import { localPhotosForAttraction } from './romeLocalPhotos'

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
  attractionId,
  isPending,
  onRetry,
  priority,
  resultsTo,
  stayEndDate,
  stayStartDate,
}: {
  attractionId: string
  isPending: boolean
  onRetry: () => void
  priority?: RomeBookingPriority
  // The results list for the same stay.
  resultsTo: string
  stayEndDate: string
  stayStartDate: string
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const titleRef = useRef<HTMLHeadingElement>(null)

  const overview = romeAttractionOverview(attractionId)
  const evidence = priority?.officialEvidence
  const rule = priority ?? planningRule(attractionId)
  const isWalkIn = rule?.priority === 'CAN_WAIT'
  const { index = 0, position } = openingPhotos[attractionId] ?? {
    position: '50% 50%',
  }
  const photo = localPhotosForAttraction(attractionId)[index]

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
            to={resultsTo}
          >
            Back to all ten
          </Link>
          <h1 ref={titleRef} tabIndex={-1}>
            {priority?.attractionName ?? overview?.name}
          </h1>
          <p className="soft">
            {evidence?.details?.overview ?? overview?.text}
          </p>

          <div className="detail-date">
            <div>
              {rule ? (
                <DateOfRule rule={rule} stayStartDate={stayStartDate} />
              ) : null}
              {priority || isPending ? null : (
                <p className="soft" role="alert">
                  The official details are temporarily unavailable.{' '}
                  <button
                    className="link-button"
                    onClick={onRetry}
                    type="button"
                  >
                    Try again
                  </button>
                </p>
              )}
            </div>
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
          </div>
        </div>
        {photo ? (
          <figure>
            <img
              alt={photo.alt}
              src={photo.src}
              style={{ objectPosition: position }}
            />
            <figcaption>
              <PhotoCredit photo={photo} />
            </figcaption>
          </figure>
        ) : null}
      </header>

      {evidence?.openingDays ? (
        <AttractionDays
          openingDays={evidence.openingDays}
          stayEndDate={stayEndDate}
          stayStartDate={stayStartDate}
        />
      ) : null}

      {rule ? (
        <AttractionNotes
          evidence={evidence}
          rule={rule}
          stayStartDate={stayStartDate}
        />
      ) : null}
    </article>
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
      return (
        <>
          <p className="display">Walk in</p>
          <p className="soft">{walkInCopy(policy)}</p>
        </>
      )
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
