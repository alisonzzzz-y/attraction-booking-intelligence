import { Activity, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { AttractionDetailPage } from '../features/attractions/AttractionDetailPage'
import { AttractionMap } from '../features/attractions/AttractionMap'
import { BookingExplanation } from '../features/attractions/BookingExplanation'
import { BookingLedger } from '../features/attractions/BookingLedger'
import { BookingStrip } from '../features/attractions/BookingStrip'
import {
  bookingSteps,
  formatStay,
  isOfficialSaleDate,
  numberWord,
} from '../features/attractions/bookingTimeline'
import { detailLinkId } from '../features/attractions/detailLink'
import { WalkInAttractions } from '../features/attractions/WalkInAttractions'
import {
  attractionName,
  flexibleDateCopy,
} from '../features/attractions/resultPresentation'
import { romeAttractionOverview } from '../features/attractions/romeAttractionOverviews'
import { useRomeResults } from '../features/attractions/useRomeResults'
import { romeCalendarDate } from '../features/attractions/bookingGuidance'
import { BookingReminders } from '../features/trips/BookingReminders'
import { DeleteTrip } from '../features/trips/DeleteTrip'
import {
  type ListMapLink,
  mapIsPartlyVisible,
  type MapSelection,
  scrollToMap,
  scrollToResult,
} from '../features/attractions/listMapLink'
import { mapPins } from '../features/attractions/mapPins'
import { DayPlanner } from '../features/itinerary/DayPlanner'
import { useTripSelection } from '../features/trips/useTripSelection'
import { useForgetTrip, useSavedTrip } from '../features/trips/useSavedTrip'
import {
  hasUnsavedDates,
  parseTripQuery,
  selectedAttractionIds,
  type TripPlan,
} from '../features/trips/tripDates'
import { TripApiError, type SavedTrip } from '../shared/api/trips'
import { SlowServerNotice } from '../shared/SlowServerNotice'
import { useDocumentTitle } from '../shared/useDocumentTitle'

export function ResultsPage() {
  const { attractionId } = useParams()
  useDocumentTitle(
    romeAttractionOverview(attractionId)?.name ?? 'Rome booking plan',
  )

  return (
    <>
      {/* A trip link lets anyone change the trip, so keep it out of search. */}
      <meta name="robots" content="noindex" />
      <ResultsPageForQuery />
    </>
  )
}

function ResultsPageForQuery() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const tripId = searchParams.get('tripId') ?? undefined
  const savedTrip = useSavedTrip(tripId)
  const forgetTrip = useForgetTrip(tripId)
  const parsedTrip = parseTripQuery(searchParams)

  if (tripId && savedTrip.isPending) {
    return <SavedTripLoading />
  }

  if (tripId && savedTrip.isError) {
    const notFound =
      savedTrip.error instanceof TripApiError &&
      savedTrip.error.failure === 'not-found'

    return (
      <section className="page-section text-page">
        <h1>
          {notFound
            ? 'Saved trip not found'
            : 'We could not load your trip yet'}
        </h1>
        <p className="intro">
          {notFound
            ? 'No trip matches this link. Check that the whole link was copied.'
            : 'This looks like a connection or server problem. It does not mean your trip was deleted.'}
        </p>
        <div className="button-row">
          {notFound ? null : (
            <button
              className="button"
              onClick={() => savedTrip.refetch()}
              type="button"
            >
              Try again
            </button>
          )}
          <Link className="button button-secondary" to="/plan">
            Plan a Rome stay
          </Link>
        </div>
      </section>
    )
  }

  const datesChanged =
    Boolean(savedTrip.data) &&
    parsedTrip.success &&
    hasUnsavedDates(searchParams)
  const tripPlan =
    savedTrip.data && !datesChanged
      ? tripPlanFromSavedTrip(savedTrip.data)
      : parsedTrip.success
        ? parsedTrip.data
        : undefined

  if (!tripPlan) {
    return (
      <section className="page-section text-page">
        <h1>Choose your stay first</h1>
        <p className="intro">
          We need the dates of your stay before we can show booking dates.
        </p>
        <Link className="button" to="/plan">
          Plan a Rome stay
        </Link>
      </section>
    )
  }

  return (
    <ResultsPageContent
      datesChanged={datesChanged}
      initialAttractionIds={
        selectedAttractionIds(location.state) ??
        savedTrip.data?.attractionIds ??
        []
      }
      onTripDeleted={() => {
        forgetTrip(tripId)
        setSearchParams(tripParams(tripPlan), { preventScrollReset: true })
      }}
      onTripSaved={(trip) => {
        setSearchParams(tripParams(tripPlanFromSavedTrip(trip), trip.id), {
          preventScrollReset: true,
        })
      }}
      tripId={tripId}
      tripPlan={tripPlan}
    />
  )
}

