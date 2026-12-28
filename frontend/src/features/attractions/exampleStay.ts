import { bookingSteps } from './bookingTimeline'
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

// Six days in June, far enough ahead that no booking date has passed.
export function exampleStay(today: string) {
  const thisYear = Number(today.slice(0, 4))
  const year = today < `${thisYear}-04-01` ? thisYear : thisYear + 1
  return { stayStartDate: `${year}-06-20`, stayEndDate: `${year}-06-25` }
}

// The booking order of the example stay. It needs no backend, because it uses
// the same date rules as the results page.
export function exampleSteps(stayStartDate: string) {
  return bookingSteps(
    bookableIds.map((attractionId) => ({
      attractionId,
      attractionName: romeAttractionOverview(attractionId)!.name,
      priority: 'BOOK_SOON',
    })),
    stayStartDate,
    // The example shows the plan before any of its dates has passed.
    new Date(`${stayStartDate.slice(0, 4)}-01-01T12:00:00Z`),
  )
}
