import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'

export const PLANNING_RULE_VERSION = 'rome-planning-targets-v2'

// Product planning buffers, not observed sell-out times or official deadlines.
// The backend sends the same values as planningLeadDays, and its value wins.
// This copy orders the list before the backend answers; keep it in step with
// BookingPlanningTargets.java.
// 产品规划缓冲天数，不是历史售罄预测或官方截止日期。以后端返回值为准。
const targetDaysBeforeVisit: Record<string, number> = {
  'vatican-museums-sistine-chapel': 60,
  'borghese-gallery': 30,
  'domus-aurea': 14,
  pantheon: 7,
  'castel-sant-angelo': 7,
  'capitoline-museums': 3,
}

const COLOSSEUM_ID = 'colosseum-archaeological-park'
const COLOSSEUM_RELEASE_DAYS = 30
const DEFAULT_TARGET_DAYS = 14

function targetLeadDays({
  attractionId,
  planningLeadDays,
}: Pick<RomeBookingPriority, 'attractionId' | 'planningLeadDays'>) {
  if (planningLeadDays != null) return planningLeadDays
  return attractionId === COLOSSEUM_ID
    ? COLOSSEUM_RELEASE_DAYS
    : (targetDaysBeforeVisit[attractionId] ?? DEFAULT_TARGET_DAYS)
}

const priorityRank: Record<RomeBookingPriority['priority'], number> = {
  BOOK_FIRST: 0,
  BOOK_SOON: 1,
  UNKNOWN: 2,
  CAN_WAIT: 3,
}

// Every target counts back from the same first stay day, so a longer lead time
// always means an earlier target. Using lead time rather than the displayed date
// keeps the order stable once overdue targets have all moved to today.
// 所有目标都从同一个停留首日倒推，因此提前天数越多，目标日期越早。
export function orderByBookingTarget(priorities: RomeBookingPriority[]) {
  return [...priorities].sort((left, right) => {
    const leftWaits = left.priority === 'CAN_WAIT'
    const rightWaits = right.priority === 'CAN_WAIT'
    if (leftWaits !== rightWaits) return leftWaits ? 1 : -1
    if (leftWaits) return 0
    return (
      targetLeadDays(right) - targetLeadDays(left) ||
      priorityRank[left.priority] - priorityRank[right.priority]
    )
  })
}

// Before official priorities arrive, list the known catalogue in the order it
// will most likely keep, so cards do not jump. Attractions without a planning
// target go last. This is not a priority and must not be labelled as one.
// 仅用于等待期间的初始排列，不代表官方优先级。
export function provisionalOrder(attractionIds: string[]) {
  const leadDays = (id: string) =>
    id === COLOSSEUM_ID
      ? COLOSSEUM_RELEASE_DAYS
      : (targetDaysBeforeVisit[id] ?? 0)
  return [...attractionIds].sort(
    (left, right) => leadDays(right) - leadDays(left),
  )
}

const RULE_REVIEW_DAYS = 90

// Official rules are checked by hand, so say when a check is getting old.
export function needsRecheck(checkedOn: string, now = new Date()) {
  return shiftDays(checkedOn, RULE_REVIEW_DAYS) < romeCalendarDate(now)
}

export type BookingGuidance = {
  summary: string
  note: string
  targetDate?: string
  originalTargetDate?: string
  release?: {
    date: string
    approximate: boolean
    sourceUrl: string
    checkedOn: string
  }
}

export function romeCalendarDate(now: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (type: string) => parts.find((item) => item.type === type)!.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function formatPlanningDate(date: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))
}

function shiftDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

function releaseFor(
  attractionId: string,
  visitDate: string,
): BookingGuidance['release'] {
  if (attractionId === COLOSSEUM_ID) {
    const date = shiftDays(visitDate, -COLOSSEUM_RELEASE_DAYS)
    return {
      date,
      approximate: false,
      sourceUrl: 'https://colosseo.it/en/opening-times-and-tickets/',
      checkedOn: '2026-12-22',
    }
  }
  if (attractionId === 'pantheon') {
    const previousMonth = new Date(`${visitDate.slice(0, 7)}-15T00:00:00Z`)
    previousMonth.setUTCMonth(previousMonth.getUTCMonth() - 1)
    const date = previousMonth.toISOString().slice(0, 10)
    return {
      date,
      approximate: true,
      sourceUrl: 'https://direzionemuseiroma.cultura.gov.it/en/pantheon/',
      checkedOn: '2026-10-29',
    }
  }
  return undefined
}

export function bookingGuidance(
  priority: RomeBookingPriority,
  stayStartDate: string,
  now = new Date(),
): BookingGuidance {
  const today = romeCalendarDate(now)
  if (stayStartDate < today) {
    return {
      summary: 'Check official source',
      note: 'The first possible visit date has passed. Update your travel dates to calculate a new booking target.',
    }
  }

  if (priority.priority === 'CAN_WAIT') {
    switch (priority.officialEvidence.policy) {
      case 'FREE_GENERAL_ENTRY':
        return {
          summary: 'Walk in',
          note: 'Ordinary entry is free. Choose the optional paid reservation only if you want a guaranteed time and the included audio guide.',
        }
      case 'NO_ADVANCE_RESERVATION_REQUIRED':
        return {
          summary: 'Walk in',
          note: 'The official policy says an ordinary visit does not require a reservation. You can decide on the day, but check opening conditions before travelling.',
        }
      case 'OPTIONAL_PAID_AREA':
        return {
          summary: 'Walk in',
          note: 'The normal exterior view is free. Buy a separate ticket only if you want the enclosed inner area.',
        }
      default:
        return {
          summary: 'Check official source',
          note: 'The official rule does not require advance booking for the ordinary visit described here. Recheck the official website before travelling.',
        }
    }
  }

  const release = releaseFor(priority.attractionId, stayStartDate)
  const leadDays = targetLeadDays(priority)
  const originalTargetDate = shiftDays(stayStartDate, -leadDays)
  const targetDate = [
    originalTargetDate,
    today,
    release?.date ?? originalTargetDate,
  ]
    .sort()
    .at(-1)!
  const anchor = `Based on a first possible visit on ${formatPlanningDate(stayStartDate)}. If you choose a later day in your stay, move the target accordingly. Dates use Rome time.`
  const caveat =
    'This is a planning target, not a sell-out forecast or an official deadline. Book only after your visit date is released; a missing date does not mean sold out.'
  const basis =
    priority.attractionId === COLOSSEUM_ID
      ? 'The official standard ticket window opens 30 days before the visit. Aim to book on the opening date; the exact release time and special admission days must be checked with the operator.'
      : `ABI uses a ${leadDays}-day planning buffer for this attraction. It is a planning rule, not a measured demand prediction.`
  const releaseNote = release?.approximate
    ? 'The operator says tickets open in the middle of the previous month. The 15th is an approximate reminder, not a confirmed release day.'
    : !release
      ? 'An official release date has not been verified for this ticket.'
      : 'The published release window does not confirm current availability.'
  const missed =
    originalTargetDate < today
      ? `The original target was ${formatPlanningDate(originalTargetDate)}; check the official calendar now and book if your date is available. This does not mean tickets are sold out.`
      : ''

  return {
    summary:
      release && !release.approximate && release.date > today
        ? `Sales from ${formatPlanningDate(release.date)}`
        : `Book by ${formatPlanningDate(targetDate)}`,
    note: [basis, releaseNote, missed, anchor, caveat]
      .filter(Boolean)
      .join(' '),
    targetDate,
    originalTargetDate,
    release,
  }
}
