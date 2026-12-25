import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BookingReminders } from '../features/trips/BookingReminders'
import {
  bookingReminders,
  calendarFile,
} from '../features/trips/calendarReminders'
import type { RomeBookingPriority } from '../shared/api/romeBookingPriorities'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function priority(
  id: string,
  name: string,
  level: RomeBookingPriority['priority'] = 'BOOK_FIRST',
): RomeBookingPriority {
  return {
    attractionId: id,
    attractionName: name,
    priority: level,
    confidence: 'HIGH',
    timing: 'CHECK_OFFICIAL_SOURCE',
    action: 'Test',
    explanation: 'Test',
    officialEvidence: {
      sourceType: 'OFFICIAL_OPERATOR',
      policy:
        level === 'CAN_WAIT'
          ? 'FREE_GENERAL_ENTRY'
          : 'TIMED_RESERVATION_REQUIRED',
      factualBasis: 'Test',
      sourceUrl: 'https://example.com/source',
      bookingUrl: 'https://example.com/tickets',
      checkedOn: '2026-12-25',
    },
    ruleVersion: 'test',
    calculatedAt: '2026-12-25T10:00:00Z',
  }
}

const now = new Date('2026-12-25T10:00:00Z')
const colosseum = priority(
  'colosseum-archaeological-park',
  'Colosseum, Roman Forum and Palatine Hill',
)
const borghese = priority('borghese-gallery', 'Borghese Gallery')
const trevi = priority('trevi-fountain', 'Trevi Fountain', 'CAN_WAIT')

describe('bookingReminders', () => {
  it('uses the booking target dates and leaves out walk-in attractions', () => {
    const reminders = bookingReminders(
      [colosseum, borghese, trevi],
      '2027-06-20',
      now,
    )
    expect(
      reminders.map(({ attractionId, date }) => [attractionId, date]),
    ).toEqual([
      ['colosseum-archaeological-park', '2027-05-21'],
      ['borghese-gallery', '2027-05-21'],
    ])
    expect(reminders[0].description).toContain('Official sales are due to open')
    expect(reminders[1].description).toContain('not an official deadline')
  })

  it('has nothing to remember for a stay in the past', () => {
    expect(bookingReminders([colosseum], '2026-12-01', now)).toEqual([])
  })
})

describe('calendarFile', () => {
  const file = calendarFile(
    bookingReminders([colosseum, borghese], '2027-06-20', now),
    now,
  )

  it('writes one all-day event with an alert for each reminder', () => {
    const unfolded = file.replaceAll('\r\n ', '')
    expect(unfolded.match(/BEGIN:VEVENT/g)).toHaveLength(2)
    expect(unfolded).toContain('DTSTART;VALUE=DATE:20270521\r\n')
    expect(unfolded).toContain('DTSTAMP:20261225T100000Z\r\n')
    expect(unfolded).toContain(
      'SUMMARY:Book Colosseum\\, Roman Forum and Palatine Hill\r\n',
    )
    expect(unfolded).toContain('TRIGGER:PT9H\r\n')
    expect(unfolded).toContain('URL:https://example.com/tickets\r\n')
  })

  it('keeps every line within the length the calendar format allows', () => {
    const lines = file.split('\r\n')
    expect(lines.at(-1)).toBe('')
    expect(file.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/)
    for (const line of lines) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    }
  })
})

describe('BookingReminders', () => {
  it('downloads reminders for the selected attractions only', async () => {
    const files: Blob[] = []
    vi.stubGlobal(
      'URL',
      Object.assign(URL, {
        createObjectURL: (file: Blob) => {
          files.push(file)
          return 'blob:test'
        },
        revokeObjectURL: () => undefined,
      }),
    )
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)

    render(
      <BookingReminders
        priorities={[colosseum, borghese, trevi]}
        selectedAttractionIds={['borghese-gallery', 'trevi-fountain']}
        stayStartDate="2099-06-20"
      />,
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Download calendar file' }),
    )

    expect(click).toHaveBeenCalledOnce()
    expect(screen.getByRole('status')).toHaveTextContent(
      '1 reminder downloaded.',
    )
    const text = await files[0].text()
    expect(text).toContain('Book Borghese Gallery')
    expect(text).not.toContain('Colosseum')
  })

  it('says when the selection needs no booking', () => {
    render(
      <BookingReminders
        priorities={[colosseum, trevi]}
        selectedAttractionIds={['trevi-fountain']}
        stayStartDate="2099-06-20"
      />,
    )
    expect(
      screen.getByText(
        'Your selected attractions have no booking date to remember.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
