import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, type AdminBooking, type AdminStats } from '../../lib/api'
import { Seo } from '../../lib/Seo'
import { formatDate, formatDateRange, money } from '../../lib/format'
import { StatusBadge } from '../../components/UI'

export function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [recent, setRecent] = useState<AdminBooking[]>([])
  const [upcoming, setUpcoming] = useState<AdminBooking[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.admin
      .stats()
      .then((result) => {
        if (!active) return
        setStats(result.stats)
        setRecent(result.recent)
        setUpcoming(result.upcoming)
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : 'We could not load the dashboard.',
          )
        }
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <Seo title="Admin Overview" description="Hotel administration." path="/admin" noIndex />
      <div className="admin-topbar">
        <div>
          <h1>Good day.</h1>
          <p>{formatDate(new Date().toISOString().slice(0, 10), 'long')} · A quiet view of the house.</p>
        </div>
        <div className="admin-topbar__actions">
          <Link to="/admin/rooms/new" className="btn btn--solid btn--sm">
            Add a room
          </Link>
          <Link to="/admin/bookings" className="btn btn--outline btn--sm">
            All bookings
          </Link>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      {stats ? (
        <div className="admin-cards">
          <div className="admin-stat">
            <span className="admin-stat__label">Total bookings</span>
            <span className="admin-stat__value">{stats.totalBookings}</span>
            <span className="admin-stat__note">{stats.pending} pending</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat__label">Arrivals today</span>
            <span className="admin-stat__value">{stats.arrivals}</span>
            <span className="admin-stat__note">Confirmed and pending</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat__label">Revenue recorded</span>
            <span className="admin-stat__value">{money(stats.revenue)}</span>
            <span className="admin-stat__note">Paid reservations only</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat__label">Rooms on sale</span>
            <span className="admin-stat__value">{stats.totalRooms}</span>
            <span className="admin-stat__note">{stats.subscribers} newsletter subscribers</span>
          </div>
        </div>
      ) : !error ? (
        <p className="admin-loading">Loading the house</p>
      ) : null}

      <div className="admin-grid">
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Recent bookings</h2>
            <Link to="/admin/bookings">View all</Link>
          </div>
          <div className="admin-panel__body admin-panel__body--flush">
            {recent.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Guest</th>
                      <th>Room</th>
                      <th>Dates</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((booking) => (
                      <tr key={booking.id}>
                        <td>{booking.reference}</td>
                        <td>
                          {booking.firstName} {booking.lastName}
                        </td>
                        <td>{booking.roomName}</td>
                        <td>{formatDateRange(booking.checkIn, booking.checkOut)}</td>
                        <td>
                          <StatusBadge status={booking.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="admin-empty">No bookings yet.</p>
            )}
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Upcoming arrivals</h2>
            <Link to="/admin/availability">Availability</Link>
          </div>
          <div className="admin-panel__body">
            {upcoming.length ? (
              <div style={{ display: 'grid', gap: '0.9rem' }}>
                {upcoming.map((booking) => (
                  <div key={booking.id} style={{ display: 'grid', gap: '0.2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                      <strong style={{ fontSize: '0.82rem' }}>
                        {booking.firstName} {booking.lastName}
                      </strong>
                      <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>
                        {formatDate(booking.checkIn)}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                      {booking.roomName} · {booking.nights} nights · {booking.guests} guests
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="admin-empty">No upcoming arrivals.</p>
            )}
            {stats ? (
              <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--line)' }}>
                <p className="admin-note">
                  {stats.newMessages} unread {stats.newMessages === 1 ? 'message' : 'messages'} from
                  the contact form.
                </p>
                <Link to="/admin/messages" className="btn btn--outline btn--sm" style={{ marginTop: '0.75rem' }}>
                  Read messages
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </>
  )
}
