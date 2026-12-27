import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../shared/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Page not found')

  return (
    <section className="page-section">
      <meta name="robots" content="noindex" />
      <h1>Page not found.</h1>
      <p className="intro">This page does not exist or has been removed.</p>
      <Link className="button button-secondary" to="/plan">
        Plan a Rome stay
      </Link>
    </section>
  )
}
