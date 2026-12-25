import { useState } from 'react'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import { bookingReminders, calendarFile } from './calendarReminders'

export function BookingReminders({
  priorities,
  selectedAttractionIds,
  stayStartDate,
}: {
  priorities: RomeBookingPriority[]
  selectedAttractionIds: string[]
  stayStartDate: string
}) {
  const [downloaded, setDownloaded] = useState('')
  const hasSelection = selectedAttractionIds.length > 0
  const reminders = bookingReminders(
    hasSelection
      ? priorities.filter((priority) =>
          selectedAttractionIds.includes(priority.attractionId),
        )
      : priorities,
    stayStartDate,
  )
  const contents = reminders.map((reminder) => reminder.uid).join()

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
    setDownloaded(contents)
  }

  return (
    <section
      aria-label="Booking reminders"
      className="result-state day-planner"
    >
      <strong>Booking reminders</strong>
      {reminders.length === 0 ? (
        <p>
          {hasSelection
            ? 'Your selected attractions have no booking date to remember.'
            : 'There is no booking date to remember for these travel dates.'}
        </p>
      ) : (
        <>
          <p>
            Save the booking dates for{' '}
            {hasSelection
              ? 'your selected attractions'
              : 'every attraction that needs a ticket'}{' '}
            to your calendar. The file is made in your browser, and we do not
            send emails.
          </p>
          <div className="day-planner-controls">
            <button className="button" onClick={download} type="button">
              Download calendar file
            </button>
            <span role="status">
              {downloaded === contents
                ? `${reminders.length} ${reminders.length === 1 ? 'reminder' : 'reminders'} downloaded. Open the file to add them. If your travel dates change, delete the old reminders.`
                : ''}
            </span>
          </div>
        </>
      )}
    </section>
  )
}
