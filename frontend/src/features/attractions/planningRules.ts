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

export function planningRule(attractionId: string) {
  return planningRules.find((rule) => rule.attractionId === attractionId)
}
