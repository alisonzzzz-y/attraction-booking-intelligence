import type { BookingRule } from './bookingGuidance'
import { romeAttractionOverview } from './romeAttractionOverviews'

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

// The attractions that need no booking for an ordinary visit, with the policy
// that we checked on the official site. The backend also sends the source and
// the date of the check.
const walkInRules = Object.entries({
  'st-peters-basilica': 'FREE_GENERAL_ENTRY',
  'baths-of-caracalla': 'NO_ADVANCE_RESERVATION_REQUIRED',
  'trevi-fountain': 'OPTIONAL_PAID_AREA',
} as const).map(([attractionId, policy]): BookingRule => ({
  attractionId,
  attractionName: romeAttractionOverview(attractionId)!.name,
  officialEvidence: { policy },
  priority: 'CAN_WAIT',
}))

export function planningRule(attractionId: string) {
  return [...planningRules, ...walkInRules].find(
    (rule) => rule.attractionId === attractionId,
  )
}
