import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatDayMonth } from '../attractions/bookingTimeline'
import { moveArrival, resultsPath, stayError, type Stay } from './stay'

// The two dates of a stay, asked for in one sentence.
export function StaySentenceForm({
  onChange,
  stay,
  today,
}: {
  onChange: (stay: Stay) => void
  stay: Stay
  today: string
}) {
  const { stayEndDate, stayStartDate } = stay
  const navigate = useNavigate()
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = stayError(stay, today)
    if (problem) {
      setError(problem)
      return
    }
    navigate(resultsPath(stay))
  }

  return (
    <form className="stay-form" noValidate onSubmit={submit}>
      <div>
        <p className="display">
          I arrive on{' '}
          <SentenceDate
            label="Arrival date"
            min={today}
            onChange={(date) => {
              onChange(moveArrival(stay, date))
              setError('')
            }}
            value={stayStartDate}
          />{' '}
          and leave on{' '}
          <SentenceDate
            label="Departure date"
            min={stayStartDate || today}
            onChange={(date) => {
              onChange({ stayEndDate: date, stayStartDate })
              setError('')
            }}
            value={stayEndDate}
          />
        </p>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <p>We cover ten attractions. Three need no booking.</p>
      </div>
      <button className="button button-on-blue" type="submit">
        See my booking dates
      </button>
    </form>
  )
}

// A date input that reads as part of the sentence. The browser's own date
// format appears only while someone types a date.
function SentenceDate({
  label,
  min,
  onChange,
  value,
}: {
  label: string
  min: string
  onChange: (date: string) => void
  value: string
}) {
  const [isTyping, setIsTyping] = useState(false)

  return (
    <span className="sentence-date" data-typing={isTyping}>
      <span aria-hidden="true">
        {value ? formatDayMonth(value, '') : 'a date'}
      </span>
      <input
        aria-label={label}
        min={min}
        onBlur={() => setIsTyping(false)}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker()
          } catch {
            // Without a picker the date can still be typed.
            setIsTyping(true)
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') setIsTyping(true)
        }}
        type="date"
        value={value}
      />
    </span>
  )
}
