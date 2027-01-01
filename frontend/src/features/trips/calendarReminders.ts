import { formatPlanningDate } from '../attractions/bookingGuidance'
import { romeAttractionOverview } from '../attractions/romeAttractionOverviews'
import {
  isOfficialSaleDate,
  type BookingStep,
} from '../attractions/bookingTimeline'

export type BookingReminder = {
  attractionId: string
  date: string
  description: string
  title: string
  uid: string
  url: string
}

export function bookingReminders(
  steps: BookingStep[],
  stayStartDate: string,
): BookingReminder[] {
  return steps.flatMap(({ bookings, date }) =>
    bookings.map(({ guidance, priority }) => ({
      attractionId: priority.attractionId,
      date,
      description: [
        `For a first possible visit on ${formatPlanningDate(stayStartDate)}.`,
        isOfficialSaleDate(guidance)
          ? 'Official sales are due to open on this date.'
          : 'This is a planning target, not an official deadline.',
        'Check the official website for tickets and current rules.',
      ].join(' '),
      title: `Book ${priority.attractionName}`,
      // The same trip keeps the same ID, so a second import can replace the
      // first one instead of adding a copy.
      uid: `${priority.attractionId}-${stayStartDate}@attraction-booking-intelligence`,
      url:
        priority.officialEvidence?.bookingUrl ??
        romeAttractionOverview(priority.attractionId)!.sourceUrl,
    })),
  )
}

// Follows RFC 5545: escaped text, CRLF line ends and lines of up to 75 bytes.
export function calendarFile(reminders: BookingReminder[], now = new Date()) {
  const createdAt = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Attraction Booking Intelligence//Booking reminders//EN',
    ...reminders.flatMap((reminder) => [
      'BEGIN:VEVENT',
      `UID:${reminder.uid}`,
      `DTSTAMP:${createdAt}`,
      `DTSTART;VALUE=DATE:${reminder.date.replaceAll('-', '')}`,
      `SUMMARY:${escapeText(reminder.title)}`,
      `DESCRIPTION:${escapeText(reminder.description)}`,
      `URL:${reminder.url}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(reminder.title)}`,
      // Nine in the morning on the day itself.
      'TRIGGER:PT9H',
      'END:VALARM',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ]
  return lines.map(foldLine).join('\r\n') + '\r\n'
}

function escapeText(text: string) {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')
}

function foldLine(line: string) {
  const encoder = new TextEncoder()
  const parts = ['']
  let bytes = 0
  for (const character of line) {
    const size = encoder.encode(character).length
    if (bytes + size > 75) {
      parts.push('')
      // The space that starts a continued line counts too.
      bytes = 1
    }
    parts[parts.length - 1] += character
    bytes += size
  }
  return parts.join('\r\n ')
}
