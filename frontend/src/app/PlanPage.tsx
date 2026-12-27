import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useDocumentTitle } from '../shared/useDocumentTitle'
import { romeCalendarDate } from '../features/attractions/bookingGuidance'
import {
  addTripToQuery,
  parseTripQuery,
  selectedAttractionIds,
  type TripDateMode,
} from '../features/trips/tripDates'

const MAX_STAY_DAYS = 31
const FLEXIBLE_MONTH_COUNT = 8
const FLEXIBLE_TRIP_LENGTHS = [3, 5, 7, 10] as const
const FLEXIBLE_LENGTH_OPTIONS = [0, 1, 2] as const

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function monthKey(date: Date) {
  return date.toISOString().slice(0, 7)
}

function flexibleMonths(today: string) {
  const [year, month] = today.split('-').map(Number)
  return Array.from({ length: FLEXIBLE_MONTH_COUNT }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 + index, 1))
    return {
      value: monthKey(date),
      label: new Intl.DateTimeFormat('en-GB', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(date),
    }
  })
}

function flexibleEvidenceRange(
  travelMonth: string,
  tripLengthDays: number,
  lengthFlexDays: number,
  today: string,
) {
  const monthStart = `${travelMonth}-01`
  const stayStartDate = monthStart < today ? today : monthStart
  const endDate = new Date(`${stayStartDate}T00:00:00Z`)
  endDate.setUTCDate(endDate.getUTCDate() + tripLengthDays + lengthFlexDays - 1)

  return { stayStartDate, stayEndDate: formatDate(endDate) }
}

