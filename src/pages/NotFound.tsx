import { Link } from 'react-router-dom'
import { Seo } from '../lib/Seo'

export function NotFound() {
  return (
    <>
      <Seo
        title="Page Not Found"
        description="The page you were looking for could not be found."
        path="/404"
        noIndex
      />
      <section className="not-found">
        <div className="not-found__inner">
          <span className="not-found__code">404</span>
          <span className="eyebrow" style={{ color: 'rgba(245,241,232,.65)' }}>
            Off the map
          </span>
          <h1>This path leads nowhere.</h1>
          <p>
            The page you were looking for may have moved, or the link may be older than
            the house. Let us take you back to somewhere beautiful.
          </p>
          <div className="btn-row" style={{ justifyContent: 'center' }}>
            <Link to="/" className="btn btn--light">
              Return home
            </Link>
            <Link to="/rooms" className="btn btn--outline-light">
              Explore the rooms
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
