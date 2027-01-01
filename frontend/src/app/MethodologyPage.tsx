import { Link } from 'react-router-dom'
import { formatPlanningDate } from '../features/attractions/bookingGuidance'
import { listNames } from '../features/attractions/openingDays'
import {
  romeAttractionOverview,
  shortAttractionName,
} from '../features/attractions/romeAttractionOverviews'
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

export function MethodologyPage() {
  useDocumentTitle('How we check')

  return (
    <>
      <section className="page-section text-page">
        <h1>How we check</h1>
        <p className="intro">
          We read the official page of each attraction by hand. Then we count
          back from the first day of your stay to get a booking date.
        </p>
      </section>

      <section
        aria-labelledby="dates-title"
        className="page-section method-split"
      >
        <h2 id="dates-title">Where the dates come from</h2>
        <div>
          <p>
            The Colosseum publishes when its tickets go on sale, so we use that
            date. The other dates are our own planning estimates, because the
            official sites do not say how early to book. They are not official
            deadlines or sell-out forecasts.
          </p>
          <p>
            The earliest date comes first. Places that you can visit without a
            booking come last.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="checks-title"
        className="page-section method-split"
      >
        <h2 id="checks-title">When we last read each page</h2>
        <ul className="method-checks">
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

      <section
        aria-labelledby="limits-title"
        className="page-section method-split"
      >
        <h2 id="limits-title">What we do not know</h2>
        <div>
          <p>
            We do not show live prices or ticket availability. A date that has
            passed, or a rule that we could not load, does not mean that tickets
            are sold out.
          </p>
          <p>
            Rules can change after we check them, so confirm them on the
            official site before you book.
          </p>
          <p>
            <Link className="button" to="/">
              Choose your dates
            </Link>
          </p>
        </div>
      </section>
    </>
  )
}
