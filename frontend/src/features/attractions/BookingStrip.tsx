import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  formatDayMonth,
  stepNames,
  stripLayout,
  type BookingStep,
} from './bookingTimeline'
import {
  localPhotosForAttraction,
  type LocalAttractionPhoto,
} from './romeLocalPhotos'

// Narrow slices need a different part of the photo, or another photo.
const stripPhotos: Record<string, { index?: number; position: string }> = {
  'capitoline-museums': { index: 1, position: '97% 79%' },
  'castel-sant-angelo': { position: '14% 50%' },
  'colosseum-archaeological-park': { position: '92% 45%' },
  'domus-aurea': { position: '62% 50%' },
  pantheon: { position: '88% 50%' },
  'vatican-museums-sistine-chapel': { position: '67% 50%' },
}

function stripPhoto(attractionId: string) {
  const { index = 0, position } = stripPhotos[attractionId] ?? {
    position: '50% 50%',
  }
  const photo = localPhotosForAttraction(attractionId)[index]
  return photo ? { photo, position } : undefined
}

// The photos show how long each booking can wait: one share of the width, or of
// the height on a phone, for every day until the next booking date.
export function BookingStrip({
  children,
  highlightedAttractionId,
  stayStartDate,
  steps,
}: {
  children?: ReactNode
  highlightedAttractionId?: string
  stayStartDate: string
  steps: BookingStep[]
}) {
  const { labels, rowHeights, totalDays } = stripLayout(steps)
  if (totalDays === 0) return null

  const photos = steps.map((step) =>
    step.bookings.flatMap(
      ({ priority }) => stripPhoto(priority.attractionId) ?? [],
    ),
  )
  const lastRow = Math.max(...labels.map(({ row }) => row))
  const lastRowOnTheLeft = Math.max(
    ...labels.map(({ row, start }) => (start < 0.5 ? row : 0)),
  )

  return (
    <div
      className={`booking-strip${highlightedAttractionId ? ' booking-strip-small' : ''}`}
      style={
        {
          '--columns': steps.map((step) => `${step.days}fr`).join(' '),
          '--rows': rowHeights.map((height) => `${height}px`).join(' '),
          '--label-rows': lastRow + 1,
          '--notes-row': lastRowOnTheLeft + 1,
        } as CSSProperties
      }
    >
      <div aria-hidden="true" className="strip-photos">
        {steps.map((step, index) => {
          const isDimmed =
            highlightedAttractionId &&
            !step.bookings.some(
              ({ priority }) =>
                priority.attractionId === highlightedAttractionId,
            )
          const widthPerPhoto =
            ((step.days / totalDays) * 1310) / photos[index].length
          return (
            <div
              className={`strip-step${isDimmed ? ' strip-step-dimmed' : ''}${widthPerPhoto > 180 ? ' strip-step-wide' : ''}`}
              key={step.date}
              style={{ '--photos': photos[index].length } as CSSProperties}
            >
              {photos[index].map(({ photo, position }) => (
                <img
                  alt=""
                  // On the home page the opening photo loads first.
                  fetchPriority="low"
                  key={photo.src}
                  loading="lazy"
                  src={photo.src}
                  style={{ objectPosition: position }}
                />
              ))}
            </div>
          )
        })}
        <div className="strip-arrival">
          <span>You arrive</span>
          <span className="display">{formatDayMonth(stayStartDate)}</span>
        </div>
      </div>

      {highlightedAttractionId ? null : (
        <div className="strip-text">
          <ol className="strip-labels">
            {steps.map((step, index) => (
              <li
                className={`strip-label strip-label-${labels[index].align}`}
                key={step.date}
                style={
                  {
                    '--row': labels[index].row,
                    '--start': labels[index].start,
                    '--top': `${labels[index].top}px`,
                    '--width': labels[index].width,
                  } as CSSProperties
                }
              >
                <span className="display">
                  {step.isNow
                    ? 'Book now'
                    : `${index === 0 ? 'Book by ' : ''}${formatDayMonth(step.date)}`}
                </span>
                <span>{stepNames(step).join(', ')}</span>
              </li>
            ))}
          </ol>
          <div className="strip-notes">
            {children}
            <StripCredits photos={photos.flat().map(({ photo }) => photo)} />
          </div>
        </div>
      )}
    </div>
  )
}

function StripCredits({ photos }: { photos: LocalAttractionPhoto[] }) {
  const authorsByLicense = new Map<string, Set<string>>()
  for (const { author, license } of photos) {
    const authors = authorsByLicense.get(license) ?? new Set()
    authorsByLicense.set(license, authors.add(author))
  }
  return (
    <p className="photo-credit">
      Photos:{' '}
      {[...authorsByLicense]
        .map(([license, authors]) => `${[...authors].join(', ')}, ${license}`)
        .join('. ')}
      . <Link to="/photo-credits">All sources</Link>
    </p>
  )
}
