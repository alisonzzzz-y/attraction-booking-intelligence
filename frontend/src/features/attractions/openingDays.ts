import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { formatDayMonth, formatWeekday, stayDays } from './bookingTimeline'
import { shortAttractionName } from './romeAttractionOverviews'

const MAX_LISTED_DAYS = 2

function formatClosedDay(date: string) {
  return `${formatWeekday(date, 'long')} ${formatDayMonth(date)}`
}

// Closed days during the stay in one sentence. Empty when there are none, or
// when the opening days have not been checked.
export function closedDaysCopy(
  priority: RomeBookingPriority,
  stayStartDate: string,
  stayEndDate: string,
) {
  const { openingDays } = priority.officialEvidence
  const closed = openingDays?.closedDuringStay ?? []
  const total = stayDays(stayStartDate, stayEndDate).length
  if (closed.length === 0) return ''
  if (closed.length >= total) return 'Closed on every day of your stay.'
  if (closed.length <= MAX_LISTED_DAYS) {
    return `Closed on ${closed.map(formatClosedDay).join(' and ')}.`
  }
  return `Closed on ${closed.length} of the ${total} days of your stay.`
}

export function listNames(names: string[]) {
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
    : (names[0] ?? '')
}

// The day on which most attractions are closed, to plan around first.
export function busiestClosureCopy(
  priorities: RomeBookingPriority[],
  days: string[],
) {
  const closedOn = days.map((day) => ({
    day,
    names: priorities
      .filter(({ officialEvidence }) =>
        officialEvidence.openingDays?.closedDuringStay.includes(day),
      )
      .map(({ attractionId, attractionName }) =>
        shortAttractionName(attractionId, attractionName),
      ),
  }))
  const worst = closedOn.reduce((most, current) =>
    current.names.length > most.names.length ? current : most,
  )
  return worst.names.length > 0
    ? `Closed on ${formatClosedDay(worst.day)}: ${listNames(worst.names)}.`
    : 'No published closing day falls in your stay.'
}

// The answer first: when to go, or which days to avoid.
export function visitDaysHeading(days: string[], closedDays: string[]) {
  const closed = days.filter((day) => closedDays.includes(day))
  const firstOpenIndex = days.findIndex((day) => !closedDays.includes(day))
  const name = (day: string) =>
    days.length > 7 ? formatDayMonth(day) : formatWeekday(day, 'long')

  if (firstOpenIndex < 0) {
    return days.length === 1
      ? 'Closed on the day of your stay'
      : 'Closed on every day of your stay'
  }
  if (closed.length === 0) {
    return days.length === 1
      ? 'Open on the day of your stay'
      : 'Open on every day of your stay'
  }
  if (closed.length === firstOpenIndex) {
    return firstOpenIndex === days.length - 1
      ? `Go on ${name(days[firstOpenIndex])}`
      : `Go from ${name(days[firstOpenIndex])}`
  }
  if (closed.length <= MAX_LISTED_DAYS) {
    return `Closed on ${listNames(closed.map(name))}`
  }
  const open = days.filter((day) => !closedDays.includes(day))
  return open.length <= MAX_LISTED_DAYS
    ? `Go on ${listNames(open.map(name)).replace(' and ', ' or ')}`
    : `Open on ${open.length} of your ${days.length} days`
}