function SavedTripLoading() {
  return (
    <section className="page-section text-page">
      <div className="notice" role="status">
        <strong>Loading saved trip...</strong>
        <SlowServerNotice />
      </div>
    </section>
  )
}

function tripPlanFromSavedTrip(trip: SavedTrip): TripPlan {
  return {
    city: trip.city,
    dateMode: trip.dateMode,
    lengthFlexDays: trip.lengthFlexDays ?? undefined,
    stayEndDate: trip.stayEndDate,
    stayStartDate: trip.stayStartDate,
    travelMonth: trip.travelMonth ?? undefined,
    tripLengthDays: trip.tripLengthDays ?? undefined,
  }
}

function tripParams(plan: TripPlan, tripId?: string) {
  const params = new URLSearchParams({
    city: plan.city,
    dateMode: plan.dateMode,
    stayEndDate: plan.stayEndDate,
    stayStartDate: plan.stayStartDate,
  })

  if (tripId) {
    params.set('tripId', tripId)
  }

  if (plan.dateMode === 'flexible') {
    params.set('travelMonth', plan.travelMonth!)
    params.set('tripLengthDays', String(plan.tripLengthDays))
    params.set('lengthFlexDays', String(plan.lengthFlexDays))
  }

  return params
}

function ResultsPageContent({
  datesChanged,
  initialAttractionIds,
  onTripDeleted,
  onTripSaved,
  tripId,
  tripPlan,
}: {
  datesChanged: boolean
  initialAttractionIds: string[]
  onTripDeleted: () => void
  onTripSaved: (trip: SavedTrip) => void
  tripId?: string
  tripPlan: TripPlan
}) {
  const { attractionId: openAttractionId } = useParams()
  const [searchParams] = useSearchParams()
  const resultsTo = (attractionId?: string) =>
    `/results${attractionId ? `/${attractionId}` : ''}?${searchParams}`
  const {
    announce,
    favouriteAttractionIds,
    replaceSelection,
    saveCurrentTrip,
    saveFeedback,
    saveError,
    isSaving,
    toggleFavourite,
  } = useTripSelection(tripPlan, tripId, initialAttractionIds, onTripSaved)
  const {
    attractionById,
    orderedAttractionIds,
    placesByAttractionId,
    priorities,
    priorityById,
    priorityError,
    priorityIsError,
    priorityIsPending,
    refetchPriority,
  } = useRomeResults({
    enabled: true,
    stayEndDate: tripPlan.stayEndDate,
    stayStartDate: tripPlan.stayStartDate,
  })
  const flexibleDates = flexibleDateCopy(
    tripPlan.travelMonth,
    tripPlan.tripLengthDays,
    tripPlan.lengthFlexDays,
  )
  const steps = bookingSteps(priorities, tripPlan.stayStartDate)
  const bookingCount = steps.reduce(
    (count, step) => count + step.bookings.length,
    0,
  )
  const followsColosseumSale = steps.some((step) =>
    step.bookings.some(({ guidance }) => isOfficialSaleDate(guidance)),
  )
  const walkIns = priorities.filter(({ priority }) => priority === 'CAN_WAIT')
  const datesAreFixed = tripPlan.dateMode === 'exact'
  const stayHasStarted = tripPlan.stayStartDate < romeCalendarDate(new Date())
  const isSaved = (attractionId: string) =>
    favouriteAttractionIds.includes(attractionId)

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

  // The list stays in the page while an attraction is open, so a day plan
  // draft is still there on the way back.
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
          attraction={attractionById.get(openAttractionId)}
          attractionId={openAttractionId}
          datesAreFixed={datesAreFixed}
          isSaved={isSaved(openAttractionId)}
          key={openAttractionId}
          onRetry={() => refetchPriority()}
          onToggleSaved={() => toggleFavourite(openAttractionId)}
          orderedAttractionIds={orderedAttractionIds}
          places={placesByAttractionId.get(openAttractionId) ?? []}
          priorityById={priorityById}
          priorityIsPending={priorityIsPending}
          resultsTo={resultsTo}
          stayEndDate={tripPlan.stayEndDate}
          stayStartDate={tripPlan.stayStartDate}
          steps={steps}
        />
      ) : null}
      <Activity mode={openAttractionId ? 'hidden' : 'visible'}>
        <div className="results-page">
          <header className="page-section results-header">
            <h1>
              {bookingCount > 0
                ? `${numberWord(bookingCount)} ${bookingCount === 1 ? 'booking' : 'bookings'} before Rome`
                : 'Your bookings before Rome'}
            </h1>
            <div>
              <p>
                {flexibleDates ??
                  formatStay(tripPlan.stayStartDate, tripPlan.stayEndDate)}
              </p>
              <Link
                state={{ attractionIds: favouriteAttractionIds }}
                to={`/plan?${tripParams(tripPlan, tripId)}`}
              >
                Change dates
              </Link>
            </div>
          </header>

          <div className="page-section results-notices">
            {datesChanged ? (
              <p className="notice" role="status">
                <strong>These new dates are not saved yet.</strong> Select
                &quot;Save changes&quot; to update your trip.
              </p>
            ) : null}

            {stayHasStarted ? (
              <p className="notice">
                <strong>The first day of this stay has passed.</strong> Change
                the dates to get new booking dates.
              </p>
            ) : null}

            {priorityIsPending ? (
              <div className="notice" role="status">
                <strong>Loading your booking order...</strong>
                <p>
                  You can look around and save attractions now. The booking
                  dates will appear here, and the order may change.
                </p>
                <SlowServerNotice />
              </div>
            ) : null}

            {priorityIsError ? (
              <div className="notice notice-error" role="alert">
                <strong>The booking dates are temporarily unavailable.</strong>
                <p>
                  {priorityError instanceof Error
                    ? priorityError.message
                    : 'The booking priority service could not complete this request.'}
                </p>
                <p>The list below is not in order of urgency.</p>
                <button
                  className="button"
                  onClick={() => refetchPriority()}
                  type="button"
                >
                  Try again
                </button>
              </div>
            ) : null}
          </div>

          {steps.length > 0 ? (
            <BookingStrip stayStartDate={tripPlan.stayStartDate} steps={steps}>
              <p>
                Each photo is sized by the days until your next booking. The
                dates are our planning estimates
                {followsColosseumSale
                  ? ', except the Colosseum, which follows its official sale date'
                  : ''}
                . We do not check ticket availability.
              </p>
              <BookingExplanation
                attractionIds={priorities.map(
                  (priority) => priority.attractionId,
                )}
                stayEndDate={tripPlan.stayEndDate}
                stayStartDate={tripPlan.stayStartDate}
              />
            </BookingStrip>
          ) : null}

          <div className="results-list">
            <AttractionMap
              hasBookingOrder={priorities.length > 0}
              onSelect={(attractionId) => {
                setMapSelection({ attractionId })
                scrollToResult(attractionId)
              }}
              pins={pins}
              selection={mapSelection}
            />
            <div>
              <section
                aria-labelledby="ledger-title"
                className="page-section needs"
              >
                <div className="section-heading">
                  <h2 id="ledger-title">
                    {priorities.length > 0
                      ? 'What each one needs'
                      : `${numberWord(orderedAttractionIds.length)} Rome attractions`}
                  </h2>
                  <div className="save-bar">
                    <p aria-live="polite">
                      {isSaving ? (
                        <SlowServerNotice />
                      ) : saveError ? (
                        saveError instanceof Error ? (
                          saveError.message
                        ) : (
                          'The trip could not be saved. Please try again.'
                        )
                      ) : (
                        saveFeedback
                      )}
                      {priorityIsPending && favouriteAttractionIds.length > 0
                        ? 'You can save once the booking order loads.'
                        : null}
                    </p>
                    <p className="save-count">
                      <strong>{favouriteAttractionIds.length} saved</strong> of{' '}
                      {orderedAttractionIds.length}
                    </p>
                    <button
                      className="button"
                      disabled={
                        // Saving before the server is awake could time out here yet
                        // still create the trip, so a second click would duplicate it.
                        favouriteAttractionIds.length === 0 ||
                        isSaving ||
                        priorityIsPending
                      }
                      onClick={saveCurrentTrip}
                      type="button"
                    >
                      {isSaving
                        ? 'Saving trip...'
                        : tripId
                          ? 'Save changes'
                          : 'Save trip'}
                    </button>
                  </div>
                </div>
                <BookingLedger
                  datesAreFixed={datesAreFixed}
                  isSaved={isSaved}
                  map={listMapLink}
                  missingDateText={
                    priorityIsPending ? 'Checking...' : 'No date yet'
                  }
                  detailTo={resultsTo}
                  onToggleSaved={toggleFavourite}
                  rows={orderedAttractionIds
                    .map((attractionId) => ({
                      attractionId,
                      priority: priorityById.get(attractionId),
                    }))
                    .filter(
                      ({ priority }) => priority?.priority !== 'CAN_WAIT',
                    )}
                  stayEndDate={tripPlan.stayEndDate}
                  stayStartDate={tripPlan.stayStartDate}
                />
              </section>

              <WalkInAttractions
                datesAreFixed={datesAreFixed}
                isSaved={isSaved}
                map={listMapLink}
                detailTo={resultsTo}
                onToggleSaved={toggleFavourite}
                priorities={walkIns}
                stayEndDate={tripPlan.stayEndDate}
                stayStartDate={tripPlan.stayStartDate}
              />
            </div>
          </div>

          {priorities.length > 0 ? (
            <DayPlanner
              attractionName={(attractionId) =>
                attractionName(
                  attractionById.get(attractionId),
                  placesByAttractionId.get(attractionId) ?? [],
                  priorityById.get(attractionId),
                )
              }
              datesAreFixed={datesAreFixed}
              key={`${tripPlan.stayStartDate}-${tripPlan.stayEndDate}`}
              detailTo={resultsTo}
              onUse={replaceSelection}
              priorities={priorities}
              selectedAttractionIds={favouriteAttractionIds}
              stayEndDate={tripPlan.stayEndDate}
              stayStartDate={tripPlan.stayStartDate}
            />
          ) : null}

          {priorities.length > 0 ? (
            <BookingReminders
              priorities={priorities}
              selectedAttractionIds={favouriteAttractionIds}
              stayStartDate={tripPlan.stayStartDate}
            />
          ) : null}

          {tripId ? (
            <DeleteTrip
              disabled={isSaving}
              key={tripId}
              onDeleted={() => {
                onTripDeleted()
                announce('Trip deleted. Its link no longer works.')
              }}
              tripId={tripId}
            />
          ) : null}
        </div>
      </Activity>
    </>
  )
}
