import { z } from 'zod'
import { apiUrl } from './apiUrl'
import { fetchWhileWaking } from './fetchWhileWaking'
import { ApiRequestTimeoutError, fetchWithTimeout } from './fetchWithTimeout'
import { wakeBackend } from './wakeBackend'
import type { TripPlan } from '../../features/trips/tripDates'

const TRIP_REQUEST_TIMEOUT_MS = 12_000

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

  if (response.status === 429) {
    throw new TripApiError(
      'Many trips were saved in the last hour. Please try again later.',
      'temporary',
    )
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

function tripRequestError(error: unknown) {
  return new TripApiError(
    error instanceof ApiRequestTimeoutError
      ? 'The trip service took too long to respond.'
      : 'The trip service could not be reached. Please try again.',
    'temporary',
  )
}

async function writeTrip(path: string, method: 'POST' | 'PUT', body: unknown) {
  let response: Response
  try {
    await wakeBackend()
    response = await fetchWithTimeout(
      apiUrl(path),
      {
        body: JSON.stringify(body),
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        method,
      },
      TRIP_REQUEST_TIMEOUT_MS,
    )
  } catch (error) {
    throw tripRequestError(error)
  }
  return parseTripResponse(response, 'save')
}

export async function fetchTrip(
  tripId: string,
  signal?: AbortSignal,
): Promise<SavedTrip> {
  let response: Response
  try {
    response = await fetchWhileWaking(
      apiUrl(`/api/v1/trips/${encodeURIComponent(tripId)}`),
      { retryServerErrors: true, signal },
    )
  } catch (error) {
    throw tripRequestError(error)
  }
  return parseTripResponse(response, 'load')
}

export async function createTrip(
  tripPlan: TripPlan,
  attractionIds: string[],
): Promise<SavedTrip> {
  return writeTrip(
    '/api/v1/trips',
    'POST',
    tripPayload(tripPlan, attractionIds),
  )
}

export async function deleteTrip(tripId: string): Promise<void> {
  let response: Response
  try {
    await wakeBackend()
    response = await fetchWithTimeout(
      apiUrl(`/api/v1/trips/${encodeURIComponent(tripId)}`),
      { method: 'DELETE' },
      TRIP_REQUEST_TIMEOUT_MS,
    )
  } catch (error) {
    throw tripRequestError(error)
  }
  // 404 means the trip is already gone, which is what the traveller asked for.
  if (!response.ok && response.status !== 404) {
    throw new TripApiError(
      'The trip could not be deleted. Please try again.',
      response.status >= 500 ? 'temporary' : 'other',
    )
  }
}

export async function replaceTrip(
  tripId: string,
  tripPlan: TripPlan,
  attractionIds: string[],
): Promise<SavedTrip> {
  return writeTrip(
    `/api/v1/trips/${encodeURIComponent(tripId)}`,
    'PUT',
    tripPayload(tripPlan, attractionIds),
  )
}
