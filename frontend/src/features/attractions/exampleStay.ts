import { bookingSteps } from './bookingTimeline'
import { planningRules } from './planningRules'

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
    planningRules,
    stayStartDate,
    new Date(`${today}T12:00:00Z`),
  ).map((step) => ({
    ...step,
    // On the day of arrival no day is left, but the photos still need a width.
    days: Math.max(step.days, 1),
  }))
}
