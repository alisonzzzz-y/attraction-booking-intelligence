import { useQuery } from '@tanstack/react-query'
import { fetchRomeBookingExplanation } from '../../shared/api/romeBookingExplanation'
import { formatPlanningDate } from './bookingGuidance'

// Extra help beside the list. If it fails, or describes a different order from
// the page, nothing is shown and the list keeps working.
export function BookingExplanation({
  attractionIds,
  stayEndDate,
  stayStartDate,
}: {
  attractionIds: string[]
  stayEndDate: string
  stayStartDate: string
}) {
  const { data } = useQuery({
    queryKey: ['rome-booking-explanation', stayStartDate, stayEndDate],
    queryFn: ({ signal }) =>
      fetchRomeBookingExplanation(stayStartDate, stayEndDate, signal),
    retry: false,
  })
  const matchesPage =
    data?.facts.map((fact) => fact.attractionId).join() === attractionIds.join()

  if (!data || !matchesPage) return null

  return (
    <section
      aria-label="Why this order"
      className="result-state booking-explanation"
    >
      <strong>Why this order</strong>
      <p>{data.summary}</p>
      <p>
        {data.mode === 'MODEL'
          ? 'Written by AI from our checked official facts.'
          : 'Generated from our booking rules, without AI.'}
      </p>
      <details>
        <summary>See the facts behind it</summary>
        <ul>
          {data.facts.map((fact) => (
            <li key={fact.attractionId}>
              <strong>{fact.attractionName}:</strong> {fact.factualBasis}{' '}
              Checked {formatPlanningDate(fact.checkedOn)}.
            </li>
          ))}
        </ul>
        <p>{data.boundaryNotice}</p>
      </details>
    </section>
  )
}
