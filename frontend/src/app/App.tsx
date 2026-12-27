import { useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom'

const navigationItems = [
  { label: 'Home', to: '/' },
  { label: 'Plan Rome', to: '/plan' },
  { label: 'How we check', to: '/methodology' },
]

export function App() {
  const [menuIsOpen, setMenuIsOpen] = useState(false)

  return (
    <div className="app-shell">
      <ScrollRestoration />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <Link
          className="brand"
          onClick={() => setMenuIsOpen(false)}
          to="/"
          aria-label="Attraction Booking Intelligence home"
        >
          Attraction Booking Intelligence
        </Link>

        <button
          aria-controls="site-nav"
          aria-expanded={menuIsOpen}
          aria-label="Menu"
          className="menu-button"
          onClick={() => setMenuIsOpen((isOpen) => !isOpen)}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 26 26">
            <path d={menuIsOpen ? 'M5 5l16 16M21 5L5 21' : 'M2 8h22M2 18h22'} />
          </svg>
        </button>

        <nav
          aria-label="Primary navigation"
          className="site-nav"
          data-open={menuIsOpen}
          id="site-nav"
        >
          {navigationItems.map((item) => (
            <NavLink
              end={item.to === '/'}
              key={item.to}
              onClick={() => setMenuIsOpen(false)}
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
