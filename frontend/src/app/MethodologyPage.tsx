import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../shared/useDocumentTitle'

const factRequirements = [
  {
    title: 'Traceable source',
    description:
      'The provider, product reference, and retrieval time stay attached to every external fact.',
  },
  {
    title: 'Defined meaning',
    description:
      'Price and availability fields are shown only after their provider-specific meaning is verified.',
  },
  {
    title: 'Permitted use',
    description:
      'Caching, display, comparison, and attribution follow the terms granted to this project.',
  },
]

const plannedStates = [
  ['Verified', 'The authorised source returned a clear, current value.'],
  [
    'Unavailable',
    'The source explicitly states that the option is unavailable.',
  ],
  ['Unknown', 'The source does not provide enough information to answer.'],
  ['Stale', 'The last response is older than its permitted freshness window.'],
  ['Request failed', 'The provider could not be reached or returned an error.'],
]

export function MethodologyPage() {
  useDocumentTitle('How we check')

  return (
    <>
      <section
        className="page-section text-page"
        aria-labelledby="methodology-title"
      >
        <h1 id="methodology-title">
          A ticket fact needs evidence, context, and a clock.
        </h1>
        <p className="intro">
          This project explains what an official source says. It does not hide
          uncertainty or fill gaps with generated text.
        </p>
      </section>

      <section
        className="page-section method-split"
        aria-labelledby="order-title"
      >
        <h2 id="order-title">The earliest booking target comes first</h2>
        <div>
          <p>
            Results are ordered by how long before your stay we suggest booking.
            Places you can visit without a reservation come last. If two targets
            match, the stricter official rule goes first.
          </p>
          <p>
            Most lead times are our own planning estimates, not official
            deadlines or sell-out forecasts. When the official source does not
            say how early to book, we tell you.
          </p>
        </div>
      </section>

      <section
        className="page-section method-split"
        aria-labelledby="fact-title"
      >
        <h2 id="fact-title">What counts as a publishable fact</h2>
        <dl className="method-facts">
          {factRequirements.map((requirement) => (
            <div key={requirement.title}>
              <dt>{requirement.title}</dt>
              <dd>{requirement.description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        className="page-section method-split"
        aria-labelledby="state-title"
      >
        <div>
          <h2 id="state-title">Unknown is different from sold out</h2>
          <p>
            These states describe how the project treats answers from ticket
            sellers. They are not live ticket results.
          </p>
        </div>
        <dl className="method-facts">
          {plannedStates.map(([term, description]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        className="page-section method-split"
        aria-labelledby="boundary-title"
      >
        <h2 id="boundary-title">Explanation comes after the facts</h2>
        <div>
          <p>
            AI can turn checked facts and fixed booking rules into a clearer
            explanation. It will not generate prices, remaining tickets,
            cancellation rules, or booking priority facts.
          </p>
          <p>
            If a source fails, the page keeps the failure and any remaining
            results. It does not replace them with a confident answer.
          </p>
        </div>
      </section>

      <section className="method-band" aria-label="Current project status">
        <h2>The Rome booking order is live. Ticket prices are not.</h2>
        <Link className="button" to="/plan">
          Choose your dates
        </Link>
      </section>
    </>
  )
}
