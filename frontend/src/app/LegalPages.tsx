import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../shared/useDocumentTitle'

const LAST_UPDATED = '30 December 2026'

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

function GoogleMapsTermsLink() {
  return (
    <ExternalLink href="https://maps.google.com/help/terms_maps/">
      Google Maps End User Additional Terms of Service
    </ExternalLink>
  )
}

function GooglePrivacyLink() {
  return (
    <ExternalLink href="https://policies.google.com/privacy">
      Google Privacy Policy
    </ExternalLink>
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
          sell-out forecasts. Third-party ticket details come from a test
          environment and are not live prices or availability.
        </p>
        <p>
          Always confirm dates, prices and entry rules on the official website.
          The site is provided as it is, and it may be slow, unavailable or out
          of date.
        </p>
      </section>

      <section>
        <h2>Saved trip links</h2>
        <p>
          Trips are saved without an account. Anyone who has a trip link can
          view, change and delete that trip, so share it only with people you
          trust.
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
          . Some location links and details come from Google Maps. Your use of
          Google Maps is subject to the current versions of the{' '}
          <GoogleMapsTermsLink /> and the <GooglePrivacyLink />.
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
          When you select &quot;Save trip&quot;, we store the city, your travel
          dates, the attractions you selected, a random trip ID, and when the
          trip was created and last updated. We use this only to reopen your
          trip.
        </p>
        <p>
          If you do not save a trip, we do not add it to our database. Your
          dates still appear in the page address and are sent to our server to
          build your results.
        </p>
      </section>

      <section>
        <h2>Who can see a saved trip</h2>
        <p>
          Anyone who has the trip link can view, change and delete the trip. The
          link is not password protected.
        </p>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <p>
          Saved trips do not expire. Open your trip link and select &quot;Delete
          saved trip&quot; to remove a trip from our database. Trips are not
          linked to your name or an account.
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
            Links to Google Maps open Google&apos;s own website, which is
            covered by the <GooglePrivacyLink />.
          </li>
          <li>
            An AI model from OpenAI may write the short &quot;Why this
            order&quot; text. It receives the stay dates and our checked
            official facts. It does not receive your trip link or selected
            attractions. The page says whether AI wrote the text.
          </li>
          <li>
            If the day planner offers a message box, the messages you send go to
            OpenAI with your stay dates, selected attractions and current draft.
            OpenAI handles them under its own policies. We do not store your
            messages or drafts. Please do not include personal information.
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
          your trip link.
        </p>
      </section>

      <p>
        See also the <Link to="/terms">Terms of Use</Link>.
      </p>
    </LegalPage>
  )
}
