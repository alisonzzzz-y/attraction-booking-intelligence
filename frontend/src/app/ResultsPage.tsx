import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { AttractionCard } from '../features/attractions/AttractionCard'
import { BookingExplanation } from '../features/attractions/BookingExplanation'
import { AttractionDetailsDialog } from '../features/attractions/AttractionDetailsDialog'
import { RomeResultsMap } from '../features/attractions/RomeResultsMap'
import {
  attractionName,
  flexibleDateCopy,
} from '../features/attractions/resultPresentation'
import { useRomeResults } from '../features/attractions/useRomeResults'
import { BookingReminders } from '../features/trips/BookingReminders'
import { DeleteTrip } from '../features/trips/DeleteTrip'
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

const INITIAL_VISIBLE_ATTRACTION_COUNT = 10
const LOAD_MORE_ATTRACTION_COUNT = 8

export function ResultsPage() {
  useDocumentTitle('Rome booking plan')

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
      <section className="page-section results-section">
        <h1>
          {notFound
            ? 'Saved trip not found.'
            : 'We could not load your trip yet.'}
        </h1>
        <p className="intro">
          {notFound
            ? 'No trip matches this link. Check that the whole link was copied.'
            : 'This looks like a connection or server problem. It does not mean your trip was deleted.'}
        </p>
        <div className="hero-actions">
          {notFound ? null : (
            <button
              className="button button-primary"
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
      <section className="page-section results-section">
        <h1>Choose your stay first.</h1>
        <p className="intro">
          Rome and both stay dates are required before attraction evidence can
          be requested.
        </p>
        <Link className="button button-secondary" to="/plan">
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
    <section className="page-section results-section">
      <div className="result-state" role="status">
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
  const [detailAttractionId, setDetailAttractionId] = useState<string>()
  const [selectedAttractionId, setSelectedAttractionId] = useState<string>()
  const [visibleAttractionCount, setVisibleAttractionCount] = useState(
    INITIAL_VISIBLE_ATTRACTION_COUNT,
  )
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
    mapPlaces,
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
  const visibleAttractionIds = orderedAttractionIds.slice(
    0,
    visibleAttractionCount,
  )
  const hasMoreAttractions =
    visibleAttractionIds.length < orderedAttractionIds.length

  return (
    <section className="page-section results-section" aria-live="polite">
      <header className="results-header">
        <div>
          <p className="eyebrow">Rome booking plan</p>
          <h1>What should I book first?</h1>
        </div>
        <div className="results-plan-actions">
          <p className="results-date-range">
            {flexibleDates ? (
              <strong>{flexibleDates}</strong>
            ) : (
              <>
                <span>
                  {tripPlan.dateMode === 'flexible' ? 'Flexible window: ' : ''}
                </span>
                <strong>{tripPlan.stayStartDate}</strong> to{' '}
                <strong>{tripPlan.stayEndDate}</strong>
              </>
            )}
          </p>
          <Link
            className="button button-secondary results-change-dates"
            state={{ attractionIds: favouriteAttractionIds }}
            to={`/plan?${tripParams(tripPlan, tripId)}`}
          >
            Change dates
          </Link>
        </div>
      </header>

      {datesChanged ? (
        <p className="results-planning-note" role="status">
          <strong>These new dates are not saved yet.</strong> Select &quot;Save
          changes&quot; to update your trip.
        </p>
      ) : null}

      {priorities.length > 0 ? (
        <p className="results-planning-note">
          Earliest booking target first; places you can walk into come last.
          Targets are planning estimates based on the first day of your travel
          window. Availability is not confirmed, so check the official source
          before booking.
        </p>
      ) : null}

      {priorities.length > 0 ? (
        <BookingExplanation
          attractionIds={priorities.map((priority) => priority.attractionId)}
          stayEndDate={tripPlan.stayEndDate}
          stayStartDate={tripPlan.stayStartDate}
        />
      ) : null}

      {priorities.length > 0 ? (
        <DayPlanner
          attractionName={(attractionId) =>
            attractionName(
              attractionById.get(attractionId),
              placesByAttractionId.get(attractionId) ?? [],
              priorityById.get(attractionId),
            )
          }
          datesAreFixed={tripPlan.dateMode === 'exact'}
          key={`${tripPlan.stayStartDate}-${tripPlan.stayEndDate}`}
          onOpenDetails={setDetailAttractionId}
          onUse={replaceSelection}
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

      {priorityIsPending ? (
        <div className="result-state" role="status">
          <strong>Loading your booking order...</strong>
          <p>
            You can browse and select attractions now. Booking targets will
            appear on each card, and the order may change.
          </p>
          <SlowServerNotice />
        </div>
      ) : null}

      {priorityIsError ? (
        <div className="result-state result-state-error" role="alert">
          <strong>Booking priority is temporarily unavailable.</strong>
          <p>
            {priorityError instanceof Error
              ? priorityError.message
              : 'The booking priority service could not complete this request.'}
          </p>
          <p>No urgency is inferred from third-party ticket data.</p>
          <button
            className="button button-secondary"
            onClick={() => refetchPriority()}
            type="button"
          >
            Retry booking priority
          </button>
        </div>
      ) : null}

      <div className="results-layout">
        <section aria-label="Rome attraction results" className="result-list">
          <header className="result-list-header">
            <div>
              <strong>
                {priorities.length > 0
                  ? `${orderedAttractionIds.length} attractions in booking order`
                  : `${orderedAttractionIds.length} Rome attractions`}
              </strong>
              <span>
                {favouriteAttractionIds.length} selected for this trip
                {priorityIsPending && favouriteAttractionIds.length > 0
                  ? '. You can save once the booking order loads.'
                  : ''}
              </span>
            </div>
            <button
              className="button button-primary result-save-trip"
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
          </header>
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
          {isSaving ? (
            <div className="result-save-feedback" role="status">
              <SlowServerNotice />
            </div>
          ) : null}
          {saveFeedback ? (
            <p className="result-save-feedback" role="status">
              {saveFeedback}
            </p>
          ) : null}
          {saveError ? (
            <p className="result-save-feedback" role="alert">
              {saveError instanceof Error
                ? saveError.message
                : 'The trip could not be saved. Please try again.'}
            </p>
          ) : null}
          {visibleAttractionIds.map((attractionId) => (
            <AttractionCard
              attraction={attractionById.get(attractionId)}
              isFavourite={favouriteAttractionIds.includes(attractionId)}
              isSelected={selectedAttractionId === attractionId}
              key={attractionId}
              onOpen={() => setDetailAttractionId(attractionId)}
              onSelect={() => setSelectedAttractionId(attractionId)}
              onToggleFavourite={() => toggleFavourite(attractionId)}
              places={placesByAttractionId.get(attractionId) ?? []}
              priority={priorityById.get(attractionId)}
              priorityIsPending={priorityIsPending}
              stayStartDate={tripPlan.stayStartDate}
            />
          ))}
          {hasMoreAttractions ? (
            <div className="result-list-load-more">
              <button
                className="button button-secondary"
                onClick={() =>
                  setVisibleAttractionCount(
                    (current) => current + LOAD_MORE_ATTRACTION_COUNT,
                  )
                }
                type="button"
              >
                Show more attractions
              </button>
              <span>
                Showing {visibleAttractionIds.length} of{' '}
                {orderedAttractionIds.length} attractions
              </span>
            </div>
          ) : null}
        </section>
        <RomeResultsMap
          places={mapPlaces}
          selectedAttractionId={selectedAttractionId}
        />
      </div>

      {detailAttractionId ? (
        <AttractionDetailsDialog
          attraction={attractionById.get(detailAttractionId)}
          key={detailAttractionId}
          onClose={() => setDetailAttractionId(undefined)}
          places={placesByAttractionId.get(detailAttractionId) ?? []}
          priority={priorityById.get(detailAttractionId)}
          priorityIsPending={priorityIsPending}
          stayStartDate={tripPlan.stayStartDate}
        />
      ) : null}
    </section>
  )
}
