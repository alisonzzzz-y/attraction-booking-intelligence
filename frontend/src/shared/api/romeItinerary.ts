import { z } from 'zod'
import { apiUrl } from './apiUrl'
import { fetchWithTimeout } from './fetchWithTimeout'
import { wakeBackend } from './wakeBackend'

// Longer than the backend allows the model, so its fallback can still arrive.
const DRAFT_TIMEOUT_MS = 30_000

export const MAX_CHAT_MESSAGES = 6
export const MAX_CHAT_MESSAGE_LENGTH = 300

const itineraryDraftSchema = z.object({
  source: z.enum(['RULES', 'MODEL']),
  chatStatus: z.enum(['NOT_REQUESTED', 'ANSWERED', 'UNAVAILABLE']),
  chatAvailable: z.boolean(),
  unsupportedRequest: z.enum([
    'NONE',
    'PRICE_OR_AVAILABILITY',
    'OUTSIDE_CATALOGUE',
    'BOOKING_OR_SAVING',
    'OTHER',
  ]),
  days: z.array(
    z.object({
      date: z.iso.date(),
      stops: z
        .array(
          z.object({
            attractionId: z.string().min(1),
            area: z.string().min(1),
          }),
        )
        .min(1),
    }),
  ),
  leftOut: z.array(
    z.object({
      attractionId: z.string().min(1),
      reason: z.enum(['CLOSED_DURING_STAY', 'NO_SPACE', 'NOT_CHOSEN']),
    }),
  ),
})

export type ItineraryDraft = z.infer<typeof itineraryDraftSchema>

export type ItineraryDraftRequest = {
  stayStartDate: string
  stayEndDate: string
  stopsPerDay: number
  selectedAttractionIds: string[]
  messages: string[]
  currentDays: { date: string; attractionIds: string[] }[]
}

export async function fetchItineraryDraft(
  request: ItineraryDraftRequest,
): Promise<ItineraryDraft> {
  await wakeBackend()
  const response = await fetchWithTimeout(
    apiUrl('/api/v1/rome/itinerary-drafts'),
    {
      body: JSON.stringify(request),
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      method: 'POST',
    },
    DRAFT_TIMEOUT_MS,
  )
  if (!response.ok) {
    throw new Error('The day plan could not be drafted.')
  }
  return itineraryDraftSchema.parse(await response.json())
}
