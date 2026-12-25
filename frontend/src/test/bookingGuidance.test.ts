import { describe, expect, it } from 'vitest'
import {
  bookingGuidance,
  needsRecheck,
  orderByBookingTarget,
  romeCalendarDate,
} from '../features/attractions/bookingGuidance'
import type { RomeBookingPriority } from '../shared/api/romeBookingPriorities'

function attraction(
  id: string,
  policy: RomeBookingPriority['officialEvidence']['policy'] = 'TICKET_REQUIRED_TIMING_UNKNOWN',
): RomeBookingPriority {
  return {
    attractionId: id,
    attractionName: id,
    priority:
      policy === 'TIMED_RESERVATION_REQUIRED'
        ? 'BOOK_FIRST'
        : policy === 'FREE_GENERAL_ENTRY'
          ? 'CAN_WAIT'
          : 'UNKNOWN',
    confidence: 'LOW',
    timing: 'CHECK_OFFICIAL_SOURCE',
    action: 'Read official guidance',
    explanation: 'Test evidence',
    officialEvidence: {
      sourceType: 'OFFICIAL_OPERATOR',
      policy,
      factualBasis: 'Test evidence',
      sourceUrl: 'https://example.com/source',
      bookingUrl: 'https://example.com/tickets',
      checkedOn: '2026-09-16',
    },
    ruleVersion: 'test',
    calculatedAt: '2026-09-16T10:00:00Z',
  }
}

const now = new Date('2026-09-16T10:00:00Z')
const colosseum = attraction(
  'colosseum-archaeological-park',
  'TIMED_RESERVATION_REQUIRED',
)

describe('official rule checks', () => {
  it.each([
    ['2026-12-15T10:00:00Z', false],
    ['2026-12-16T10:00:00Z', true],
  ])('asks for a recheck after ninety days: %s', (now, expected) => {
    expect(needsRecheck('2026-09-16', new Date(now))).toBe(expected)
  })
})

