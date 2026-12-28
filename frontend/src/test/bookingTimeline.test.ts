import { describe, expect, it } from 'vitest'
import {
  busiestClosureCopy,
  closedDaysCopy,
  visitDaysHeading,
} from '../features/attractions/openingDays'
import {
  bookingSteps,
  formatStay,
  stepNames,
  stripLayout,
  targetReason,
} from '../features/attractions/bookingTimeline'
import { mapPins } from '../features/attractions/mapPins'
import { nearestPins } from '../features/attractions/nearbyAttractions'
import { romeCatalogueIds } from '../features/attractions/romeAttractionOverviews'
import type { RomeBookingPriority } from '../shared/api/romeBookingPriorities'

const now = new Date('2026-12-27T10:00:00Z')

function priority(
  attractionId: string,
  attractionName: string,
  closedDuringStay: string[] = [],
): RomeBookingPriority {
  return {
    attractionId,
    attractionName,
    priority: attractionId === 'trevi-fountain' ? 'CAN_WAIT' : 'BOOK_FIRST',
    confidence: 'HIGH',
    timing: 'CHECK_OFFICIAL_SOURCE',
    action: 'Test',
    explanation: 'Test',
    officialEvidence: {
      sourceType: 'OFFICIAL_OPERATOR',
      policy:
        attractionId === 'trevi-fountain'
          ? 'FREE_GENERAL_ENTRY'
          : 'TIMED_RESERVATION_REQUIRED',
      factualBasis: 'Test',
      openingDays: {
        summary: 'Test',
        closedDuringStay,
        sourceUrl: 'https://example.com/hours',
        checkedOn: '2026-12-25',
      },
      sourceUrl: 'https://example.com/source',
      bookingUrl: 'https://example.com/tickets',
      checkedOn: '2026-12-25',
    },
    ruleVersion: 'test',
    calculatedAt: '2026-12-25T10:00:00Z',
  }
}

const vatican = priority(
  'vatican-museums-sistine-chapel',
  'Vatican Museums and Sistine Chapel',
)
const colosseum = priority(
  'colosseum-archaeological-park',
  'Colosseum, Roman Forum and Palatine Hill',
)
const borghese = priority('borghese-gallery', 'Borghese Gallery', [
  '2027-06-21',
])
const domus = priority('domus-aurea', 'Domus Aurea', [
  '2027-06-21',
  '2027-06-22',
  '2027-06-23',
])
const pantheon = priority('pantheon', 'Pantheon')
const trevi = priority('trevi-fountain', 'Trevi Fountain')
const all = [vatican, colosseum, borghese, domus, pantheon, trevi]

describe('bookingSteps', () => {
  it('groups attractions by date and fills every day until arrival', () => {
    const steps = bookingSteps(all, '2027-06-20', now)
    expect(steps.map(({ date, days }) => [date, days])).toEqual([
      ['2027-04-21', 30],
      ['2027-05-21', 16],
      ['2027-06-06', 7],
      ['2027-06-13', 7],
    ])
    expect(stepNames(steps[1])).toEqual([
      'Colosseum, on sale',
      'Borghese Gallery',
    ])
  })

  it('marks dates that have already passed', () => {
    const steps = bookingSteps(all, '2027-01-04', now)
    expect(steps[0]).toMatchObject({ date: '2026-12-27', isNow: true })
    expect(steps[0].bookings).toHaveLength(4)
    expect(targetReason(steps[0].bookings[0].guidance, '2027-01-04')).toBe(
      'Our date was 5 November. Check the official calendar now.',
    )
    expect(steps[1]).toMatchObject({ date: '2026-12-28', isNow: false })
  })

  it('has no dates for a stay that has started', () => {
    expect(bookingSteps(all, '2026-12-20', now)).toEqual([])
  })
})

describe('stripLayout', () => {
  it('never lets two labels in the same row share their space', () => {
    const start = Date.parse('2026-12-28')
    for (let offset = 0; offset < 400; offset += 1) {
      const stay = new Date(start + offset * 86_400_000)
        .toISOString()
        .slice(0, 10)
      const steps = bookingSteps(all, stay, now)
      const { labels, totalDays } = stripLayout(steps)
      if (totalDays === 0) continue
      labels.forEach((label, index) => {
        const next = labels.find(
          (other, otherIndex) => otherIndex > index && other.row >= label.row,
        )
        if (label.align === 'left' && next?.align === 'left') {
          // The next line starts far enough away for the date and names.
          expect((next.start - label.start) * 1310, stay).toBeGreaterThan(110)
        }
      })
      const tops = labels.map(({ top }) => top)
      expect(tops).toEqual([...tops].sort((a, b) => a - b))
    }
  })
})

describe('dates in words', () => {
  it('shortens a stay within one month', () => {
    expect(formatStay('2027-06-20', '2027-06-25')).toBe('20 to 25 June 2027')
    expect(formatStay('2027-06-28', '2027-07-02')).toBe(
      '28 June to 2 July 2027',
    )
    expect(formatStay('2026-12-30', '2027-01-02')).toBe(
      '30 December 2026 to 2 January 2027',
    )
    expect(formatStay('2027-06-20', '2027-06-20')).toBe('20 June 2027')
  })

  it('names one closed day and counts several', () => {
    expect(closedDaysCopy(borghese, '2027-06-20', '2027-06-25')).toBe(
      'Closed on Monday 21 June.',
    )
    expect(closedDaysCopy(domus, '2027-06-20', '2027-06-25')).toBe(
      'Closed on 3 of the 6 days of your stay.',
    )
    expect(closedDaysCopy(pantheon, '2027-06-20', '2027-06-25')).toBe('')
  })

  it('names the day to plan around first', () => {
    expect(busiestClosureCopy(all, ['2027-06-20', '2027-06-21'])).toBe(
      'Closed on Monday 21 June: Borghese Gallery and Domus Aurea.',
    )
    expect(busiestClosureCopy(all, ['2027-06-20'])).toBe(
      'No published closing day falls in your stay.',
    )
  })

  it.each([
    [[], 'Open on every day of your stay'],
    [['2027-06-20'], 'Go from Monday'],
    [['2027-06-21'], 'Closed on Monday'],
    [['2027-06-20', '2027-06-21', '2027-06-22'], 'Go on Wednesday'],
    [['2027-06-21', '2027-06-22'], 'Closed on Monday and Tuesday'],
    [
      ['2027-06-20', '2027-06-21', '2027-06-22', '2027-06-23'],
      'Closed on every day of your stay',
    ],
  ])('says when to go: %j', (closedDays, heading) => {
    const days = ['2027-06-20', '2027-06-21', '2027-06-22', '2027-06-23']
    expect(visitDaysHeading(days, closedDays)).toBe(heading)
  })
})

describe('nearestPins', () => {
  it('finds the closest attractions first', () => {
    const near = nearestPins(
      mapPins(romeCatalogueIds, new Map()),
      'vatican-museums-sistine-chapel',
    )
    expect(near.map(({ pin }) => pin.name)).toEqual([
      "St. Peter's Basilica",
      "Castel Sant'Angelo",
    ])
    expect(near[0].distance).toBeCloseTo(0.5, 1)
  })
})
