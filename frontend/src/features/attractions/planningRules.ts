import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import type { BookingRule } from './bookingGuidance'
import { romeAttractionOverview } from './romeAttractionOverviews'

type WalkInPolicy = RomeBookingPriority['officialEvidence']['policy']

const bookableIds = [
  'vatican-museums-sistine-chapel',
  'colosseum-archaeological-park',
  'borghese-gallery',
  'domus-aurea',
  'castel-sant-angelo',
  'pantheon',
  'capitoline-museums',
]

// The attractions that need a booking. The date rules are the same as in the
// backend, so dates can show before it answers. Its rules replace these.
export const planningRules: BookingRule[] = bookableIds.map((attractionId) => ({
  attractionId,
  attractionName: romeAttractionOverview(attractionId)!.name,
  priority: 'BOOK_SOON',
}))

export function planningRule(attractionId: string) {
  return planningRules.find((rule) => rule.attractionId === attractionId)
}

// The attractions that need no booking for an ordinary visit, with the policy
// that we checked on the official site. Keep them in step with the backend,
// which also sends the source and the date of the check.
const walkInPolicies: Record<string, WalkInPolicy> = {
  'st-peters-basilica': 'FREE_GENERAL_ENTRY',
  'baths-of-caracalla': 'NO_ADVANCE_RESERVATION_REQUIRED',
  'trevi-fountain': 'OPTIONAL_PAID_AREA',
}

export function walkInPolicy(attractionId: string): WalkInPolicy | undefined {
  return walkInPolicies[attractionId]
}
