import { useState } from 'react'
import type { BookingStep } from '../attractions/bookingTimeline'
import { bookingReminders, calendarFile } from './calendarReminders'

// Puts every booking date in the visitor's own calendar.
export function BookingReminders({
  stayStartDate,
  steps,
}: {
  stayStartDate: string
  steps: BookingStep[]
}) {
  const [downloadedFor, setDownloadedFor] = useState('')
  const reminders = bookingReminders(steps, stayStartDate)
  if (reminders.length === 0) return null

  function download() {
    const url = URL.createObjectURL(
      new Blob([calendarFile(reminders)], { type: 'text/calendar' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'rome-booking-reminders.ics'
    link.click()
    // Some browsers read the file only after the click has finished.
    setTimeout(() => URL.revokeObjectURL(url), 1_000)
    setDownloadedFor(stayStartDate)
  }

  return (
    <div className="reminders">
      <button
        className="button button-secondary"
        onClick={download}
        type="button"
      >
        Add dates to calendar
      </button>
      <p className="soft" role="status">
        {downloadedFor === stayStartDate
          ? `${reminders.length} ${reminders.length === 1 ? 'reminder' : 'reminders'} downloaded. Open the file to add them.`
          : ''}
      </p>
    </div>
  )
}
