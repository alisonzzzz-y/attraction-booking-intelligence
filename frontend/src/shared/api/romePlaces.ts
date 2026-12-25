import { z } from 'zod'
import { apiUrl } from './apiUrl'
import { fetchWhileWaking } from './fetchWhileWaking'
import { ApiRequestTimeoutError } from './fetchWithTimeout'

const locationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

const placeSchema = z.object({
  attractionId: z.string().min(1),
  componentId: z.string().min(1),
  placeId: z.string().min(1),
  name: z.string().min(1),
  formattedAddress: z.string().min(1),
  location: locationSchema,
  googleMapsUri: z.url().nullable(),
  businessStatus: z.string().min(1).nullable(),
  retrievedAt: z.iso.datetime(),
})

const romePlacesResponseSchema = z.object({
  city: z.literal('Rome'),
  source: z.literal('google-places'),
  attractions: z.array(placeSchema),
})

export type RomePlace = z.infer<typeof placeSchema>

export type RomePlacesResponse = Omit<
  z.infer<typeof romePlacesResponseSchema>,
  'attractions'
> & {
  attractions: RomePlace[]
}

export class RomePlacesApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RomePlacesApiError'
  }
}

export async function fetchRomePlaces(
  signal?: AbortSignal,
): Promise<RomePlacesResponse> {
  let response: Response
  try {
    response = await fetchWhileWaking(apiUrl('/api/v1/rome/places'), {
      retryServerErrors: false,
      signal,
    })
  } catch (error) {
    if (error instanceof ApiRequestTimeoutError) {
      throw new RomePlacesApiError(
        'The location evidence service took too long to respond.',
      )
    }

    throw error
  }

  if (response.status === 503) {
    throw new RomePlacesApiError(
      'The Google Places location provider is not configured.',
    )
  }

  if (!response.ok) {
    throw new RomePlacesApiError(
      'The location evidence service could not complete this request.',
    )
  }

  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new RomePlacesApiError(
      'The location evidence service is not available on this deployment.',
    )
  }

  const parsed = romePlacesResponseSchema.safeParse(await response.json())
  if (!parsed.success) {
    throw new RomePlacesApiError(
      'The location evidence response did not match the expected format.',
    )
  }

  return parsed.data
}
