import {
  bookingGuidance,
  type BookingGuidance,
  type BookingRule,
} from './bookingGuidance'
import { shortAttractionName } from './romeAttractionOverviews'

const DAY_MS = 86_400_000

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)
}

export function stayDays(start: string, end: string) {
  return Array.from({ length: daysBetween(start, end) + 1 }, (_, index) =>
    new Date(Date.parse(start) + index * DAY_MS).toISOString().slice(0, 10),
  )
}

const numberWords = 'No One Two Three Four Five Six Seven Eight Nine Ten'.split(
  ' ',
)

export function numberWord(count: number) {
  return numberWords[count] ?? String(count)
}

function format(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' })
    .format(new Date(date))
    .replace(',', '')
}

// "21 April", with the year only when it differs from the year of the stay.
export function formatDayMonth(date: string, stayStartDate = date) {
  return format(date, {
    day: 'numeric',
    month: 'long',
    year:
      date.slice(0, 4) === stayStartDate.slice(0, 4) ? undefined : 'numeric',
  })
}

export function formatWeekday(date: string, weekday: 'long' | 'short') {
  return format(date, { weekday })
}

export function formatStay(start: string, end: string) {
  const full = formatDayMonth(end, '')
  if (start === end) return full
  if (start.slice(0, 7) === end.slice(0, 7)) {
    return `${Number(start.slice(8))} to ${full}`
  }
  return `${formatDayMonth(start, end)} to ${full}`
}

export type BookingStep = {
  date: string
  // Days until the next booking date, or until arrival for the last step.
  days: number
  isNow: boolean
  bookings: { guidance: BookingGuidance; priority: BookingRule }[]
}

// Attractions that need a booking, grouped by date. Walk-in attractions and
// stays that have already started have no booking date.
export function bookingSteps(
  priorities: BookingRule[],
  stayStartDate: string,
  now = new Date(),
): BookingStep[] {
  const byDate = new Map<string, BookingStep['bookings']>()
  for (const priority of priorities) {
    const guidance = bookingGuidance(priority, stayStartDate, now)
    if (!guidance.targetDate) continue
    const bookings = byDate.get(guidance.targetDate) ?? []
    byDate.set(guidance.targetDate, [...bookings, { guidance, priority }])
  }
  const dates = [...byDate.keys()].sort()
  return dates.map((date, index) => ({
    bookings: byDate.get(date)!,
    date,
    days: daysBetween(date, dates[index + 1] ?? stayStartDate),
    isNow: byDate
      .get(date)!
      .some(({ guidance }) => guidance.originalTargetDate! < date),
  }))
}

export function stepNames(step: BookingStep) {
  return step.bookings.map(({ guidance, priority }) => {
    const name = shortAttractionName(
      priority.attractionId,
      priority.attractionName,
    )
    return isOfficialSaleDate(guidance) ? `${name}, on sale` : name
  })
}

export function isOfficialSaleDate({ release, targetDate }: BookingGuidance) {
  return Boolean(release && !release.approximate && release.date === targetDate)
}

export function bookingDateText(
  guidance: BookingGuidance,
  stayStartDate: string,
) {
  const { originalTargetDate, targetDate } = guidance
  if (!targetDate || !originalTargetDate) return ''
  if (originalTargetDate < targetDate) return 'Book now'
  return `${isOfficialSaleDate(guidance) ? 'On sale' : 'Book by'} ${formatDayMonth(targetDate, stayStartDate)}`
}

// Why this date, in a few words.
export function targetReason(guidance: BookingGuidance, stayStartDate: string) {
  const { originalTargetDate, targetDate } = guidance
  if (!targetDate || !originalTargetDate) return ''
  if (originalTargetDate < targetDate) {
    return `Our date was ${formatDayMonth(originalTargetDate, targetDate)}. Check the official calendar now.`
  }
  if (isOfficialSaleDate(guidance)) return 'Official sale date'
  const days = daysBetween(targetDate, stayStartDate)
  return `Our estimate, ${days} ${days === 1 ? 'day' : 'days'} ahead`
}

export type StripLabel = {
  // Share of the photo area, from 0 to 1, where this step starts.
  start: number
  align: 'left' | 'right'
  // Share of the photo area the text may use before it wraps.
  width: number
  row: number
  // Position in the vertical strip on narrow screens, in pixels.
  top: number
}

// Dates scale with the window; names keep their size, so they are measured
// against a narrower one.
const DATE_AREA_WIDTH = 1310
const NAME_AREA_WIDTH = 1150
const LAST_VERTICAL_ROW = 84

// The share of the photo area that a label needs.
function textShare(step: BookingStep, index: number) {
  const longestName = Math.max(...stepNames(step).map((name) => name.length))
  // The first date is larger and starts at the page margin.
  const margin = index === 0 ? 74 : 14
  const dateWidth =
    index === 0
      ? step.isNow
        ? 230
        : 380
      : formatDayMonth(step.date).length * 17
  return Math.max(
    (dateWidth + margin) / DATE_AREA_WIDTH,
    (longestName * 8 + margin) / NAME_AREA_WIDTH,
  )
}

function verticalLabelHeight(step: BookingStep, index: number) {
  const lines = Math.ceil(stepNames(step).join(', ').length / 26)
  return (index === 0 ? 50 : 30) + lines * 19
}

// Places a label under each photo. When the next date is too close, labels move
// to separate rows: towards the arrival date they hang to the left of their
// line, and near the start they stay on the right of it, so no line crosses a
// text.
export function stripLayout(steps: BookingStep[]) {
  const totalDays = steps.reduce((sum, step) => sum + step.days, 0)
  const starts = steps.map(
    (_, index) =>
      steps.slice(0, index).reduce((sum, step) => sum + step.days, 0) /
      totalDays,
  )
  const labels: StripLabel[] = steps.map((_, index) => ({
    align: 'left',
    row: 0,
    start: starts[index],
    top: 0,
    width: 1,
  }))
  const fits = steps.map(
    (step, index) =>
      (starts[index + 1] ?? 1.095) - starts[index] >= textShare(step, index),
  )
  steps.forEach((step, index) => {
    if (fits[index] && index < steps.length - 1) {
      labels[index].width = step.days / totalDays
    }
  })

  for (let index = steps.length - 1; index >= 0; index -= 1) {
    if (starts[index] < 0.5 && !fits[index]) {
      labels[index].row = (labels[index + 1]?.row ?? -1) + 1
    }
  }
  let lastRow = Math.max(
    0,
    ...labels.filter(({ start }) => start > 0.25).map(({ row }) => row),
  )
  steps.forEach((_, index) => {
    if (starts[index] >= 0.5 && !fits[index]) {
      labels[index].align = 'right'
      labels[index].row = lastRow += 1
    }
  })

  // Vertical strip: the same height for every day, and enough of it to read.
  const shortest = Math.min(...steps.map((step) => step.days))
  const pixelsPerDay = Math.max(
    14,
    320 / totalDays,
    steps.length > 1 ? Math.min(44 / shortest, 900 / totalDays) : 0,
  )
  let freeFrom = 0
  steps.forEach((step, index) => {
    const top = Math.max(starts[index] * totalDays * pixelsPerDay, freeFrom)
    labels[index].top = Math.round(top)
    freeFrom = top + verticalLabelHeight(step, index)
  })

  return {
    labels,
    rowHeights: [
      ...steps.map((step) => Math.round(step.days * pixelsPerDay)),
      LAST_VERTICAL_ROW,
    ],
    totalDays,
  }
}
