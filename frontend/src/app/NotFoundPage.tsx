import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="page-section">
      <h1>Page not found.</h1>
      <p className="intro">This page does not exist or has been removed.</p>
      <Link className="button button-secondary" to="/plan">
        Plan a Rome stay
      </Link>
    </section>
  )
}