export function PlanPage({
  today = romeCalendarDate(new Date()),
}: {
  today?: string
}) {
  useDocumentTitle('Plan a Rome stay')
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const tripId = searchParams.get('tripId') ?? undefined
  const parsedPlan = parseTripQuery(searchParams)
  const currentPlan = parsedPlan.success ? parsedPlan.data : undefined
  const currentExactPlan =
    currentPlan?.dateMode === 'exact' ? currentPlan : undefined

  const [dateMode, setDateMode] = useState<TripDateMode>(
    currentPlan?.dateMode ?? 'exact',
  )
  const [stayStartDate, setStayStartDate] = useState(
    currentExactPlan?.stayStartDate ?? '',
  )
  const [stayEndDate, setStayEndDate] = useState(
    currentExactPlan?.stayEndDate ?? '',
  )
  const availableFlexibleMonths = flexibleMonths(today)
  const [travelMonth, setTravelMonth] = useState(
    availableFlexibleMonths.find(
      (month) => month.value === currentPlan?.travelMonth,
    )?.value ??
      availableFlexibleMonths[0]?.value ??
      today.slice(0, 7),
  )
  const [tripLengthDays, setTripLengthDays] = useState<number>(
    FLEXIBLE_TRIP_LENGTHS.find(
      (days) => days === currentPlan?.tripLengthDays,
    ) ?? 5,
  )
  const [lengthFlexDays, setLengthFlexDays] = useState<number>(
    FLEXIBLE_LENGTH_OPTIONS.find(
      (days) => days === currentPlan?.lengthFlexDays,
    ) ?? 1,
  )
  const [error, setError] = useState('')

  function openResults(query: URLSearchParams) {
    if (tripId) {
      addTripToQuery(query, tripId)
    }
    const attractionIds = selectedAttractionIds(location.state)
    navigate(`/results?${query.toString()}`, {
      state: attractionIds ? { attractionIds } : undefined,
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (dateMode === 'flexible') {
      if (!travelMonth) {
        setError('Choose the month when you expect to visit Rome.')
        return
      }

      const flexibleRange = flexibleEvidenceRange(
        travelMonth,
        tripLengthDays,
        lengthFlexDays,
        today,
      )
      const query = new URLSearchParams({
        city: 'rome',
        stayStartDate: flexibleRange.stayStartDate,
        stayEndDate: flexibleRange.stayEndDate,
        dateMode: 'flexible',
        travelMonth,
        tripLengthDays: String(tripLengthDays),
        lengthFlexDays: String(lengthFlexDays),
      })
      openResults(query)
      return
    }

    if (!stayStartDate || !stayEndDate) {
      setError('Choose both your arrival and departure dates.')
      return
    }
    if (stayEndDate < stayStartDate) {
      setError('Departure must be on or after arrival.')
      return
    }
    if (stayStartDate < today) {
      setError('Choose an arrival date today or later.')
      return
    }

    const inclusiveDays =
      Math.round(
        (Date.parse(`${stayEndDate}T00:00:00Z`) -
          Date.parse(`${stayStartDate}T00:00:00Z`)) /
          86_400_000,
      ) + 1
    if (inclusiveDays > MAX_STAY_DAYS) {
      setError('Choose a Rome stay of 31 days or fewer.')
      return
    }

    const query = new URLSearchParams({
      city: 'rome',
      stayStartDate,
      stayEndDate,
    })
    openResults(query)
  }

  return (
    <section className="plan-section" aria-labelledby="plan-title">
      <div className="page-section">
        <h1 id="plan-title">When will you be in Rome?</h1>
        <p className="intro">
          Choose the days of your stay. You do not need to pick a day for each
          attraction yet.
        </p>
      </div>

      <form className="plan-form" onSubmit={submit} noValidate>
        {tripId ? (
          <p>
            You are changing the dates of a saved trip. Your selected
            attractions stay with it, and nothing changes until you save on the
            next page.
          </p>
        ) : null}
        <fieldset>
          <legend>How certain are your dates?</legend>
          <div className="choice-row">
            <label>
              <input
                checked={dateMode === 'exact'}
                name="dateMode"
                onChange={() => {
                  setDateMode('exact')
                  setError('')
                }}
                type="radio"
                value="exact"
              />
              I know my dates
            </label>
            <label>
              <input
                checked={dateMode === 'flexible'}
                name="dateMode"
                onChange={() => {
                  setDateMode('flexible')
                  setError('')
                }}
                type="radio"
                value="flexible"
              />
              My dates are flexible
            </label>
          </div>
        </fieldset>

        {dateMode === 'flexible' ? (
          <>
            <fieldset>
              <legend>Approximate trip length</legend>
              <div className="choice-row">
                {FLEXIBLE_TRIP_LENGTHS.map((days) => (
                  <label key={days}>
                    <input
                      checked={tripLengthDays === days}
                      name="tripLengthDays"
                      onChange={() => setTripLengthDays(days)}
                      type="radio"
                      value={days}
                    />
                    {days} days
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Trip length can vary by</legend>
              <div className="choice-row">
                {FLEXIBLE_LENGTH_OPTIONS.map((days) => (
                  <label key={days}>
                    <input
                      checked={lengthFlexDays === days}
                      name="lengthFlexDays"
                      onChange={() => setLengthFlexDays(days)}
                      type="radio"
                      value={days}
                    />
                    {days === 0
                      ? 'Exact length'
                      : `±${days} day${days === 1 ? '' : 's'}`}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        ) : null}

        <div className="plan-fields">
          {dateMode === 'exact' ? (
            <>
              <div className="form-field">
                <label htmlFor="stay-start-date">Arrival date</label>
                <input
                  id="stay-start-date"
                  min={today}
                  name="stayStartDate"
                  onChange={(event) => setStayStartDate(event.target.value)}
                  type="date"
                  value={stayStartDate}
                />
              </div>
              <div className="form-field">
                <label htmlFor="stay-end-date">Departure date</label>
                <input
                  id="stay-end-date"
                  min={stayStartDate || today}
                  name="stayEndDate"
                  onChange={(event) => setStayEndDate(event.target.value)}
                  type="date"
                  value={stayEndDate}
                />
              </div>
            </>
          ) : (
            <div className="form-field">
              <label htmlFor="travel-month">Travel month</label>
              <select
                id="travel-month"
                name="travelMonth"
                onChange={(event) => setTravelMonth(event.target.value)}
                value={travelMonth}
              >
                {availableFlexibleMonths.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button className="button button-on-green" type="submit">
            See my booking dates
          </button>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <p>
          {dateMode === 'flexible'
            ? 'The booking order uses the earliest dates that fit, so no booking date comes too late. '
            : null}
          Booking dates follow official rules that we check by hand. We do not
          show live prices or ticket availability.
        </p>
      </form>
    </section>
  )
}
