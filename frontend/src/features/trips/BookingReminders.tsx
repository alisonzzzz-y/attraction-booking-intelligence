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
      aria-labelledby="reminders-title"
      className="page-section reminders"
    >
      <div>
        <h2 id="reminders-title">Keep the dates close</h2>
        <p className="soft">
          {reminders.length > 0
            ? `Add the booking dates for ${
                hasSelection
                  ? 'your saved attractions'
                  : 'every attraction that needs a ticket'
              } to your calendar. The file is made in your browser.`
            : hasSelection
              ? 'Your saved attractions have no booking date to remember.'
              : 'There is no booking date to remember for these travel dates.'}
        </p>
        <p role="status">
          {downloaded && downloaded === contents
            ? `${reminders.length} ${reminders.length === 1 ? 'reminder' : 'reminders'} downloaded. Open the file to add them. If your travel dates change, delete the old reminders.`
            : ''}
        </p>
      </div>
      {reminders.length > 0 ? (
        <button className="button" onClick={download} type="button">
          Download calendar file
        </button>
      ) : null}
    </section>
  )
}
