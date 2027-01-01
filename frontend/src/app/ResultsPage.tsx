import { Activity, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AttractionDetailPage } from '../features/attractions/AttractionDetailPage'
import { AttractionMap } from '../features/attractions/AttractionMap'
import { romeCalendarDate } from '../features/attractions/bookingGuidance'
import { BookingLedger } from '../features/attractions/BookingLedger'
import {
  bookingSteps,
  isOfficialSaleDate,
} from '../features/attractions/bookingTimeline'
import { detailLinkId } from '../features/attractions/detailLink'
import {
  type ListMapLink,
  mapIsPartlyVisible,
  type MapSelection,
  scrollToMap,
  scrollToResult,
} from '../features/attractions/listMapLink'
import { mapPins } from '../features/attractions/mapPins'
import { planningRule } from '../features/attractions/planningRules'
import { romeAttractionOverview } from '../features/attractions/romeAttractionOverviews'
import { useRomeResults } from '../features/attractions/useRomeResults'
import { WalkInAttractions } from '../features/attractions/WalkInAttractions'
import { BookingReminders } from '../features/trips/BookingReminders'
import { ChangeDates } from '../features/trips/ChangeDates'
import { resultsPath, stayFromQuery, type Stay } from '../features/trips/stay'
import { useDocumentTitle } from '../shared/useDocumentTitle'

export function ResultsPage() {
  const { attractionId } = useParams()
  const [searchParams] = useSearchParams()
  const stay = stayFromQuery(searchParams)
  useDocumentTitle(
    romeAttractionOverview(attractionId)?.name ?? 'Rome booking plan',
  )

  return (
    <>
      {/* Every pair of dates has an address of its own. */}
      <meta name="robots" content="noindex" />
      {stay ? (
        <ResultsForStay stay={stay} />
      ) : (
        <section className="page-section text-page">
          <h1>Choose your stay first</h1>
          <p className="intro">
            We need the dates of your stay before we can show booking dates.
          </p>
          <Link className="button" to="/">
            Choose your dates
          </Link>
        </section>
      )}
    </>
  )
}

function ResultsForStay({ stay }: { stay: Stay }) {
  const { stayEndDate, stayStartDate } = stay
  const { attractionId: openAttractionId } = useParams()
  const navigate = useNavigate()
  const resultsTo = (attractionId?: string) => resultsPath(stay, attractionId)
  const {
    error,
    isPending,
    orderedAttractionIds,
    priorities,
    priorityById,
    refetch,
  } = useRomeResults(stay)
  const steps = bookingSteps(
    orderedAttractionIds.flatMap(
      (attractionId) =>
        priorityById.get(attractionId) ?? planningRule(attractionId) ?? [],
    ),
    stayStartDate,
  )
  const followsColosseumSale = steps.some((step) =>
    step.bookings.some(({ guidance }) => isOfficialSaleDate(guidance)),
  )
  const today = romeCalendarDate(new Date())

  const [mapSelection, setMapSelection] = useState<MapSelection>()
  const pins = useMemo(
    () => mapPins(orderedAttractionIds, priorityById),
    [orderedAttractionIds, priorityById],
  )
  const listMapLink: ListMapLink = {
    onSelect: (attractionId) => {
      setMapSelection({ attractionId })
      // A tap on the list must not jump up to a map that is out of view.
      if (mapIsPartlyVisible()) scrollToMap()
    },
    onShowOnMap: (attractionId) => {
      setMapSelection({ attractionId })
      scrollToMap()
    },
    pinLabel: (attractionId) =>
      pins.find((pin) => pin.attractionId === attractionId)?.label ?? '',
    selectedAttractionId: mapSelection?.attractionId,
  }

  // The list and the map stay in the page while an attraction is open, so they
  // are as the visitor left them on the way back.
  const lastOpenedId = useRef<string>(undefined)
  useEffect(() => {
    if (!openAttractionId && lastOpenedId.current) {
      document
        .getElementById(detailLinkId(lastOpenedId.current))
        ?.focus({ preventScroll: true })
    }
    lastOpenedId.current = openAttractionId
  }, [openAttractionId])

  if (openAttractionId && !orderedAttractionIds.includes(openAttractionId)) {
    return (
      <section className="page-section text-page">
        <h1>Attraction not found</h1>
        <p className="intro">
          We do not cover an attraction with this address.
        </p>
        <Link className="button" to={resultsTo()}>
          See all ten attractions
        </Link>
      </section>
    )
  }

  return (
    <>
      {openAttractionId ? (
        <AttractionDetailPage
          attractionId={openAttractionId}
          isPending={isPending}
          key={openAttractionId}
          onRetry={() => refetch()}
          priority={priorityById.get(openAttractionId)}
          resultsTo={resultsTo()}
          stayEndDate={stayEndDate}
          stayStartDate={stayStartDate}
        />
      ) : null}
      <Activity mode={openAttractionId ? 'hidden' : 'visible'}>
        <div className="results-list">
          <header className="page-section results-top">
            <h1 id="ledger-title">What each one needs</h1>
            <div className="results-actions">
              <ChangeDates
                onChange={(next) => navigate(resultsPath(next))}
                stay={stay}
                today={today}
              />
              <BookingReminders stayStartDate={stayStartDate} steps={steps} />
            </div>
            <div className="results-notices">
              {stayStartDate < today ? (
                <p className="notice">
                  <strong>The first day of this stay has passed.</strong> Change
                  the dates to get new booking dates.
                </p>
              ) : null}

              {error ? (
                <div className="notice notice-error" role="alert">
                  <strong>
                    The official details are temporarily unavailable.
                  </strong>
                  <p>{error.message}</p>
                  <p>Any dates below come from our own planning rules.</p>
                  <button
                    className="button"
                    onClick={() => refetch()}
                    type="button"
                  >
                    Try again
                  </button>
                </div>
              ) : null}
            </div>
          </header>
          <AttractionMap
            hasBookingOrder={priorities.length > 0}
            onSelect={(attractionId) => {
              setMapSelection({ attractionId })
              scrollToResult(attractionId)
            }}
            pins={pins}
            selection={mapSelection}
          />
          <div className="results-rows">
            <section
              aria-labelledby="ledger-title"
              className="page-section needs"
            >
              <BookingLedger
                detailTo={resultsTo}
                map={listMapLink}
                rows={orderedAttractionIds
                  .map((attractionId) => ({
                    attractionId,
                    priority: priorityById.get(attractionId),
                  }))
                  .filter(({ priority }) => priority?.priority !== 'CAN_WAIT')}
                stayEndDate={stayEndDate}
                stayStartDate={stayStartDate}
              />
              {steps.length > 0 ? (
                <p className="soft needs-note">
                  The dates are our planning estimates
                  {followsColosseumSale
                    ? ', except the Colosseum, which follows its official sale date'
                    : ''}
                  . We do not check ticket availability.
                </p>
              ) : null}
            </section>

            <WalkInAttractions
              detailTo={resultsTo}
              map={listMapLink}
              priorities={priorities.filter(
                ({ priority }) => priority === 'CAN_WAIT',
              )}
              stayEndDate={stayEndDate}
              stayStartDate={stayStartDate}
            />
          </div>
        </div>
      </Activity>
    </>
  )
}
