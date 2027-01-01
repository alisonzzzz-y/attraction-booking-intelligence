import { useState, type FormEvent } from 'react'
import { formatStay } from '../attractions/bookingTimeline'
import { moveArrival, stayError, type Stay } from './stay'

// The dates of the stay, with a form that opens in place to change them.
export function ChangeDates({
  onChange,
  stay,
  today,
}: {
  onChange: (stay: Stay) => void
  stay: Stay
  today: string
}) {
  const [draft, setDraft] = useState<Stay>()
  const [error, setError] = useState('')

  function edit(next: Stay) {
    setDraft(next)
    setError('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    const problem = stayError(draft, today)
    setError(problem)
    if (problem) return
    setDraft(undefined)
    onChange(draft)
  }

  return (
    <div className="change-dates">
      <p>
        {formatStay(stay.stayStartDate, stay.stayEndDate)}
        <button
          aria-expanded={Boolean(draft)}
          className="link-button"
          onClick={() => {
            setDraft(draft ? undefined : stay)
            setError('')
          }}
          type="button"
        >
          {draft ? 'Cancel' : 'Change dates'}
        </button>
      </p>
      {draft ? (
        <form noValidate onSubmit={submit}>
          <label>
            Arrival date
            <input
              min={today}
              onChange={(event) => edit(moveArrival(draft, event.target.value))}
              type="date"
              value={draft.stayStartDate}
            />
          </label>
          <label>
            Departure date
            <input
              min={draft.stayStartDate || today}
              onChange={(event) =>
                edit({ ...draft, stayEndDate: event.target.value })
              }
              type="date"
              value={draft.stayEndDate}
            />
          </label>
          <button className="button" type="submit">
            Update
          </button>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  )
}
