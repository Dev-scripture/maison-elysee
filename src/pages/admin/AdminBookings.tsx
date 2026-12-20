import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError, type AdminBooking } from '../../lib/api'
import { Seo } from '../../lib/Seo'
import { formatDate, formatDateRange, money } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { StatusBadge } from '../../components/UI'

const STATUSES = ['pending', 'confirmed', 'cancelled', 'completed']
const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded', 'failed']

export function AdminBookings() {
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<AdminBooking | null>(null)
  const [editStatus, setEditStatus] = useState('pending')
  const [editPayment, setEditPayment] = useState('unpaid')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const { notify } = useToast()

  useEffect(() => {
    const timer = window.setTimeout(() => {
      let active = true
      setLoading(true)
      api.admin
        .bookings({ status, q: query })
        .then((result) => {
          if (!active) return
          setBookings(result.bookings)
          setError('')
          if (selected) {
            const refreshed = result.bookings.find((item) => item.id === selected.id)
            if (refreshed) selectBooking(refreshed)
          }
        })
        .catch((requestError) => {
          if (active) {
            setError(
              requestError instanceof ApiError
                ? requestError.message
                : 'We could not load the bookings.',
            )
          }
        })
        .finally(() => {
          if (active) setLoading(false)
        })
      return () => {
        active = false
      }
    }, 280)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, query])

  function selectBooking(booking: AdminBooking) {
    setSelected(booking)
    setEditStatus(booking.status)
    setEditPayment(booking.paymentStatus)
    setNotes(booking.adminNotes || '')
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!selected) return
    setSaving(true)
    try {
      const result = await api.admin.updateBooking(selected.id, {
        status: editStatus,
        paymentStatus: editPayment,
        adminNotes: notes,
      })
      setSelected(result.booking)
      setBookings((current) =>
        current.map((item) => (item.id === result.booking.id ? result.booking : item)),
      )
      notify('The reservation has been updated.')
    } catch (requestError) {
      notify(
        requestError instanceof ApiError ? requestError.message : 'We could not update the booking.',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Seo title="Bookings" description="Reservation administration." path="/admin/bookings" noIndex />
      <div className="admin-topbar">
        <div>
          <h1>Bookings</h1>
          <p>View guest information, update status and keep internal notes.</p>
        </div>
        <div className="admin-topbar__actions">
          <span className="admin-note">{bookings.length} reservations shown</span>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="field admin-search">
          <label htmlFor="booking-search">Search</label>
          <input
            id="booking-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Reference, guest name or email"
          />
        </div>
        <div className="field">
          <label htmlFor="booking-status">Status</label>
          <span className="field__select-wrap">
            <select
              id="booking-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </option>
              ))}
            </select>
          </span>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      {selected ? (
        <section className="admin-panel" style={{ marginBottom: '1.5rem' }}>
          <div className="admin-panel__head">
            <h2>
              {selected.reference} · {selected.firstName} {selected.lastName}
            </h2>
            <button type="button" className="btn btn--text" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
          <div className="admin-panel__body">
            <div className="admin-form__grid admin-form__grid--two">
              <div>
                <dl className="review-grid">
                  <div>
                    <dt>Room</dt>
                    <dd>{selected.roomName}</dd>
                  </div>
                  <div>
                    <dt>Stay</dt>
                    <dd>{formatDateRange(selected.checkIn, selected.checkOut)}</dd>
                  </div>
                  <div>
                    <dt>Guests</dt>
                    <dd>
                      {selected.guests} guests · {selected.rooms} rooms
                    </dd>
                  </div>
                  <div>
                    <dt>Total</dt>
                    <dd>{money(selected.total)}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{selected.email}</dd>
                  </div>
                  <div>
                    <dt>Telephone</dt>
                    <dd>{selected.phone || '—'}</dd>
                  </div>
                  <div>
                    <dt>Country</dt>
                    <dd>{selected.country || '—'}</dd>
                  </div>
                  <div>
                    <dt>Arrival time</dt>
                    <dd>{selected.arrivalTime || '—'}</dd>
                  </div>
                  <div>
                    <dt>Created</dt>
                    <dd>{formatDate(selected.createdAt.slice(0, 10))}</dd>
                  </div>
                  <div>
                    <dt>Payment provider</dt>
                    <dd>{selected.paymentProvider || '—'}</dd>
                  </div>
                </dl>
                {selected.specialRequests ? (
                  <div style={{ marginTop: '1.25rem' }}>
                    <p className="field__label">Guest requests</p>
                    <p className="admin-message__body">{selected.specialRequests}</p>
                  </div>
                ) : null}
              </div>

              <form className="admin-form" onSubmit={save}>
                <div className="admin-form__grid admin-form__grid--two">
                  <div className="field">
                    <label htmlFor="edit-status">Reservation status</label>
                    <span className="field__select-wrap">
                      <select
                        id="edit-status"
                        value={editStatus}
                        onChange={(event) => setEditStatus(event.target.value)}
                      >
                        {STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {item.charAt(0).toUpperCase() + item.slice(1)}
                          </option>
                        ))}
                      </select>
                    </span>
                  </div>
                  <div className="field">
                    <label htmlFor="edit-payment">Payment status</label>
                    <span className="field__select-wrap">
                      <select
                        id="edit-payment"
                        value={editPayment}
                        onChange={(event) => setEditPayment(event.target.value)}
                      >
                        {PAYMENT_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {item.charAt(0).toUpperCase() + item.slice(1)}
                          </option>
                        ))}
                      </select>
                    </span>
                  </div>
                  <div className="field field--full">
                    <label htmlFor="edit-notes">Internal notes</label>
                    <textarea
                      id="edit-notes"
                      rows={4}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                    />
                  </div>
                </div>
                <p className="admin-note">
                  Marking a payment as paid here records an administrative override; it does
                  not charge a card. Use the booking’s confirmation page for Stripe payments.
                </p>
                <div className="admin-form__actions">
                  <button type="submit" className="btn btn--solid btn--sm" disabled={saving}>
                    {saving ? 'Saving' : 'Save changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      ) : null}

      <section className="admin-panel">
        <div className="admin-panel__head">
          <h2>All reservations</h2>
        </div>
        <div className="admin-panel__body admin-panel__body--flush">
          {loading ? (
            <p className="admin-loading">Loading bookings</p>
          ) : bookings.length === 0 ? (
            <p className="admin-empty">No bookings match those filters.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Stay</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking) => (
                    <tr key={booking.id}>
                      <td>{booking.reference}</td>
                      <td>
                        {booking.firstName} {booking.lastName}
                        <span style={{ display: 'block', fontSize: '0.66rem', color: 'var(--muted)' }}>
                          {booking.email}
                        </span>
                      </td>
                      <td>{booking.roomName}</td>
                      <td>{formatDateRange(booking.checkIn, booking.checkOut)}</td>
                      <td>{money(booking.total)}</td>
                      <td>
                        <StatusBadge status={booking.status} />
                      </td>
                      <td>
                        <StatusBadge status={booking.paymentStatus} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => selectBooking(booking)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
