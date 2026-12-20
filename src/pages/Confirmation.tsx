import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, ApiError, type Booking, type PaymentInfo } from '../lib/api'
import { Seo } from '../lib/Seo'
import { formatDateRange, money, plural } from '../lib/format'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import { SmartImage } from '../components/SmartImage'
import { Icon } from '../components/Icon'
import { StatusBadge, LoadingState, EmptyState } from '../components/UI'

export function Confirmation() {
  const { reference = '' } = useParams()
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const sessionId = params.get('session_id') || ''
  const [booking, setBooking] = useState<Booking | null>(null)
  const [payment, setPayment] = useState<PaymentInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const { user } = useAuth()
  const { notify } = useToast()
  const confirmedOnce = useRef(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getBooking(reference, token || undefined)
      setBooking(result.booking)
      setPayment(result.payment)
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'We could not find this reservation.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    async function run() {
      setLoading(true)
      try {
        if (sessionId && token && !confirmedOnce.current) {
          confirmedOnce.current = true
          try {
            const confirmed = await api.confirmPayment(reference, sessionId, token)
            if (!active) return
            setBooking(confirmed.booking)
            setPayment(confirmed.payment)
            if (confirmed.booking.paymentStatus === 'paid') {
              setNotice('Payment confirmed. Your reservation is now confirmed.')
            }
          } catch {
            if (!active) return
            setNotice(
              'Your payment is still being confirmed by Stripe. This page will show the confirmed status once the provider has verified it.',
            )
          }
        }
        const result = await api.getBooking(reference, token || undefined)
        if (!active) return
        setBooking(result.booking)
        setPayment(result.payment)
      } catch (requestError) {
        if (!active) return
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'We could not find this reservation.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }
    void run()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference, sessionId, token])

  async function cancelBooking() {
    if (!booking) return
    if (!window.confirm('Cancel this reservation? This cannot be undone online.')) return
    setCancelling(true)
    try {
      const result = await api.cancelBooking(booking.reference, token || undefined)
      setBooking(result.booking)
      notify(result.message)
    } catch (requestError) {
      notify(
        requestError instanceof ApiError
          ? requestError.message
          : 'We could not cancel this reservation.',
        'error',
      )
    } finally {
      setCancelling(false)
    }
  }

  async function retryPayment() {
    if (!booking) return
    setRetrying(true)
    try {
      const result = await api.retryPayment(booking.reference, token || undefined)
      window.location.assign(result.checkoutUrl)
    } catch (requestError) {
      notify(
        requestError instanceof ApiError
          ? requestError.message
          : 'We could not open the payment page.',
        'error',
      )
      setRetrying(false)
    }
  }

  if (loading) {
    return (
      <div className="confirmation-page">
        <div className="container">
          <LoadingState label="Retrieving your reservation" />
        </div>
      </div>
    )
  }

  if (error || !booking) {
    return (
      <div className="confirmation-page">
        <div className="container">
          <div style={{ paddingBlock: '4rem' }}>
            <EmptyState
              title="We could not open this reservation."
              action={
                <div className="btn-row">
                  <Link to="/book" className="btn btn--outline">
                    Make a new booking
                  </Link>
                  <Link to="/contact" className="btn btn--solid">
                    Contact reservations
                  </Link>
                </div>
              }
            >
              {error} If you have just booked, please use the link in your confirmation
              email or sign in to your guest account.
            </EmptyState>
          </div>
        </div>
      </div>
    )
  }

  const paid = booking.paymentStatus === 'paid'
  const isCancelled = booking.status === 'cancelled'
  const isPending =
    !isCancelled && (booking.status === 'pending' || !paid)

  return (
    <>
      <Seo
        title={`Reservation ${booking.reference}`}
        description="Your reservation at Maison Élysée."
        path={`/book/confirmation/${booking.reference}`}
        noIndex
      />

      <div className="confirmation-page">
        <div className="container confirmation">
          <div className="confirmation__head">
            <span className="confirmation__mark" aria-hidden="true">
              <span>{isCancelled ? '×' : paid ? '✓' : 'M'}</span>
            </span>
            <span className="eyebrow">
              {isCancelled
                ? 'Reservation cancelled'
                : paid
                  ? 'Reservation confirmed'
                  : 'Reservation received'}
            </span>
            <h1>
              {isCancelled
                ? 'This reservation has been cancelled.'
                : paid
                  ? 'We look forward to welcoming you.'
                  : 'Your request is with us.'}
            </h1>
            <p>
              {isCancelled
                ? 'No further action is needed. If a payment was taken, our reservations team will contact you to arrange the refund.'
                : paid
                  ? 'Your payment has been confirmed by our payment provider. A confirmation has been prepared below; our reservations team will be in touch with arrival details.'
                  : payment?.configured
                    ? 'Your room is being held while payment is completed. No payment has been confirmed yet — the status below will update once Stripe verifies it.'
                    : 'Your room is being held as a pending reservation. Online payment is not configured in this environment, so no charge has been taken. Our reservations team will contact you to confirm the details.'}
            </p>
            <span className="confirmation__ref">
              Reference <strong>{booking.reference}</strong>
            </span>
          </div>

          {notice ? (
            <div className="notice" role="status">
              <span className="notice__mark">i</span>
              <div>{notice}</div>
            </div>
          ) : null}

          <div className="confirmation__card">
            <div className="confirmation__status">
              <h2>{booking.roomName}</h2>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <StatusBadge status={booking.status} />
                <StatusBadge status={booking.paymentStatus} />
              </div>
            </div>

            <div className="confirmation__rows">
              <div className="confirmation__row">
                <dt>Arrival</dt>
                <dd>{formatDateRange(booking.checkIn, booking.checkOut)}</dd>
              </div>
              <div className="confirmation__row">
                <dt>Nights</dt>
                <dd>{plural(booking.nights, 'night')}</dd>
              </div>
              <div className="confirmation__row">
                <dt>Guests</dt>
                <dd>
                  {plural(booking.guests, 'guest')} · {plural(booking.rooms, 'room')}
                </dd>
              </div>
              <div className="confirmation__row">
                <dt>Guest</dt>
                <dd>
                  {booking.firstName} {booking.lastName}
                </dd>
              </div>
              <div className="confirmation__row">
                <dt>Email</dt>
                <dd>{booking.email}</dd>
              </div>
              <div className="confirmation__row">
                <dt>Telephone</dt>
                <dd>{booking.phone || '—'}</dd>
              </div>
              {booking.arrivalTime ? (
                <div className="confirmation__row">
                  <dt>Estimated arrival</dt>
                  <dd>{booking.arrivalTime}</dd>
                </div>
              ) : null}
              <div className="confirmation__row">
                <dt>Payment</dt>
                <dd>
                  {paid
                    ? isCancelled
                      ? 'Paid · refund to be arranged'
                      : 'Paid · confirmed by Stripe'
                    : booking.paymentStatus === 'failed'
                      ? 'Not completed'
                      : 'Not yet paid'}
                </dd>
              </div>
              {booking.specialRequests ? (
                <div className="confirmation__row" style={{ gridColumn: '1 / -1' }}>
                  <dt>Requests</dt>
                  <dd>{booking.specialRequests}</dd>
                </div>
              ) : null}
            </div>

            <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ width: '8rem', flex: 'none' }}>
                <SmartImage
                  src={booking.roomImage}
                  alt={booking.roomName}
                  sizes="128px"
                />
              </div>
              <p className="small muted" style={{ flex: 1, minWidth: '12rem' }}>
                {booking.roomName} · {formatDateRange(booking.checkIn, booking.checkOut)}
              </p>
            </div>

            <div className="confirmation__total">
              <span>Total for your stay</span>
              <strong>{money(booking.total)}</strong>
            </div>

            {isPending && !paid ? (
              <div className="notice">
                <span className="notice__mark">!</span>
                <div>
                  <strong>No payment has been completed.</strong>{' '}
                  {payment?.configured
                    ? 'If you have just returned from Stripe, the confirmation may take a moment. You can retry the secure payment below.'
                    : 'Online payment is not configured for this environment, so this reservation is pending rather than confirmed. No card details were requested and no charge was made.'}
                </div>
              </div>
            ) : null}
          </div>

          <div className="confirmation__actions no-print">
            {isPending && !paid && payment?.configured ? (
              <button
                type="button"
                className="btn btn--solid"
                onClick={retryPayment}
                disabled={retrying}
              >
                {retrying ? 'Opening payment' : 'Complete secure payment'}
              </button>
            ) : null}
            <button type="button" className="btn btn--outline" onClick={() => window.print()}>
              <Icon name="print" size={14} /> Print confirmation
            </button>
            <Link to="/account" className="btn btn--outline">
              My reservations
            </Link>
            <Link to="/" className="btn btn--text">
              Return home
            </Link>
          </div>

          {!isCancelled && booking.status !== 'completed' ? (
            <div className="confirmation__actions no-print">
              <button
                type="button"
                className="btn btn--text"
                onClick={cancelBooking}
                disabled={cancelling}
              >
                {cancelling ? 'Cancelling' : 'Cancel this reservation'}
              </button>
            </div>
          ) : null}

          <p className="confirmation__help">
            Questions? Write to{' '}
            <a href="mailto:reservations@maisonelysee.com">reservations@maisonelysee.com</a>{' '}
            or call +248 4 000 000, quoting {booking.reference}.
            {!user ? ' Sign in to manage this booking later.' : ''}
          </p>
        </div>
      </div>
    </>
  )
}
