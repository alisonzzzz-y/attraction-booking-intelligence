import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatDayMonth, stayDays } from '../attractions/bookingTimeline'
import { exactStayError } from './tripDates'

export type Stay = { stayEndDate: string; stayStartDate: string }

// The two dates of a stay, asked for in one sentence.
export function StaySentenceForm({
  onChange,
  stay: { stayEndDate, stayStartDate },
  today,
}: {
  onChange: (stay: Stay) => void
  stay: Stay
  today: string
}) {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  function changeStart(date: string) {
    let endDate = stayEndDate
    // A later arrival keeps the length of the stay.
    if (date && stayStartDate && stayEndDate && stayEndDate < date) {
      const nights = stayDays(stayStartDate, stayEndDate).length - 1
      const end = new Date(`${date}T00:00:00Z`)
      end.setUTCDate(end.getUTCDate() + Math.max(nights, 0))
      endDate = end.toISOString().slice(0, 10)
    }
    onChange({ stayEndDate: endDate, stayStartDate: date })
    setError('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = exactStayError(stayStartDate, stayEndDate, today)
    if (problem) {
      setError(problem)
      return
    }
    const query = new URLSearchParams({
      city: 'rome',
      stayStartDate,
      stayEndDate,
    })
    navigate(`/results?${query}`)
  }

  return (
    <form className="stay-form" noValidate onSubmit={submit}>
      <div>
        <p className="display">
          I arrive on{' '}
          <SentenceDate
            label="Arrival date"
            min={today}
            onChange={changeStart}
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
        <p>
          We cover ten attractions. Three need no booking.{' '}
          <Link to="/plan?dateMode=flexible">My dates are flexible</Link>
        </p>
      </div>
      <button className="button button-on-green" type="submit">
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
