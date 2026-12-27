import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import {
  fetchItineraryDraft,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_CHAT_MESSAGES,
  type ItineraryDraft,
} from '../../shared/api/romeItinerary'
import { SlowServerNotice } from '../../shared/SlowServerNotice'
import { walkingRouteUrl } from './walkingRoute'

const leftOutCopy = {
  CLOSED_DURING_STAY: 'closed on every day of your stay',
  NO_SPACE: 'no space left on an open day',
  NOT_CHOSEN: 'not part of this draft',
}

// The model only returns a code. Every sentence on the page is written here.
const unsupportedCopy = {
  NONE: undefined,
  PRICE_OR_AVAILABILITY:
    'This planner cannot tell you prices or ticket availability. Please check the official website.',
  OUTSIDE_CATALOGUE:
    'This planner only covers the ten Rome attractions on this page.',
  BOOKING_OR_SAVING:
    'This planner cannot book tickets or save your trip. You decide what to use and save.',
  OTHER: 'Part of your request is outside what a day plan can cover.',
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
  weekday: 'short',
  year: 'numeric',
})

export function DayPlanner({
  attractionName,
  datesAreFixed,
  onOpenDetails,
  onUse,
  selectedAttractionIds,
  stayEndDate,
  stayStartDate,
}: {
  attractionName: (attractionId: string) => string
  datesAreFixed: boolean
  onOpenDetails: (attractionId: string) => void
  onUse: (attractionIds: string[]) => void
  selectedAttractionIds: string[]
  stayEndDate: string
  stayStartDate: string
}) {
  const [stopsPerDay, setStopsPerDay] = useState(2)
  const [draft, setDraft] = useState<ItineraryDraft>()
  const [messages, setMessages] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [chatFailed, setChatFailed] = useState(false)

  const drafting = useMutation({
    mutationFn: (nextMessages: string[]) =>
      fetchItineraryDraft({
        stayStartDate,
        stayEndDate,
        stopsPerDay,
        selectedAttractionIds,
        messages: nextMessages,
        currentDays:
          nextMessages.length > 0 && draft ? planDays(draft, stopsPerDay) : [],
      }),
    onSuccess: (result, sentMessages) => {
      // A failed chat returns the rule-based plan. Keep what the traveller has.
      if (result.chatStatus === 'UNAVAILABLE' && draft) {
        setChatFailed(true)
        return
      }
      setChatFailed(false)
      setDraft(result)
      setMessages(sentMessages)
      setMessage('')
    },
  })

  if (!datesAreFixed) {
    return (
      <section aria-label="Day plan" className="result-state day-planner">
        <strong>Day plan</strong>
        <p>Choose exact dates to arrange these attractions by day.</p>
      </section>
    )
  }

  function sendMessage(event: FormEvent) {
    event.preventDefault()
    const text = message.trim()
    if (text) drafting.mutate([...messages, text])
  }

  const unsupported = draft && unsupportedCopy[draft.unsupportedRequest]

  return (
    <section aria-label="Day plan" className="result-state day-planner">
      <strong>Day plan</strong>
      <p>
        Arrange {selectedAttractionIds.length > 0 ? 'your selected' : 'the ten'}{' '}
        attractions by day, avoiding their published closing days. A draft does
        not change your trip.
      </p>
      <div className="day-planner-controls">
        <label>
          Attractions per day{' '}
          <select
            disabled={drafting.isPending}
            onChange={(event) => setStopsPerDay(Number(event.target.value))}
            value={stopsPerDay}
          >
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>Up to 3</option>
          </select>
        </label>
        <button
          className="button"
          disabled={drafting.isPending}
          onClick={() => drafting.mutate([])}
          type="button"
        >
          {drafting.isPending
            ? 'Drafting...'
            : draft
              ? 'Start a new draft'
              : 'Draft a day plan'}
        </button>
      </div>

      {drafting.isPending ? <SlowServerNotice /> : null}
      {drafting.isError ? (
        <p role="alert">
          The day plan could not be drafted. Your trip has not changed. Please
          try again.
        </p>
      ) : null}

      {draft ? (
        <>
          <p>
            {draft.source === 'MODEL'
              ? 'Arranged by AI, then checked against published closing days.'
              : 'Arranged by our rules, without AI.'}
          </p>
          <ol className="day-planner-days">
            {draft.days.map((day) => (
              <li key={day.date}>
                <strong>{dayFormat.format(new Date(day.date))}</strong>
                <ul>
                  {day.stops.map((stop) => (
                    <li key={stop.attractionId}>
                      <button
                        aria-label={`View evidence for ${attractionName(stop.attractionId)}`}
                        onClick={() => onOpenDetails(stop.attractionId)}
                        type="button"
                      >
                        {attractionName(stop.attractionId)}
                      </button>{' '}
                      <small>{stop.area}</small>
                    </li>
                  ))}
                </ul>
                <WalkingRoute stops={day.stops} />
              </li>
            ))}
          </ol>
          {draft.leftOut.length > 0 ? (
            <p>
              Not included:{' '}
              {draft.leftOut
                .map(
                  (item) =>
                    `${attractionName(item.attractionId)} (${leftOutCopy[item.reason]})`,
                )
                .join('; ')}
              .
            </p>
          ) : null}
          {unsupported ? <p>{unsupported}</p> : null}
          <p>
            This draft does not check tickets, opening hours, visit length or
            travel time. Confirm each visit on the official website.
          </p>

          {draft.chatAvailable ? (
            messages.length < MAX_CHAT_MESSAGES ? (
              <form className="day-planner-chat" onSubmit={sendMessage}>
                <label htmlFor="day-planner-message">Ask for changes</label>
                <textarea
                  disabled={drafting.isPending}
                  id="day-planner-message"
                  maxLength={MAX_CHAT_MESSAGE_LENGTH}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="For example: keep Friday free"
                  rows={2}
                  value={message}
                />
                <p>
                  Your messages are sent to OpenAI to arrange the plan, and we
                  do not store them. Do not include personal information.
                </p>
                <button
                  className="button"
                  disabled={drafting.isPending || !message.trim()}
                  type="submit"
                >
                  Send
                </button>
              </form>
            ) : (
              <p>
                You have reached the limit for this draft. Start a new draft to
                ask for more changes.
              </p>
            )
          ) : null}
          {chatFailed ? (
            <p role="alert">
              The AI planner could not give a valid plan. The draft above has
              not changed.
            </p>
          ) : null}

          <div className="day-planner-controls">
            <button
              className="button"
              disabled={drafting.isPending || draft.days.length === 0}
              onClick={() =>
                onUse(
                  draft.days.flatMap((day) =>
                    day.stops.map((stop) => stop.attractionId),
                  ),
                )
              }
              type="button"
            >
              Use these attractions
            </button>
            <span>
              Replaces your current selection. The day order is not saved.
            </span>
          </div>
        </>
      ) : null}
    </section>
  )
}

function WalkingRoute({
  stops,
}: {
  stops: ItineraryDraft['days'][number]['stops']
}) {
  const url = walkingRouteUrl(stops.map((stop) => stop.attractionId))
  return url ? (
    <a href={url} rel="noreferrer" target="_blank">
      Walking route in Google Maps
    </a>
  ) : null
}

// A plan made for a larger daily limit is no longer valid input.
function planDays(draft: ItineraryDraft, stopsPerDay: number) {
  const days = draft.days.map((day) => ({
    date: day.date,
    attractionIds: day.stops.map((stop) => stop.attractionId),
  }))
  return days.every((day) => day.attractionIds.length <= stopsPerDay)
    ? days
    : []
}
