import { z } from 'zod'

export const tripPlanSchema = z
  .object({
    city: z.literal('rome'),
    dateMode: z.enum(['exact', 'flexible']),
    stayStartDate: z.iso.date(),
    stayEndDate: z.iso.date(),
    travelMonth: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
      .optional(),
    tripLengthDays: z.number().int().min(1).max(31).optional(),
    lengthFlexDays: z.number().int().min(0).max(30).optional(),
  })
  .superRefine((trip, ctx) => {
    const days =
      (Date.parse(trip.stayEndDate) - Date.parse(trip.stayStartDate)) /
        86_400_000 +
      1
    if (!Number.isFinite(days) || days < 1 || days > 31) {
      ctx.addIssue({
        code: 'custom',
        message: 'Choose a stay of 1 to 31 days.',
      })
    }
    if (
      trip.dateMode === 'flexible' &&
      (!trip.travelMonth ||
        trip.tripLengthDays === undefined ||
        trip.lengthFlexDays === undefined ||
        trip.tripLengthDays + trip.lengthFlexDays > 31)
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'Choose a valid flexible travel window.',
      })
    }
  })

export type TripPlan = z.infer<typeof tripPlanSchema>
export type TripDateMode = TripPlan['dateMode']

export function parseTripQuery(params: URLSearchParams) {
  const number = (key: string) => {
    const value = params.get(key)
    return value === null
      ? undefined
      : value.trim() === ''
        ? NaN
        : Number(value)
  }
  return tripPlanSchema.safeParse({
    city: params.get('city'),
    dateMode: params.get('dateMode') ?? 'exact',
    stayStartDate: params.get('stayStartDate'),
    stayEndDate: params.get('stayEndDate'),
    travelMonth: params.get('travelMonth') ?? undefined,
    tripLengthDays: number('tripLengthDays'),
    lengthFlexDays: number('lengthFlexDays'),
  })
}

// Marks new dates that have not been saved to an existing trip yet. Without it,
// the stored trip wins, so an old shared link cannot bring back earlier dates.
// 标记尚未保存到原行程的新日期；没有标记时以服务端保存的行程为准。
const UNSAVED_DATES_PARAM = 'unsavedDates'

export function hasUnsavedDates(params: URLSearchParams) {
  return params.get(UNSAVED_DATES_PARAM) === '1'
}

export function addTripToQuery(params: URLSearchParams, tripId: string) {
  params.set('tripId', tripId)
  params.set(UNSAVED_DATES_PARAM, '1')
}

// Router state that carries the current selection through the date form.
export function selectedAttractionIds(state: unknown): string[] | undefined {
  if (typeof state !== 'object' || state === null) return undefined
  const ids = (state as { attractionIds?: unknown }).attractionIds
  return Array.isArray(ids) && ids.every((id) => typeof id === 'string')
    ? ids
    : undefined
}

const MAX_STAY_DAYS = 31

// What is wrong with the dates in the form, or an empty string.
export function exactStayError(
  stayStartDate: string,
  stayEndDate: string,
  today: string,
) {
  if (!stayStartDate || !stayEndDate) {
    return 'Choose both your arrival and departure dates.'
  }
  if (stayEndDate < stayStartDate) {
    return 'Departure must be on or after arrival.'
  }
  if (stayStartDate < today) return 'Choose an arrival date today or later.'
  const inclusiveDays =
    Math.round(
      (Date.parse(`${stayEndDate}T00:00:00Z`) -
        Date.parse(`${stayStartDate}T00:00:00Z`)) /
        86_400_000,
    ) + 1
  return inclusiveDays > MAX_STAY_DAYS
    ? `Choose a Rome stay of ${MAX_STAY_DAYS} days or fewer.`
    : ''
}
