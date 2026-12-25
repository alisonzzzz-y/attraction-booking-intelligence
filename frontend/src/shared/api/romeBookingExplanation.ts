import { z } from 'zod'
import { apiUrl } from './apiUrl'
import { fetchWhileWaking } from './fetchWhileWaking'

const explanationSchema = z.object({
  mode: z.enum(['MODEL', 'TEMPLATE_FALLBACK']),
  summary: z.string().min(1),
  facts: z
    .array(
      z.object({
        attractionId: z.string().min(1),
        attractionName: z.string().min(1),
        factualBasis: z.string().min(1),
        checkedOn: z.iso.date(),
      }),
    )
    .min(1),
  boundaryNotice: z.string().min(1),
})

export type RomeBookingExplanation = z.infer<typeof explanationSchema>

export async function fetchRomeBookingExplanation(
  stayStartDate: string,
  stayEndDate: string,
  signal?: AbortSignal,
): Promise<RomeBookingExplanation> {
  const query = new URLSearchParams({ stayStartDate, stayEndDate })
  const response = await fetchWhileWaking(
    apiUrl(`/api/v1/rome/booking-explanation?${query}`),
    { retryServerErrors: false, signal },
  )
  if (!response.ok) {
    throw new Error('The booking explanation could not be loaded.')
  }
  return explanationSchema.parse(await response.json())
}
