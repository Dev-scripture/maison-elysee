import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, type Booking } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import { Seo } from '../lib/Seo'
import { formatDate, formatDateRange, money } from '../lib/format'
import { SmartImage } from '../components/SmartImage'
import { StatusBadge, EmptyState, LoadingState } from '../components/UI'
import { Icon } from '../components/Icon'

export function Account() {
  const { user, logout, setUser } = useAuth()
  const { notify } = useToast()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .getMyBookings()
      .then((result) => {
        if (active) setBookings(result.bookings)
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : 'We could not load your reservations.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      const result = await api.updateProfile({ name, phone })
      setUser(result.user)
      setEditing(false)
      notify('Your details have been updated.')
    } catch (requestError) {
      notify(
        requestError instanceof ApiError
          ? requestError.message
          : 'We could not update your details.',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  if (!user) return null

  return (
    <>
      <Seo
        title="My Reservations"
        description="Your Maison Élysée guest account and reservations."
        path="/account"
        noIndex
      />

      <div className="account-page">
        <div className="container">
          <div className="account-head">
            <div>
              <span className="eyebrow">Guest account</span>
              <h1 style={{ marginTop: '0.75rem' }}>{user.name}</h1>
              <p>
                {user.email} · Member since {formatDate(user.createdAt.slice(0, 10))}
              </p>
            </div>
            <div className="btn-row">
              {user.role === 'admin' ? (
                <Link to="/admin" className="btn btn--outline btn--sm">
                  <Icon name="lock" size={13} /> Admin dashboard
                </Link>
              ) : null}
              <button
                type="button"
                className="btn btn--text"
                onClick={async () => {
                  await logout()
                  window.location.assign('/')
                }}
              >
                Sign out
              </button>
            </div>
          </div>

          <div className="account-layout">
            <aside className="account-profile">
              <h2>Your details</h2>
              {editing ? (
                <form className="form" onSubmit={saveProfile}>
                  <div className="field">
                    <label htmlFor="account-name">Name</label>
                    <input
                      id="account-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="account-phone">Telephone</label>
                    <input
                      id="account-phone"
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                    />
                  </div>
                  <div className="btn-row">
                    <button type="submit" className="btn btn--solid btn--sm" disabled={saving}>
                      {saving ? 'Saving' : 'Save changes'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--text"
                      onClick={() => setEditing(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <dl className="account-profile__row">
                    <dt>Name</dt>
                    <dd>{user.name}</dd>
                  </dl>
                  <dl className="account-profile__row">
                    <dt>Email</dt>
                    <dd>{user.email}</dd>
                  </dl>
                  <dl className="account-profile__row">
                    <dt>Telephone</dt>
                    <dd>{user.phone || 'Not provided'}</dd>
                  </dl>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => setEditing(true)}
                  >
                    Edit details
                  </button>
                </>
              )}
              <p className="field__hint">
                For changes to an existing reservation, please{' '}
                <Link to="/contact" style={{ textDecoration: 'underline' }}>
                  contact reservations
                </Link>
                .
              </p>
            </aside>

            <section className="account-bookings" aria-labelledby="my-reservations">
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1rem' }}>
                <h2 id="my-reservations">Your reservations</h2>
                <Link to="/book" className="text-link">
                  New booking <Icon name="arrowRight" size={13} />
                </Link>
              </div>

              {loading ? (
                <LoadingState label="Loading your reservations" />
              ) : error ? (
                <EmptyState title="We could not load your reservations.">{error}</EmptyState>
              ) : bookings.length === 0 ? (
                <EmptyState
                  title="No stays on the horizon."
                  action={
                    <Link to="/rooms" className="btn btn--outline btn--sm">
                      Explore the rooms
                    </Link>
                  }
                >
                  When you book a room, it will appear here with all the details of your
                  stay.
                </EmptyState>
              ) : (
                bookings.map((booking) => (
                  <article className="account-booking" key={booking.id}>
                    <div className="account-booking__media">
                      <SmartImage
                        src={booking.roomImage}
                        alt={booking.roomName}
                        sizes="144px"
                      />
                    </div>
                    <div className="account-booking__body">
                      <h3 className="account-booking__name">
                        <Link to={`/book/confirmation/${booking.reference}`}>
                          {booking.roomName}
                        </Link>
                      </h3>
                      <span className="account-booking__meta">
                        {formatDateRange(booking.checkIn, booking.checkOut)} · {booking.nights}{' '}
                        {booking.nights === 1 ? 'night' : 'nights'}
                      </span>
                      <span className="account-booking__ref">Ref. {booking.reference}</span>
                    </div>
                    <div className="account-booking__right">
                      <StatusBadge status={booking.status} />
                      <span className="account-booking__meta">{money(booking.total)}</span>
                      <Link
                        to={`/book/confirmation/${booking.reference}`}
                        className="text-link"
                        style={{ fontSize: '0.55rem' }}
                      >
                        View
                      </Link>
                    </div>
                  </article>
                ))
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  )
}
