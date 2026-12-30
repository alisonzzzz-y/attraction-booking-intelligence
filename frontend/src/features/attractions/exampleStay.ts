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

// The booking order of a stay. It needs no backend, because it uses the same
// date rules as the results page.
export function stepsForStay(stayStartDate: string, today: string) {
  return bookingSteps(
    bookableIds.map((attractionId) => ({
      attractionId,
      attractionName: romeAttractionOverview(attractionId)!.name,
      priority: 'BOOK_SOON',
    })),
    stayStartDate,
    new Date(`${today}T12:00:00Z`),
  ).map((step) => ({
    ...step,
    // On the day of arrival no day is left, but the photos still need a width.
    days: Math.max(step.days, 1),
  }))
}
