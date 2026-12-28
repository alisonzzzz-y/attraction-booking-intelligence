import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import {
  fetchItineraryDraft,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_CHAT_MESSAGES,
  type ItineraryDraft,
} from '../../shared/api/romeItinerary'
import { SlowServerNotice } from '../../shared/SlowServerNotice'
import { stayDays } from '../attractions/bookingTimeline'
import { fromResults } from '../attractions/detailLink'
import { busiestClosureCopy } from '../attractions/openingDays'
import { OpeningDaysTable } from './OpeningDaysTable'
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
  month: 'long',
  timeZone: 'UTC',
  weekday: 'long',
})

export function DayPlanner({
  attractionName,
  datesAreFixed,
  detailTo,
  onUse,
  priorities,
  selectedAttractionIds,
  stayEndDate,
  stayStartDate,
}: {
  attractionName: (attractionId: string) => string
  datesAreFixed: boolean
  detailTo: (attractionId: string) => string
  onUse: (attractionIds: string[]) => void
  priorities: RomeBookingPriority[]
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
      <section aria-labelledby="day-plan-title" className="day-plan">
        <div>
          <h2 id="day-plan-title">Which days work</h2>
          <p>Choose exact dates to arrange these attractions by day.</p>
        </div>
      </section>
    )
  }

  const days = stayDays(stayStartDate, stayEndDate)

  function sendMessage(event: FormEvent) {
    event.preventDefault()
    const text = message.trim()
    if (text) drafting.mutate([...messages, text])
  }

  const unsupported = draft && unsupportedCopy[draft.unsupportedRequest]

  return (
    <section aria-labelledby="day-plan-title" className="day-plan">
      <div>
        <h2 id="day-plan-title">Which days work</h2>
        <p>{busiestClosureCopy(priorities, days)}</p>
        <p>
          We can arrange{' '}
          {selectedAttractionIds.length > 0
            ? 'your saved attractions'
            : 'the ten attractions'}{' '}
          by day around the closing days. A draft does not change your trip.
        </p>
        <fieldset className="choice-row" disabled={drafting.isPending}>
          <legend className="visually-hidden">Attractions per day</legend>
          {[1, 2, 3].map((count) => (
            <label key={count}>
              <input
                checked={stopsPerDay === count}
                name="stopsPerDay"
                onChange={() => setStopsPerDay(count)}
                type="radio"
                value={count}
              />
              {count === 3 ? 'Up to 3' : `${count} a day`}
            </label>
          ))}
        </fieldset>
        <button
          className="button button-on-green"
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
        <p className="day-plan-note">
          Published opening days, not ticket availability.
          <span className="day-dash-note"> A dash means closed.</span>
        </p>
      </div>

      <OpeningDaysTable days={days} priorities={priorities} />

      {drafting.isPending ? (
        <div className="day-draft" role="status">
          <SlowServerNotice />
        </div>
      ) : null}
      {drafting.isError ? (
        <p className="day-draft" role="alert">
          The day plan could not be drafted. Your trip has not changed. Please
          try again.
        </p>
      ) : null}

      {draft ? (
        <div className="day-draft">
          <h3>Your draft</h3>
          <p>
            {draft.source === 'MODEL'
              ? 'Arranged by AI, then checked against published closing days.'
              : 'Arranged by our rules, without AI.'}
          </p>
          <ol className="day-draft-days">
            {draft.days.map((day) => (
              <li key={day.date}>
                <h4>{dayFormat.format(new Date(day.date))}</h4>
                <ul>
                  {day.stops.map((stop) => (
                    <li key={stop.attractionId}>
                      <Link
                        state={fromResults}
                        to={detailTo(stop.attractionId)}
                      >
                        {attractionName(stop.attractionId)}
                      </Link>{' '}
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
              <form className="day-chat" onSubmit={sendMessage}>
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
                  className="button button-on-green"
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

          <div className="day-draft-actions">
            <button
              className="button button-on-green"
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
        </div>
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
