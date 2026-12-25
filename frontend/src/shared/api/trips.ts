import { z } from 'zod'
import { apiUrl } from './apiUrl'
import { ApiRequestTimeoutError, fetchWithTimeout } from './fetchWithTimeout'
import type { TripPlan } from '../../features/trips/tripDates'

const TRIP_REQUEST_TIMEOUT_MS = 12_000

// The hosted backend sleeps when idle and has taken about 90 s to start, so
// reading a saved trip keeps trying for longer than one ordinary request.
// 后端空闲后会休眠，读取行程需要在总时限内重试。
const TRIP_LOAD_BUDGET_MS = 120_000
const TRIP_LOAD_ATTEMPT_MS = 30_000
const TRIP_LOAD_RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000]

const tripResponseSchema = z.object({
  id: z.string().min(1),
  city: z.string().refine((city) => city.trim().toLowerCase() === 'rome'),
  stayStartDate: z.iso.date(),
  stayEndDate: z.iso.date(),
  dateMode: z.enum(['EXACT', 'FLEXIBLE']),
  travelMonth: z.string().optional().nullable(),
  tripLengthDays: z.number().int().positive().optional().nullable(),
  lengthFlexDays: z.number().int().nonnegative().optional().nullable(),
  attractionIds: z.array(z.string().min(1)).max(50),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type SavedTrip = Omit<
  z.infer<typeof tripResponseSchema>,
  'city' | 'dateMode'
> & { city: 'rome'; dateMode: TripPlan['dateMode'] }

export type TripFailure = 'not-found' | 'temporary' | 'other'

export class TripApiError extends Error {
  readonly failure: TripFailure

  constructor(message: string, failure: TripFailure = 'other') {
    super(message)
    this.name = 'TripApiError'
    this.failure = failure
  }
}

function tripPayload(tripPlan: TripPlan, attractionIds: string[]) {
  return {
    ...tripPlan,
    attractionIds: [...new Set(attractionIds)],
    dateMode: tripPlan.dateMode.toUpperCase(),
  }
}

async function parseTripResponse(response: Response, action: 'load' | 'save') {
  if (response.status === 404) {
    throw new TripApiError('This saved trip could not be found.', 'not-found')
  }

  if (!response.ok) {
    throw new TripApiError(
      action === 'load'
        ? 'The trip could not be loaded. Please try again.'
        : 'The trip could not be saved. Please try again.',
      response.status >= 500 ? 'temporary' : 'other',
    )
  }

  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new TripApiError(
      'The trip service is not available on this deployment.',
    )
  }

  const parsed = tripResponseSchema.safeParse(await response.json())
  if (!parsed.success) {
    throw new TripApiError(
      'The trip response did not match the expected format.',
    )
  }

  return {
    ...parsed.data,
    city: 'rome' as const,
    dateMode: parsed.data.dateMode.toLowerCase() as TripPlan['dateMode'],
  }
}

async function requestTrip(
  path: string,
  init?: RequestInit,
  timeoutMs = TRIP_REQUEST_TIMEOUT_MS,
) {
  try {
    return await fetchWithTimeout(
      apiUrl(path),
      { ...init, headers: { Accept: 'application/json', ...init?.headers } },
      timeoutMs,
    )
  } catch (error) {
    if (error instanceof ApiRequestTimeoutError) {
      throw new TripApiError(
        'The trip service took too long to respond.',
        'temporary',
      )
    }

    throw new TripApiError(
      'The trip service could not be reached. Please try again.',
      'temporary',
    )
  }
}

export async function fetchTrip(
  tripId: string,
  signal?: AbortSignal,
): Promise<SavedTrip> {
  const path = `/api/v1/trips/${encodeURIComponent(tripId)}`
  const deadline = performance.now() + TRIP_LOAD_BUDGET_MS

  for (let attempt = 0; ; attempt += 1) {
    try {
      const remainingMs = deadline - performance.now()
      const response = await requestTrip(
        path,
        undefined,
        Math.min(TRIP_LOAD_ATTEMPT_MS, remainingMs),
      )
      return await parseTripResponse(response, 'load')
    } catch (error) {
      const delayMs =
        TRIP_LOAD_RETRY_DELAYS_MS[
          Math.min(attempt, TRIP_LOAD_RETRY_DELAYS_MS.length - 1)
        ]
      const canRetry =
        error instanceof TripApiError &&
        error.failure === 'temporary' &&
        !signal?.aborted &&
        performance.now() + delayMs < deadline
      if (!canRetry) throw error

      await new Promise((resolve) => setTimeout(resolve, delayMs))
      if (signal?.aborted) throw error
    }
  }
}

export async function createTrip(
  tripPlan: TripPlan,
  attractionIds: string[],
): Promise<SavedTrip> {
  return parseTripResponse(
    await requestTrip('/api/v1/trips', {
      body: JSON.stringify(tripPayload(tripPlan, attractionIds)),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    }),
    'save',
  )
}

export async function replaceTrip(
  tripId: string,
  tripPlan: TripPlan,
  attractionIds: string[],
): Promise<SavedTrip> {
  return parseTripResponse(
    await requestTrip(`/api/v1/trips/${tripId}`, {
      body: JSON.stringify(tripPayload(tripPlan, attractionIds)),
      headers: { 'Content-Type': 'application/json' },
      method: 'PUT',
    }),
    'save',
  )
}
