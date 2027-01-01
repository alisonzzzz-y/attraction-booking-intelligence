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
  // Why this date, or why no booking is needed.
  why: string
  // What the operator publishes about the start of ticket sales.
  onSale?: string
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

// The parts of a priority that decide its date.
export type BookingRule = Pick<
  RomeBookingPriority,
  'attractionId' | 'attractionName' | 'planningLeadDays' | 'priority'
> & {
  officialEvidence?: { bookingUrl?: string } & Pick<
    RomeBookingPriority['officialEvidence'],
    'policy'
  >
}

export function bookingGuidance(
  priority: BookingRule,
  stayStartDate: string,
  now = new Date(),
): BookingGuidance {
  const today = romeCalendarDate(now)
  if (stayStartDate < today) {
    return {
      why: 'The first day of this stay has passed. Change your dates to get a new booking date.',
    }
  }

  if (priority.priority === 'CAN_WAIT') {
    switch (priority.officialEvidence?.policy) {
      case 'FREE_GENERAL_ENTRY':
        return {
          why: 'Ordinary entry is free. Choose the optional paid reservation only if you want a guaranteed time and the included audio guide.',
        }
      case 'NO_ADVANCE_RESERVATION_REQUIRED':
        return {
          why: 'The official site does not ask for a reservation for an ordinary visit. You can decide on the day, but check the opening conditions before you go.',
        }
      case 'OPTIONAL_PAID_AREA':
        return {
          why: 'The outside view is free. Buy a ticket only if you want to enter the enclosed inner area.',
        }
      default:
        return {
          why: 'The official rule does not ask you to book ahead for an ordinary visit. Check the official site again before you go.',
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
  const why =
    originalTargetDate < today
      ? `Our date was ${formatPlanningDate(originalTargetDate)}, which has passed. Check the official calendar now, and book if your day is available. A passed date does not mean that tickets are sold out.`
      : priority.attractionId === COLOSSEUM_ID
        ? `Standard tickets go on sale ${COLOSSEUM_RELEASE_DAYS} days before the visit. Aim to book on that day. Check the exact release time and special admission days with the operator.`
        : `The official site does not say how early to book. We allow ${leadDays} days so that you have time to choose a day. It is our planning date, not a sell-out forecast or an official deadline.`
  const onSale = !release
    ? 'We have not verified an official release date for this ticket. Book once your visit date is open on the official site. A missing date does not mean that it is sold out.'
    : release.approximate
      ? `The operator says that tickets open in the middle of the previous month, so around ${formatPlanningDate(release.date)}. The 15th is an approximate reminder, not a confirmed release day.`
      : `Sales open on ${formatPlanningDate(release.date)} for a visit on ${formatPlanningDate(stayStartDate)}. This does not confirm that tickets are available.`

  return { onSale, originalTargetDate, release, targetDate, why }
}
