import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom'

export function App() {
  return (
    <div className="app-shell">
      <ScrollRestoration />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <Link
          className="brand"
          to="/"
          aria-label="Attraction Booking Intelligence home"
        >
          Attraction Booking Intelligence
        </Link>

        <nav aria-label="Primary navigation" className="site-nav">
          <NavLink to="/methodology">How we check</NavLink>
        </nav>
      </header>

      <main id="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <p>
          An independent portfolio project. No live prices or ticket
          availability.
        </p>
        <nav className="footer-links" aria-label="Legal">
          <Link to="/terms">Terms of Use</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/photo-credits">Photo credits</Link>
        </nav>
      </footer>
    </div>
  )
}
