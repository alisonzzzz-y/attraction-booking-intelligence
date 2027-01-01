import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../shared/useDocumentTitle'

const LAST_UPDATED = '1 January 2027'

function LegalPage({
  children,
  intro,
  title,
}: {
  children: ReactNode
  intro: string
  title: string
}) {
  useDocumentTitle(title)

  return (
    <article className="page-section text-page legal-page">
      <h1>{title}</h1>
      <p className="legal-updated">Last updated: {LAST_UPDATED}</p>
      <p className="intro">{intro}</p>
      {children}
    </article>
  )
}

function ExternalLink({ children, href }: { children: string; href: string }) {
  return (
    <a href={href} rel="noreferrer" target="_blank">
      {children}
    </a>
  )
}

export function TermsPage() {
  return (
    <LegalPage
      intro="Attraction Booking Intelligence is an independent portfolio project that helps you decide what to book for a stay in Rome. By using the site, you accept these terms."
      title="Terms of Use"
    >
      <section>
        <h2>What the site does</h2>
        <p>
          The site suggests a booking order and target dates. It does not sell
          tickets, take payments or make reservations. It is not affiliated with
          the attractions it lists.
        </p>
      </section>

      <section>
        <h2>Check before you book</h2>
        <p>
          Official rules are checked by hand and can change after we check them.
          Target dates are planning estimates, not official deadlines or
          sell-out forecasts. The site does not show live prices or
          availability.
        </p>
        <p>
          Always confirm dates, prices and entry rules on the official website.
          The site is provided as it is, and it may be slow, unavailable or out
          of date.
        </p>
      </section>

      <section>
        <h2>Maps</h2>
        <p>
          The map uses data from{' '}
          <ExternalLink href="https://www.openstreetmap.org/copyright">
            OpenStreetMap contributors
          </ExternalLink>
          , prepared by{' '}
          <ExternalLink href="https://www.openmaptiles.org/">
            OpenMapTiles
          </ExternalLink>{' '}
          and served by{' '}
          <ExternalLink href="https://openfreemap.org/">
            OpenFreeMap
          </ExternalLink>
          .
        </p>
      </section>

      <section>
        <h2>Other websites</h2>
        <p>
          Official booking pages and other linked sites have their own terms.
          Any purchase is between you and that site.
        </p>
      </section>

      <p>
        See also the <Link to="/privacy">Privacy Policy</Link>.
      </p>
    </LegalPage>
  )
}

export function PrivacyPage() {
  return (
    <LegalPage
      intro="You can use this site without an account. We do not ask for your name, email address, payment details or location."
      title="Privacy Policy"
    >
      <section>
        <h2>What we store</h2>
        <p>
          We do not store your dates. They appear in the page address and are
          sent to our server to build your results.
        </p>
        <p>
          Until January 2027, visitors could save a trip on this site. Those
          trips are still in our database: the city, the travel dates, the
          selected attractions, a random trip ID, and when the trip was created
          and last updated. They are not linked to a name or an account, and the
          site no longer shows them.
        </p>
      </section>

      <section>
        <h2>Cookies and tracking</h2>
        <p>
          Our own code does not set cookies, use browser storage or run
          advertising or analytics tools.
        </p>
      </section>

      <section>
        <h2>Services we rely on</h2>
        <ul>
          <li>
            Map data loads in your browser from OpenFreeMap when you open a page
            with a map. OpenFreeMap receives technical data such as your IP
            address, this site&apos;s address and the map area shown. It handles
            them under the{' '}
            <ExternalLink href="https://openfreemap.org/privacy/">
              OpenFreeMap Privacy Policy
            </ExternalLink>
            .
          </li>
          <li>
            Vercel hosts the website, Render runs the server and Railway hosts
            the database. They may process technical data, such as IP addresses
            and request logs, to run their services.
          </li>
        </ul>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          For questions about this policy, open an issue in the{' '}
          <ExternalLink href="https://github.com/alisonzzzz-y/attraction-booking-intelligence/issues">
            project&apos;s GitHub repository
          </ExternalLink>
          . Issues are public, so please do not include personal information or
          the link of a saved trip.
        </p>
      </section>

      <p>
        See also the <Link to="/terms">Terms of Use</Link>.
      </p>
    </LegalPage>
  )
}
