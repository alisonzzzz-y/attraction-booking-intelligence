import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  fetchRomeBookingExplanation,
  type RomeBookingExplanation,
} from '../../shared/api/romeBookingExplanation'
import { SlowServerNotice } from '../../shared/SlowServerNotice'
import { formatPlanningDate } from './bookingGuidance'

// Extra help below the photos. It asks the backend only when someone opens it.
// An explanation of a different order from the page is not shown.
export function BookingExplanation({
  bookingIds,
  stayEndDate,
  stayStartDate,
}: {
  // The attractions that need a booking, in the order of the page.
  bookingIds: string[]
  stayEndDate: string
  stayStartDate: string
}) {
  const [isOpen, setIsOpen] = useState(false)
  const { data, isPending } = useQuery({
    enabled: isOpen,
    queryKey: ['rome-booking-explanation', stayStartDate, stayEndDate],
    queryFn: ({ signal }) =>
      fetchRomeBookingExplanation(stayStartDate, stayEndDate, signal),
    retry: false,
  })
  const matchesPage =
    data?.facts
      .map((fact) => fact.attractionId)
      .filter((attractionId) => bookingIds.includes(attractionId))
      .join() === bookingIds.join()

  return (
    <details
      aria-label="Why this order"
      className="booking-explanation"
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary>Why this order</summary>
      {data && matchesPage ? (
        <ExplanationText data={data} />
      ) : isPending ? (
        <div role="status">
          <p>Loading the explanation...</p>
          <SlowServerNotice />
        </div>
      ) : (
        <p role="status">
          The explanation is not available now. The dates above do not depend on
          it.
        </p>
      )}
    </details>
  )
}

function ExplanationText({ data }: { data: RomeBookingExplanation }) {
  return (
    <>
      <p>{data.summary}</p>
      <p className="soft">
        {data.mode === 'MODEL'
          ? 'Written by AI from our checked official facts.'
          : 'Generated from our booking rules, without AI.'}
      </p>
      <ul>
        {data.facts.map((fact) => (
          <li key={fact.attractionId}>
            <strong>{fact.attractionName}:</strong> {fact.factualBasis} Checked{' '}
            {formatPlanningDate(fact.checkedOn)}.
          </li>
        ))}
      </ul>
      <p className="soft">{data.boundaryNotice}</p>
    </>
  )
}
