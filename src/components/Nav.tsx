import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { NAV_LINKS, HOTEL } from '../data/content'

function isOverHero(pathname: string) {
  if (
    ['/', '/rooms', '/dining', '/experiences', '/gallery', '/about', '/contact'].includes(
      pathname,
    )
  ) {
    return true
  }
  return /^\/rooms\/[^/]+$/.test(pathname)
}

export function Nav() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const firstLinkRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    document.body.classList.add('is-locked')
    const timer = window.setTimeout(() => firstLinkRef.current?.focus(), 260)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.classList.remove('is-locked')
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const overHero = isOverHero(pathname)
  const solid = scrolled || !overHero

  const activeFor = (to: string) => {
    if (to === '/') return pathname === '/'
    return pathname === to || pathname.startsWith(`${to}/`)
  }

  return (
    <>
      <header
        className="site-header"
        data-solid={solid && !menuOpen ? 'true' : 'false'}
        data-menu-open={menuOpen ? 'true' : 'false'}
      >
        <div className="container nav-inner">
          <Link to="/" className="logo" aria-label="Maison Élysée — home">
            <span className="logo__word">Maison Élysée</span>
            <span className="logo__place">Mahé · Seychelles</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className="nav-link"
                aria-current={activeFor(link.to) ? 'page' : undefined}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            <Link to="/book" className="btn btn--outline-light nav-book">
              Book your stay
            </Link>
            <button
              ref={toggleRef}
              type="button"
              className="nav-toggle"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div id="mobile-menu" className="mobile-menu" data-open={menuOpen ? 'true' : 'false'}>
        <nav className="mobile-menu__nav" aria-label="Mobile">
          {NAV_LINKS.map((link, index) => (
            <NavLink
              key={link.to}
              to={link.to}
              ref={index === 0 ? firstLinkRef : undefined}
              className="mobile-menu__link"
              style={{ transitionDelay: menuOpen ? `${0.12 + index * 0.055}s` : '0s' }}
              aria-current={activeFor(link.to) ? 'page' : undefined}
              tabIndex={menuOpen ? 0 : -1}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="mobile-menu__foot">
          <Link
            to="/book"
            className="btn btn--light btn--wide"
            tabIndex={menuOpen ? 0 : -1}
          >
            Book your stay
          </Link>
          <div className="mobile-menu__contact">
            <a href={`tel:${HOTEL.phone.replace(/\s/g, '')}`} tabIndex={menuOpen ? 0 : -1}>
              {HOTEL.phone}
            </a>
            <a href={`mailto:${HOTEL.reservations}`} tabIndex={menuOpen ? 0 : -1}>
              {HOTEL.reservations}
            </a>
            <span>{HOTEL.address}</span>
          </div>
          <div className="mobile-menu__contact">
            <Link to="/login" tabIndex={menuOpen ? 0 : -1}>
              Guest account
            </Link>
            <Link to="/privacy" tabIndex={menuOpen ? 0 : -1}>
              Privacy
            </Link>
            <Link to="/terms" tabIndex={menuOpen ? 0 : -1}>
              Terms
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
