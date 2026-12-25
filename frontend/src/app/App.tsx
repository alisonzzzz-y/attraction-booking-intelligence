import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom'

const navigationItems = [
  { label: 'Home', to: '/' },
  { label: 'Plan Rome', to: '/plan' },
  { label: 'Methodology', to: '/methodology' },
]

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
          <span className="brand-name">Attraction Booking Intelligence</span>
          <span className="brand-name-compact" aria-hidden="true">
            Attraction BI
          </span>
        </Link>

        <nav className="site-nav" aria-label="Primary navigation">
          {navigationItems.map((item) => (
            <NavLink
              className={({ isActive }) =>
                isActive ? 'nav-link nav-link-active' : 'nav-link'
              }
              end={item.to === '/'}
              key={item.to}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main id="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div>
          <strong>Attraction Booking Intelligence</strong>
          <p>An independent portfolio project, starting with Rome.</p>
        </div>
        <div className="footer-note">
          <p>
            Booking priority uses official sources. Third-party Sandbox evidence
            is separate and is not live availability.
          </p>
          <nav className="footer-links" aria-label="Legal">
            <Link to="/terms">Terms of Use</Link>
            <Link to="/privacy">Privacy Policy</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
