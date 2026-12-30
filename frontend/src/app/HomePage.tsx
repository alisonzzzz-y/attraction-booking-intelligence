import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  formatPlanningDate,
  romeCalendarDate,
} from '../features/attractions/bookingGuidance'
import { BookingExplanation } from '../features/attractions/BookingExplanation'
import { BookingStrip } from '../features/attractions/BookingStrip'
import {
  formatStay,
  isOfficialSaleDate,
  numberWord,
} from '../features/attractions/bookingTimeline'
import { exampleStay, stepsForStay } from '../features/attractions/exampleStay'
import { listNames } from '../features/attractions/openingDays'
import { PhotoCredit } from '../features/attractions/PhotoCredit'
import {
  romeAttractionOverview,
  shortAttractionName,
} from '../features/attractions/romeAttractionOverviews'
import { localPhotosForAttraction } from '../features/attractions/romeLocalPhotos'
import { StaySentenceForm } from '../features/trips/StaySentenceForm'
import { exactStayError } from '../features/trips/tripDates'
import { useDocumentTitle } from '../shared/useDocumentTitle'

// When we last read each official page. Keep it in step with
// RomeOfficialBookingEvidenceRepository.java.
const officialChecks = [
  { attractionIds: ['vatican-museums-sistine-chapel'], on: '2026-12-25' },
  { attractionIds: ['st-peters-basilica'], on: '2026-12-25' },
  { attractionIds: ['capitoline-museums'], on: '2026-12-25' },
  { attractionIds: ['baths-of-caracalla'], on: '2026-12-25' },
  { attractionIds: ['trevi-fountain'], on: '2026-12-25' },
  {
    attractionIds: ['colosseum-archaeological-park', 'domus-aurea'],
    on: '2026-12-22',
  },
  { attractionIds: ['castel-sant-angelo'], on: '2026-12-18' },
  { attractionIds: ['borghese-gallery'], on: '2026-11-24' },
  { attractionIds: ['pantheon'], on: '2026-10-29' },
]

const [castelPhoto] = localPhotosForAttraction('castel-sant-angelo')
const [treviPhoto] = localPhotosForAttraction('trevi-fountain')

export function HomePage({
  today = romeCalendarDate(new Date()),
}: {
  today?: string
}) {
  useDocumentTitle('Know what to book first in Rome')
  const [stay, setStay] = useState(() => exampleStay(today))
  // The photos follow the sentence, except while its dates make no stay.
  const { stayEndDate, stayStartDate } = exactStayError(
    stay.stayStartDate,
    stay.stayEndDate,
    today,
  )
    ? exampleStay(today)
    : stay
  const steps = stepsForStay(stayStartDate, today)
  const bookings = steps.flatMap((step) => step.bookings)

  return (
    <div className="home">
      <header className="home-hero">
        <figure>
          <picture>
            {/* The left three quarters, which is all that a phone shows. */}
            <source
              media="(max-width: 480px)"
              srcSet="/images/rome/castel-sant-angelo-phone.webp"
            />
            <source
              media="(max-width: 700px)"
              srcSet="/images/rome/castel-sant-angelo-1600.webp"
            />
            <img
              alt={castelPhoto.alt}
              fetchPriority="high"
              sizes="100vw"
              src="/images/rome/castel-sant-angelo-1600.webp"
              srcSet="/images/rome/castel-sant-angelo-1600.webp 1600w, /images/rome/castel-sant-angelo-2560.webp 2560w"
            />
          </picture>
          <figcaption>
            <PhotoCredit photo={castelPhoto} />
          </figcaption>
        </figure>
        <h1>Know what to book first in Rome</h1>
      </header>

      <StaySentenceForm onChange={setStay} stay={stay} today={today} />

      <section aria-labelledby="order-title" className="home-order">
        <div className="page-section">
          <h2 id="order-title">
            {numberWord(bookings.length)} bookings before Rome
          </h2>
          <p className="soft">
            For a stay from {formatStay(stayStartDate, stayEndDate)}. Change the
            dates above to see your own.
          </p>
        </div>
        <BookingStrip stayStartDate={stayStartDate} steps={steps}>
          <p>
            Each photo is sized by the days until the next booking. The dates
            are our planning estimates
            {bookings.some(({ guidance }) => isOfficialSaleDate(guidance))
              ? ', except the Colosseum, which follows its official sale date'
              : ''}
            . We do not check ticket availability.
          </p>
          <BookingExplanation
            bookingIds={bookings.map(({ priority }) => priority.attractionId)}
            stayEndDate={stayEndDate}
            stayStartDate={stayStartDate}
          />
        </BookingStrip>
      </section>

      <section
        aria-labelledby="checked-title"
        className="page-section home-checks"
      >
        <div>
          <h2 id="checked-title">Checked against the official page</h2>
          <p className="soft">
            Every rule links to the site that runs the attraction, with the date
            we checked it.
          </p>
          <p className="soft">
            When a site does not say how early to book, we tell you and mark the
            date as our estimate. We do not show live prices or ticket
            availability.
          </p>
          <p>
            <Link to="/methodology">Read how we check</Link>
          </p>
        </div>
        <ul>
          {officialChecks.map(({ attractionIds, on }) => {
            const { sourceUrl } = romeAttractionOverview(attractionIds[0])!
            return (
              <li key={attractionIds[0]}>
                <h3>
                  {listNames(
                    attractionIds.map((id) =>
                      shortAttractionName(id, romeAttractionOverview(id)!.name),
                    ),
                  )}
                </h3>
                <span>Checked {formatPlanningDate(on)}</span>
                <a href={sourceUrl} rel="noreferrer" target="_blank">
                  {new URL(sourceUrl).hostname.replace('www.', '')}
                </a>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="keep-title" className="home-keep">
        <figure>
          <img alt={treviPhoto.alt} loading="lazy" src={treviPhoto.src} />
          <figcaption>
            <PhotoCredit photo={treviPhoto} />
          </figcaption>
        </figure>
        <div>
          <h2 id="keep-title">
            Draft your days, save the dates and keep your trip without an
            account
          </h2>
          <p className="soft">Reopen it any time from its own link.</p>
          <Link className="button" to="/plan">
            Choose your dates
          </Link>
        </div>
      </section>
    </div>
  )
}
