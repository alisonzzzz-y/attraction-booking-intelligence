import { z } from 'zod'
import { daysBetween } from '../attractions/bookingTimeline'

export type Stay = { stayEndDate: string; stayStartDate: string }

const MAX_STAY_DAYS = 31

const staySchema = z
  .object({
    city: z.literal('rome'),
    stayStartDate: z.iso.date(),
    stayEndDate: z.iso.date(),
  })
  .refine(({ stayEndDate, stayStartDate }) => {
    const days = daysBetween(stayStartDate, stayEndDate) + 1
    return days >= 1 && days <= MAX_STAY_DAYS
  })

// The stay in the address of a results page. Links from when trips could be
// saved have more in them, which is ignored.
export function stayFromQuery(params: URLSearchParams): Stay | undefined {
  const { data } = staySchema.safeParse(Object.fromEntries(params))
  return (
    data && { stayEndDate: data.stayEndDate, stayStartDate: data.stayStartDate }
  )
}

export function resultsPath(
  { stayEndDate, stayStartDate }: Stay,
  attractionId?: string,
) {
  const query = new URLSearchParams({
    city: 'rome',
    stayStartDate,
    stayEndDate,
  })
  return `/results${attractionId ? `/${attractionId}` : ''}?${query}`
}

// A later arrival keeps the length of the stay.
export function moveArrival(stay: Stay, date: string): Stay {
  const { stayEndDate, stayStartDate } = stay
  if (!date || !stayStartDate || !stayEndDate || stayEndDate >= date) {
    return { stayEndDate, stayStartDate: date }
  }
  const end = new Date(`${date}T00:00:00Z`)
  const nights = Math.max(daysBetween(stayStartDate, stayEndDate), 0)
  end.setUTCDate(end.getUTCDate() + nights)
  return { stayEndDate: end.toISOString().slice(0, 10), stayStartDate: date }
}

// What is wrong with the dates in a form, or an empty string.
export function stayError({ stayEndDate, stayStartDate }: Stay, today: string) {
  if (!stayStartDate || !stayEndDate) {
    return 'Choose both your arrival and departure dates.'
  }
  if (stayEndDate < stayStartDate) {
    return 'Departure must be on or after arrival.'
  }
  if (stayStartDate < today) return 'Choose an arrival date today or later.'
  return daysBetween(stayStartDate, stayEndDate) >= MAX_STAY_DAYS
    ? `Choose a Rome stay of ${MAX_STAY_DAYS} days or fewer.`
    : ''
}
