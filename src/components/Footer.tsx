import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { HOTEL } from '../data/content'
import { api, ApiError, IS_STATIC_DEMO } from '../lib/api'
import { Icon } from './Icon'

export function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<{ message: string; error?: boolean } | null>(null)
  const [loading, setLoading] = useState(false)

  if (IS_STATIC_DEMO) {
    return (
      <p className="newsletter-status">
        Newsletter signup is available in the full-stack deployment. Write to{' '}
        <a href={`mailto:${HOTEL.reservations}`} style={{ textDecoration: 'underline' }}>
          {HOTEL.reservations}
        </a>
        .
      </p>
    )
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    setStatus(null)
    try {
      const result = await api.newsletter(email.trim(), 'footer')
      setStatus({ message: result.message })
      setEmail('')
    } catch (error) {
      setStatus({
        message:
          error instanceof ApiError
            ? error.message
            : 'We could not add you to the list. Please try again.',
        error: true,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <form className="newsletter" onSubmit={onSubmit} noValidate>
        <label htmlFor="footer-newsletter" className="sr-only">
          Email address
        </label>
        <input
          id="footer-newsletter"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="Your email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Sending' : 'Subscribe'}
        </button>
      </form>
      {status ? (
        <p
          className={`newsletter-status${status.error ? ' newsletter-status--error' : ''}`}
          role={status.error ? 'alert' : 'status'}
        >
          {status.message}
        </p>
      ) : null}
    </div>
  )
}

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Link to="/" className="logo" aria-label="Maison Élysée — home">
              <span className="logo__word">Maison Élysée</span>
              <span className="logo__place">Mahé · Seychelles</span>
            </Link>
            <p className="footer-brand__line">
              A private house on the island of Mahé, where thirty-four rooms, three
              restaurants and four hundred metres of beach are looked after by people who
              believe hospitality is an art of small things.
            </p>
          </div>

          <div className="footer-newsletter">
            <h3>Letters from the Maison</h3>
            <p>
              A few times a year: new menus, the best weeks to travel, and the quiet news
              of the estate. No noise.
            </p>
            <NewsletterForm />
          </div>
        </div>

        <div className="footer-columns">
          <div className="footer-col">
            <p className="footer-col__title">Explore</p>
            <ul>
              <li><Link to="/rooms">Rooms &amp; suites</Link></li>
              <li><Link to="/dining">Dining</Link></li>
              <li><Link to="/experiences">Experiences</Link></li>
              <li><Link to="/gallery">Gallery</Link></li>
              <li><Link to="/about">About the Maison</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <p className="footer-col__title">Your stay</p>
            <ul>
              <li><Link to="/book">Book a stay</Link></li>
              <li><Link to="/contact">Contact &amp; directions</Link></li>
              <li><Link to="/login">Guest account</Link></li>
              <li><Link to="/register">Create an account</Link></li>
              <li><Link to="/account">My reservations</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <p className="footer-col__title">Contact</p>
            <address>
              <span>{HOTEL.address}</span>
              <a href={`tel:${HOTEL.phone.replace(/\s/g, '')}`}>{HOTEL.phone}</a>
              <a href={`mailto:${HOTEL.reservations}`}>{HOTEL.reservations}</a>
              <a href={`mailto:${HOTEL.concierge}`}>{HOTEL.concierge}</a>
            </address>
          </div>

          <div className="footer-col">
            <p className="footer-col__title">Follow</p>
            <div className="footer-social">
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Maison Élysée on Instagram"
              >
                Instagram
              </a>
              <a
                href="https://www.pinterest.com/"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Maison Élysée on Pinterest"
              >
                Pinterest
              </a>
              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Maison Élysée on Facebook"
              >
                Facebook
              </a>
            </div>
            <p className="footer-col__title" style={{ marginTop: '1.75rem' }}>
              The estate
            </p>
            <ul>
              <li>{HOTEL.coordinates}</li>
              <li>Est. {HOTEL.established}</li>
              {!IS_STATIC_DEMO ? (
                <li>
                  <Link to="/admin" className="footer-staff-link">
                    <Icon name="lock" size={12} /> Staff access
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {year} Maison Élysée. All rights reserved.</p>
          <div className="footer-legal">
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms &amp; conditions</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
