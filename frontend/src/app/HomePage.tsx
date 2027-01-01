import { useState } from 'react'
import { Link } from 'react-router-dom'
import { romeCalendarDate } from '../features/attractions/bookingGuidance'
import { BookingStrip } from '../features/attractions/BookingStrip'
import {
  formatStay,
  isOfficialSaleDate,
  numberWord,
} from '../features/attractions/bookingTimeline'
import { exampleStay, stepsForStay } from '../features/attractions/exampleStay'
import { PhotoCredit } from '../features/attractions/PhotoCredit'
import { localPhotosForAttraction } from '../features/attractions/romeLocalPhotos'
import { StaySentenceForm } from '../features/trips/StaySentenceForm'
import { stayError } from '../features/trips/stay'
import { useDocumentTitle } from '../shared/useDocumentTitle'

const [castelPhoto] = localPhotosForAttraction('castel-sant-angelo')

export function HomePage({
  today = romeCalendarDate(new Date()),
}: {
  today?: string
}) {
  useDocumentTitle('Know what to book first in Rome')
  const [stay, setStay] = useState(() => exampleStay(today))
  // The photos follow the sentence, except while its dates make no stay.
  const { stayEndDate, stayStartDate } = stayError(stay, today)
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
          <p>
            <Link to="/methodology">How we check</Link>
          </p>
        </BookingStrip>
      </section>
    </div>
  )
}