describe('date-aware booking targets', () => {
  it('waits for the official Colosseum release window for a far-future visit', () => {
    const plan = bookingGuidance(colosseum, '2030-06-20', now)
    expect(plan.release?.date).toBe('2030-05-21')
    expect(plan.targetDate).toBe('2030-05-21')
    expect(plan.summary).toBe('Sales from 21 May 2030')
    expect(plan.note).toContain('does not confirm current availability')
  })

  it.each([
    ['2026-10-17', '2026-09-17', 'Sales from 17 Sept 2026'],
    ['2026-10-16', '2026-09-16', 'Book by 16 Sept 2026'],
    ['2026-10-01', '2026-09-16', 'Book by 16 Sept 2026'],
    ['2026-09-16', '2026-09-16', 'Book by 16 Sept 2026'],
  ])(
    'handles the release boundary and never asks users to book in the past: %s',
    (visit, target, summary) => {
      const plan = bookingGuidance(colosseum, visit, now)
      expect(plan.targetDate).toBe(target)
      expect(plan.summary).toBe(summary)
      expect(plan.note).toContain('Book only after your visit date is released')
    },
  )

  it.each([
    ['vatican-museums-sistine-chapel', '2027-04-21'],
    ['pantheon', '2027-06-13'],
    ['castel-sant-angelo', '2027-06-13'],
    ['borghese-gallery', '2027-05-21'],
    ['domus-aurea', '2027-06-06'],
    ['capitoline-museums', '2027-06-17'],
  ])(
    'gives %s an explicit target that changes with travel dates',
    (id, target) => {
      const plan = bookingGuidance(attraction(id), '2027-06-20', now)
      expect(plan.targetDate).toBe(target)
      expect(plan.summary).toContain('Book by')
      expect(plan.note).toContain('not a measured demand prediction')
      expect(
        bookingGuidance(attraction(id), '2027-07-20', now).targetDate,
      ).not.toBe(target)
    },
  )

  it('keeps an unverified release date distinct from a purchase target', () => {
    const plan = bookingGuidance(
      attraction('vatican-museums-sistine-chapel'),
      '2027-06-20',
      now,
    )
    expect(plan.release).toBeUndefined()
    expect(plan.note).toContain(
      'An official release date has not been verified',
    )
    expect(plan.note).toContain('a missing date does not mean sold out')
  })

  it('uses the previous month for Pantheon, including across New Year', () => {
    const plan = bookingGuidance(attraction('pantheon'), '2027-01-03', now)
    expect(plan.release?.date).toBe('2026-12-15')
    expect(plan.release?.approximate).toBe(true)
    expect(plan.targetDate).toBe('2026-12-27')
    expect(plan.note).toContain('not a confirmed release day')
  })

  it('handles leap days as calendar days', () => {
    expect(bookingGuidance(colosseum, '2028-03-01', now).release?.date).toBe(
      '2028-01-31',
    )
  })

  it('uses Rome local dates across midnight and daylight saving changes', () => {
    expect(romeCalendarDate(new Date('2026-03-28T23:30:00Z'))).toBe(
      '2026-03-29',
    )
    expect(romeCalendarDate(new Date('2026-07-01T22:30:00Z'))).toBe(
      '2026-07-02',
    )
    expect(romeCalendarDate(new Date('2026-10-25T23:30:00Z'))).toBe(
      '2026-10-26',
    )
    expect(
      bookingGuidance(colosseum, '2026-04-28', new Date('2026-03-28T23:30:00Z'))
        .targetDate,
    ).toBe('2026-03-29')
  })

  it('preserves the original target when it has passed without claiming tickets are sold out', () => {
    const plan = bookingGuidance(attraction('pantheon'), '2026-09-20', now)
    expect(plan.originalTargetDate).toBe('2026-09-13')
    expect(plan.targetDate).toBe('2026-09-16')
    expect(plan.note).toContain('The original target was')
    expect(plan.note).toContain('This does not mean tickets are sold out')
  })

  it('does not invent a purchase deadline for free ordinary entry', () => {
    const plan = bookingGuidance(
      attraction('st-peters-basilica', 'FREE_GENERAL_ENTRY'),
      '2027-06-20',
      now,
    )
    expect(plan.targetDate).toBeUndefined()
    expect(plan.summary).toBe('Walk in')
  })

  it('asks for new dates instead of suggesting a booking after the visit', () => {
    const plan = bookingGuidance(colosseum, '2026-09-15', now)
    expect(plan.targetDate).toBeUndefined()
    expect(plan.summary).toBe('Check official source')
  })

  it('only returns one of the four standard booking target formats', () => {
    const plans = [
      bookingGuidance(colosseum, '2030-06-20', now),
      bookingGuidance(attraction('pantheon'), '2027-06-20', now),
      bookingGuidance(
        attraction('st-peters-basilica', 'FREE_GENERAL_ENTRY'),
        '2027-06-20',
        now,
      ),
      bookingGuidance(colosseum, '2026-09-15', now),
    ]

    for (const plan of plans) {
      expect(plan.summary).toMatch(
        /^(Book by \d{1,2} [A-Z][a-z]{2} \d{4}|Sales from \d{1,2} [A-Z][a-z]{2} \d{4}|Walk in|Check official source)$/,
      )
    }
  })
})

describe('booking order', () => {
  const order = (priorities: RomeBookingPriority[]) =>
    orderByBookingTarget(priorities).map((item) => item.attractionId)

  it('puts the earliest target first and walk-in attractions last', () => {
    expect(
      order([
        attraction('trevi-fountain', 'FREE_GENERAL_ENTRY'),
        attraction('capitoline-museums'),
        attraction('domus-aurea', 'TIMED_RESERVATION_REQUIRED'),
        colosseum,
        attraction('vatican-museums-sistine-chapel'),
      ]),
    ).toEqual([
      'vatican-museums-sistine-chapel',
      'colosseum-archaeological-park',
      'domus-aurea',
      'capitoline-museums',
      'trevi-fountain',
    ])
  })

  it('breaks equal targets by official priority, then keeps the source order', () => {
    expect(
      order([
        attraction('castel-sant-angelo'),
        attraction('pantheon'),
        attraction('unlisted-ticketed-site'),
        attraction('domus-aurea', 'TIMED_RESERVATION_REQUIRED'),
      ]),
    ).toEqual([
      'domus-aurea',
      'unlisted-ticketed-site',
      'castel-sant-angelo',
      'pantheon',
    ])
  })

  it('does not change the list it receives', () => {
    const priorities = [attraction('pantheon'), colosseum]
    orderByBookingTarget(priorities)
    expect(priorities[0].attractionId).toBe('pantheon')
  })
})
