import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  api,
  ApiError,
  type AvailabilityRoom,
  type PaymentInfo,
} from '../lib/api'
import { Seo } from '../lib/Seo'
import { addDays, money, nightsBetween, plural, todayISO } from '../lib/format'
import { useAuth } from '../lib/auth'
import { SmartImage } from '../components/SmartImage'
import { Icon } from '../components/Icon'
import { StaticNotice } from '../components/StaticNotice'
import { IS_STATIC_DEMO } from '../lib/api'
import { HOTEL } from '../data/content'

const STEPS = [
  { number: 1, label: 'Dates & guests' },
  { number: 2, label: 'Choose a room' },
  { number: 3, label: 'Guest details' },
  { number: 4, label: 'Review & payment' },
]

const ARRIVAL_TIMES = [
  'Morning (before 12:00)',
  'Afternoon (14:00–17:00)',
  'Evening (17:00–21:00)',
  'Late (after 21:00)',
]

interface GuestForm {
  firstName: string
  lastName: string
  email: string
  phone: string
  country: string
  arrivalTime: string
  specialRequests: string
}

export function Book() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { user } = useAuth()
  const today = todayISO()

  const initialRoom = params.get('room') || ''
  const initialIn = params.get('checkIn') || ''
  const initialOut = params.get('checkOut') || ''
  const initialGuests = Number(params.get('guests') || 2)
  const initialRooms = Number(params.get('rooms') || 1)
  const initialValid = Boolean(
    initialIn && initialOut && nightsBetween(initialIn, initialOut) > 0,
  )

  const [step, setStep] = useState(initialValid ? 2 : 1)
  const [checkIn, setCheckIn] = useState(initialIn || addDays(today, 14))
  const [checkOut, setCheckOut] = useState(initialOut || addDays(today, 17))
  const [guests, setGuests] = useState(initialGuests)
  const [roomsCount, setRoomsCount] = useState(initialRooms)
  const [availability, setAvailability] = useState<AvailabilityRoom[]>([])
  const [selectedSlug, setSelectedSlug] = useState(initialRoom)
  const [loadingAvailability, setLoadingAvailability] = useState(initialValid)
  const [availabilityError, setAvailabilityError] = useState('')
  const [dateError, setDateError] = useState('')
  const [guest, setGuest] = useState<GuestForm>({
    firstName: user?.name?.split(' ')[0] || '',
    lastName: user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: user?.phone || '',
    country: '',
    arrivalTime: ARRIVAL_TIMES[1],
    specialRequests: '',
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [payment, setPayment] = useState<PaymentInfo | null>(null)

  useEffect(() => {
    let active = true
    api
      .getConfig()
      .then((result) => {
        if (active) setPayment(result.payment)
      })
      .catch(() => {
        /* the booking flow still works without this */
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (user) {
      setGuest((current) => ({
        ...current,
        firstName: current.firstName || user.name.split(' ')[0] || '',
        lastName: current.lastName || user.name.split(' ').slice(1).join(' ') || '',
        email: current.email || user.email,
        phone: current.phone || user.phone || '',
      }))
    }
  }, [user])

  async function loadAvailability(
    inDate = checkIn,
    outDate = checkOut,
    guestCount = guests,
    roomCount = roomsCount,
    keepSelection = true,
  ) {
    setLoadingAvailability(true)
    setAvailabilityError('')
    try {
      const result = await api.checkAvailability({
        checkIn: inDate,
        checkOut: outDate,
        guests: guestCount,
        rooms: roomCount,
      })
      setAvailability(result.rooms)
      if (!keepSelection) setSelectedSlug('')
      return true
    } catch (error) {
      setAvailability([])
      setAvailabilityError(
        error instanceof ApiError ? error.message : 'We could not check those dates.',
      )
      return false
    } finally {
      setLoadingAvailability(false)
    }
  }

  useEffect(() => {
    if (!initialValid) return
    let active = true
    setLoadingAvailability(true)
    api
      .checkAvailability({
        checkIn: initialIn,
        checkOut: initialOut,
        guests: initialGuests,
        rooms: initialRooms,
      })
      .then((result) => {
        if (!active) return
        setAvailability(result.rooms)
      })
      .catch((error) => {
        if (!active) return
        setAvailabilityError(
          error instanceof ApiError ? error.message : 'We could not check those dates.',
        )
      })
      .finally(() => {
        if (active) setLoadingAvailability(false)
      })
    return () => {
      active = false
    }
    // Intentionally only on first mount; later checks use loadAvailability.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selected = useMemo(
    () => availability.find((item) => item.room.slug === selectedSlug) || null,
    [availability, selectedSlug],
  )

  const nights = nightsBetween(checkIn, checkOut)
  const quote = selected?.quote || null
  const cheapest = availability
    .filter((item) => item.isAvailable && item.quote)
    .sort((a, b) => (a.quote?.totalCents || 0) - (b.quote?.totalCents || 0))[0]

  function updateDates(nextIn: string, nextOut: string) {
    setCheckIn(nextIn)
    setCheckOut(nextOut)
    setDateError('')
    setAvailability([])
    setSelectedSlug('')
  }

  async function onDatesSubmit(event: FormEvent) {
    event.preventDefault()
    if (!checkIn || !checkOut) {
      setDateError('Choose both an arrival and a departure date.')
      return
    }
    if (nightsBetween(checkIn, checkOut) < 1) {
      setDateError('Departure must be at least one night after arrival.')
      return
    }
    if (nightsBetween(checkIn, checkOut) > 30) {
      setDateError('For stays longer than 30 nights, please contact reservations directly.')
      return
    }
    const ok = await loadAvailability(checkIn, checkOut, guests, roomsCount, true)
    if (ok) setStep(2)
  }

  function validateGuest(): boolean {
    const errors: Record<string, string> = {}
    if (!guest.firstName.trim()) errors.firstName = 'Enter your first name.'
    if (!guest.lastName.trim()) errors.lastName = 'Enter your last name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guest.email.trim())) {
      errors.email = 'Enter a valid email address.'
    }
    if (guest.phone.trim().length < 5) errors.phone = 'Enter a contact number.'
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function onGuestSubmit(event: FormEvent) {
    event.preventDefault()
    if (!validateGuest()) return
    setStep(4)
  }

  async function onCreateBooking(event: FormEvent) {
    event.preventDefault()
    if (IS_STATIC_DEMO) {
      setFormError(
        `Reservations are disabled in the static GitHub Pages preview. Please email ${HOTEL.reservations}.`,
      )
      return
    }
    if (!selected) {
      setFormError('Please choose a room before continuing.')
      setStep(2)
      return
    }
    if (!termsAccepted) {
      setFormError('Please accept the reservation terms to continue.')
      return
    }
    setSubmitting(true)
    setFormError('')
    try {
      const result = await api.createBooking({
        roomId: selected.room.id,
        checkIn,
        checkOut,
        guests,
        rooms: roomsCount,
        firstName: guest.firstName,
        lastName: guest.lastName,
        email: guest.email,
        phone: guest.phone,
        country: guest.country,
        arrivalTime: guest.arrivalTime,
        specialRequests: guest.specialRequests,
        termsAccepted: true,
      })
      setPayment(result.payment)

      if (result.payment.checkoutUrl) {
        window.location.assign(result.payment.checkoutUrl)
        return
      }

      const token = encodeURIComponent(result.confirmationToken)
      navigate(
        `/book/confirmation/${result.booking.reference}?token=${token}${
          result.payment.configured ? '&payment=unavailable' : '&pending=1'
        }`,
      )
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message)
        if (error.details) {
          const map: Record<string, string> = {}
          error.details.forEach((detail) => {
            map[detail.field] = detail.message
          })
          setFieldErrors(map)
        }
        if (error.status === 409) {
          await loadAvailability(checkIn, checkOut, guests, roomsCount, true)
          setStep(2)
        }
      } else {
        setFormError('We could not complete your reservation. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const cancelled = params.get('payment') === 'cancelled'
  const cancelledReference = params.get('reference')
  const cancelledToken = params.get('token')

  return (
    <>
      <Seo
        title="Book a Stay"
        description="Check availability and reserve a room, suite or villa at Maison Élysée, Mahé, Seychelles."
        path="/book"
      />

      <div className="book-page">
        <div className="container">
          <div className="book-head">
            <div>
              <span className="eyebrow">Reservations</span>
              <h1 style={{ marginTop: '0.9rem' }}>Book your stay.</h1>
            </div>
            <p>
              Choose your dates, select a room and tell us who is arriving. Our team will
              confirm the details; payment is handled securely at the final step.
            </p>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <StaticNotice />
          </div>

          {cancelled ? (
            <div className="notice" style={{ marginBottom: '1.5rem' }}>
              <span className="notice__mark">!</span>
              <div>
                <strong>Payment was cancelled.</strong> No charge was taken. Your
                reservation is held temporarily — you can return to it
                {cancelledReference && cancelledToken ? (
                  <>
                    {' '}
                    <Link
                      to={`/book/confirmation/${cancelledReference}?token=${encodeURIComponent(cancelledToken)}`}
                      style={{ textDecoration: 'underline' }}
                    >
                      here
                    </Link>
                  </>
                ) : null}
                .
              </div>
            </div>
          ) : null}

          <div className="stepper" aria-label="Booking progress">
            {STEPS.map((item) => (
              <button
                key={item.number}
                type="button"
                className="step"
                data-state={
                  step === item.number ? 'active' : step > item.number ? 'done' : 'upcoming'
                }
                onClick={() => {
                  if (item.number < step) setStep(item.number)
                }}
                disabled={item.number > step}
                aria-current={step === item.number ? 'step' : undefined}
              >
                <span className="step__num">{item.number}</span>
                <span className="step__label">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="book-layout">
            <div className="book-main">
              {step === 1 ? (
                <section className="book-panel" aria-labelledby="step-dates">
                  <div className="book-panel__head">
                    <h2 id="step-dates">When would you like to arrive?</h2>
                    <span>Step 01</span>
                  </div>

                  {dateError ? (
                    <p className="form-error" role="alert">
                      {dateError}
                    </p>
                  ) : null}
                  {availabilityError ? (
                    <p className="form-error" role="alert">
                      {availabilityError}
                    </p>
                  ) : null}

                  <form className="form" onSubmit={onDatesSubmit}>
                    <div className="form-grid">
                      <div className="field">
                        <label htmlFor="book-checkin">Arrival</label>
                        <input
                          id="book-checkin"
                          type="date"
                          value={checkIn}
                          min={today}
                          onChange={(event) => {
                            const value = event.target.value
                            if (value && nightsBetween(value, checkOut) < 1) {
                              updateDates(value, addDays(value, 1))
                            } else {
                              updateDates(value, checkOut)
                            }
                          }}
                          required
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="book-checkout">Departure</label>
                        <input
                          id="book-checkout"
                          type="date"
                          value={checkOut}
                          min={addDays(checkIn || today, 1)}
                          onChange={(event) => updateDates(checkIn, event.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="book-guests">Guests</label>
                        <span className="field__select-wrap">
                          <select
                            id="book-guests"
                            value={guests}
                            onChange={(event) => {
                              setGuests(Number(event.target.value))
                              setSelectedSlug('')
                            }}
                          >
                            {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => (
                              <option key={count} value={count}>
                                {count} {count === 1 ? 'guest' : 'guests'}
                              </option>
                            ))}
                          </select>
                        </span>
                      </div>
                      <div className="field">
                        <label htmlFor="book-rooms">Rooms</label>
                        <span className="field__select-wrap">
                          <select
                            id="book-rooms"
                            value={roomsCount}
                            onChange={(event) => {
                              setRoomsCount(Number(event.target.value))
                              setSelectedSlug('')
                            }}
                          >
                            {[1, 2, 3, 4].map((count) => (
                              <option key={count} value={count}>
                                {count} {count === 1 ? 'room' : 'rooms'}
                              </option>
                            ))}
                          </select>
                        </span>
                      </div>
                    </div>

                    <div className="form-actions">
                      <p className="field__hint">
                        {nights > 0 ? `${plural(nights, 'night')} · ${plural(guests, 'guest')}` : 'Select your dates'}
                      </p>
                      <button
                        type="submit"
                        className="btn btn--solid"
                        disabled={loadingAvailability}
                      >
                        {loadingAvailability ? 'Checking availability' : 'Check availability'}
                      </button>
                    </div>
                  </form>
                </section>
              ) : null}

              {step === 2 ? (
                <section className="book-panel" aria-labelledby="step-room">
                  <div className="book-panel__head">
                    <h2 id="step-room">Choose your room.</h2>
                    <span>
                      {availability.filter((item) => item.isAvailable).length} available
                    </span>
                  </div>

                  {loadingAvailability ? (
                    <div className="page-loader" role="status" style={{ minHeight: '12rem' }}>
                      <div className="loader-line" />
                      <span className="loader-label">Checking the house</span>
                    </div>
                  ) : availabilityError ? (
                    <p className="form-error" role="alert">
                      {availabilityError}
                    </p>
                  ) : availability.filter((item) => item.isAvailable).length === 0 ? (
                    <div className="empty-state">
                      <h3>No rooms for those dates.</h3>
                      <p>
                        Please try a shorter stay or a different arrival date, or contact
                        reservations and we will look after it personally.
                      </p>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => setStep(1)}
                      >
                        Change dates
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gap: '0.9rem' }}>
                      {availability.map((item) => (
                        <div
                          key={item.room.id}
                          className="book-room"
                          data-selected={selectedSlug === item.room.slug ? 'true' : 'false'}
                          data-unavailable={item.isAvailable ? 'false' : 'true'}
                        >
                          <div className="book-room__media">
                            <SmartImage
                              src={item.room.image}
                              alt={item.room.imageAlt}
                              sizes="180px"
                            />
                          </div>
                          <div className="book-room__body">
                            <h3 className="book-room__name">{item.room.name}</h3>
                            <span className="book-room__meta">
                              {item.room.sizeSqm} m² · {plural(item.room.capacity, 'guest')} ·{' '}
                              {item.room.view}
                            </span>
                            <p className="book-room__desc">{item.room.description}</p>
                            <span
                              className={`availability-pill${
                                item.isAvailable
                                  ? item.availableUnits <= 2
                                    ? ' availability-pill--low'
                                    : ''
                                  : ' availability-pill--out'
                              }`}
                            >
                              {item.isAvailable
                                ? item.availableUnits <= 2
                                  ? `Only ${plural(item.availableUnits, 'room')} left`
                                  : 'Available'
                                : item.isClosed
                                  ? 'Closed for these dates'
                                  : 'Not available for these dates'}
                            </span>
                          </div>
                          <div className="book-room__right">
                            {item.quote ? (
                              <div className="book-room__price">
                                <strong>{money(item.quote.totalCents / 100)}</strong>
                                <span>
                                  {plural(item.quote.nights, 'night')} · incl. taxes
                                </span>
                              </div>
                            ) : null}
                            <button
                              type="button"
                              className={`btn btn--sm ${
                                selectedSlug === item.room.slug ? 'btn--solid' : 'btn--outline'
                              }`}
                              disabled={!item.isAvailable}
                              onClick={() => setSelectedSlug(item.room.slug)}
                            >
                              {selectedSlug === item.room.slug ? 'Selected' : 'Select'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="book-panel__actions">
                    <button type="button" className="btn btn--text" onClick={() => setStep(1)}>
                      ← Change dates
                    </button>
                    <button
                      type="button"
                      className="btn btn--solid"
                      disabled={!selected?.isAvailable}
                      onClick={() => setStep(3)}
                    >
                      Continue to guest details
                    </button>
                  </div>
                </section>
              ) : null}

              {step === 3 ? (
                <section className="book-panel" aria-labelledby="step-guest">
                  <div className="book-panel__head">
                    <h2 id="step-guest">Who is arriving?</h2>
                    <span>Step 03</span>
                  </div>

                  <form className="form" onSubmit={onGuestSubmit} noValidate>
                    <div className="form-grid">
                      <div className={`field${fieldErrors.firstName ? ' field--invalid' : ''}`}>
                        <label htmlFor="guest-first">First name</label>
                        <input
                          id="guest-first"
                          autoComplete="given-name"
                          value={guest.firstName}
                          onChange={(event) =>
                            setGuest((current) => ({ ...current, firstName: event.target.value }))
                          }
                          required
                        />
                        {fieldErrors.firstName ? (
                          <span className="field__error">{fieldErrors.firstName}</span>
                        ) : null}
                      </div>
                      <div className={`field${fieldErrors.lastName ? ' field--invalid' : ''}`}>
                        <label htmlFor="guest-last">Last name</label>
                        <input
                          id="guest-last"
                          autoComplete="family-name"
                          value={guest.lastName}
                          onChange={(event) =>
                            setGuest((current) => ({ ...current, lastName: event.target.value }))
                          }
                          required
                        />
                        {fieldErrors.lastName ? (
                          <span className="field__error">{fieldErrors.lastName}</span>
                        ) : null}
                      </div>
                      <div className={`field${fieldErrors.email ? ' field--invalid' : ''}`}>
                        <label htmlFor="guest-email">Email</label>
                        <input
                          id="guest-email"
                          type="email"
                          autoComplete="email"
                          value={guest.email}
                          onChange={(event) =>
                            setGuest((current) => ({ ...current, email: event.target.value }))
                          }
                          required
                        />
                        {fieldErrors.email ? (
                          <span className="field__error">{fieldErrors.email}</span>
                        ) : null}
                      </div>
                      <div className={`field${fieldErrors.phone ? ' field--invalid' : ''}`}>
                        <label htmlFor="guest-phone">Telephone</label>
                        <input
                          id="guest-phone"
                          type="tel"
                          autoComplete="tel"
                          value={guest.phone}
                          onChange={(event) =>
                            setGuest((current) => ({ ...current, phone: event.target.value }))
                          }
                          required
                        />
                        {fieldErrors.phone ? (
                          <span className="field__error">{fieldErrors.phone}</span>
                        ) : null}
                      </div>
                      <div className="field">
                        <label htmlFor="guest-country">
                          Country <span className="optional">optional</span>
                        </label>
                        <input
                          id="guest-country"
                          autoComplete="country-name"
                          value={guest.country}
                          onChange={(event) =>
                            setGuest((current) => ({ ...current, country: event.target.value }))
                          }
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="guest-arrival">Estimated arrival</label>
                        <span className="field__select-wrap">
                          <select
                            id="guest-arrival"
                            value={guest.arrivalTime}
                            onChange={(event) =>
                              setGuest((current) => ({ ...current, arrivalTime: event.target.value }))
                            }
                          >
                            {ARRIVAL_TIMES.map((time) => (
                              <option key={time} value={time}>
                                {time}
                              </option>
                            ))}
                          </select>
                        </span>
                      </div>
                      <div className="field field--full">
                        <label htmlFor="guest-requests">
                          Anything we should know? <span className="optional">optional</span>
                        </label>
                        <textarea
                          id="guest-requests"
                          rows={4}
                          value={guest.specialRequests}
                          onChange={(event) =>
                            setGuest((current) => ({
                              ...current,
                              specialRequests: event.target.value,
                            }))
                          }
                          placeholder="Dietary requirements, a celebration, an early arrival — anything that would help us prepare."
                        />
                      </div>
                    </div>

                    <div className="book-panel__actions">
                      <button type="button" className="btn btn--text" onClick={() => setStep(2)}>
                        ← Back to rooms
                      </button>
                      <button type="submit" className="btn btn--solid">
                        Review your stay
                      </button>
                    </div>
                  </form>
                </section>
              ) : null}

              {step === 4 && selected ? (
                <section className="book-panel" aria-labelledby="step-review">
                  <div className="book-panel__head">
                    <h2 id="step-review">Review &amp; payment.</h2>
                    <span>Step 04</span>
                  </div>

                  {formError ? (
                    <p className="form-error" role="alert">
                      {formError}
                    </p>
                  ) : null}

                  <div className="review-block">
                    <h3>Your stay</h3>
                    <dl className="review-grid">
                      <div>
                        <dt>Room</dt>
                        <dd>{selected.room.name}</dd>
                      </div>
                      <div>
                        <dt>Dates</dt>
                        <dd>
                          {checkIn} → {checkOut}
                        </dd>
                      </div>
                      <div>
                        <dt>Nights</dt>
                        <dd>{plural(nights, 'night')}</dd>
                      </div>
                      <div>
                        <dt>Party</dt>
                        <dd>
                          {plural(guests, 'guest')} · {plural(roomsCount, 'room')}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="review-block">
                    <h3>Guest</h3>
                    <dl className="review-grid">
                      <div>
                        <dt>Name</dt>
                        <dd>
                          {guest.firstName} {guest.lastName}
                        </dd>
                      </div>
                      <div>
                        <dt>Email</dt>
                        <dd>{guest.email}</dd>
                      </div>
                      <div>
                        <dt>Telephone</dt>
                        <dd>{guest.phone}</dd>
                      </div>
                      <div>
                        <dt>Arrival</dt>
                        <dd>{guest.arrivalTime}</dd>
                      </div>
                      {guest.country ? (
                        <div>
                          <dt>Country</dt>
                          <dd>{guest.country}</dd>
                        </div>
                      ) : null}
                      {guest.specialRequests ? (
                        <div style={{ gridColumn: '1 / -1' }}>
                          <dt>Requests</dt>
                          <dd>{guest.specialRequests}</dd>
                        </div>
                      ) : null}
                    </dl>
                    <button type="button" className="btn btn--text" onClick={() => setStep(3)}>
                      Edit guest details
                    </button>
                  </div>

                  <div className="review-block">
                    <h3>Payment</h3>
                    <div className="payment-options">
                      <div className="payment-option">
                        <span className="payment-option__mark">CARD</span>
                        <div>
                          <strong>Secure card payment</strong>
                          {payment?.configured
                            ? 'You will be redirected to Stripe, our payment provider, to complete the payment in test mode. Your card details are never handled by this website.'
                            : 'Online payment is not configured for this environment. No card details are requested and no charge will be taken; your reservation will be held as Pending for our reservations team.'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <form className="form" onSubmit={onCreateBooking}>
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(event) => setTermsAccepted(event.target.checked)}
                      />
                      <span>
                        I have read and accept the{' '}
                        <Link to="/terms" target="_blank">
                          reservation terms
                        </Link>{' '}
                        and the{' '}
                        <Link to="/privacy" target="_blank">
                          privacy policy
                        </Link>
                        . I understand that this reservation is subject to availability
                        until confirmed.
                      </span>
                    </label>

                    <div className="book-panel__actions">
                      <button type="button" className="btn btn--text" onClick={() => setStep(3)}>
                        ← Back
                      </button>
                      {IS_STATIC_DEMO ? (
                        <a
                          className="btn btn--outline"
                          href={`mailto:${HOTEL.reservations}?subject=${encodeURIComponent('Reservation enquiry')}`}
                        >
                          Enquire by email
                        </a>
                      ) : (
                        <button type="submit" className="btn btn--solid" disabled={submitting}>
                          {submitting
                            ? 'Preparing your reservation'
                            : payment?.configured
                              ? 'Continue to secure payment'
                              : 'Request this reservation'}
                        </button>
                      )}
                    </div>
                  </form>
                </section>
              ) : null}
            </div>

            <aside className="book-summary" aria-label="Booking summary">
              <h2>Your stay</h2>

              {selected ? (
                <div className="book-summary__media">
                  <SmartImage
                    src={selected.room.image}
                    alt={selected.room.imageAlt}
                    sizes="320px"
                  />
                </div>
              ) : null}

              <div className="book-summary__rows">
                <div className="book-summary__row">
                  <span>Arrival</span>
                  <span>{checkIn || '—'}</span>
                </div>
                <div className="book-summary__row">
                  <span>Departure</span>
                  <span>{checkOut || '—'}</span>
                </div>
                <div className="book-summary__row">
                  <span>Nights</span>
                  <span>{nights > 0 ? nights : '—'}</span>
                </div>
                <div className="book-summary__row">
                  <span>Guests</span>
                  <span>
                    {guests} · {roomsCount} {roomsCount === 1 ? 'room' : 'rooms'}
                  </span>
                </div>
                <div className="book-summary__row">
                  <span>Room</span>
                  <span>{selected?.room.name || 'Not yet selected'}</span>
                </div>
              </div>

              {quote ? (
                <>
                  <div className="book-summary__breakdown">
                    <div>
                      <span>
                        {money(quote.nightlyRate / 100)} × {plural(quote.nights, 'night')} ×{' '}
                        {quote.rooms}
                      </span>
                      <span>{money(quote.accommodationCents / 100)}</span>
                    </div>
                    <div>
                      <span>Taxes &amp; service (12%)</span>
                      <span>{money(quote.taxesCents / 100)}</span>
                    </div>
                  </div>
                  <div className="book-summary__total">
                    <span>Total</span>
                    <strong>{money(quote.totalCents / 100)}</strong>
                  </div>
                </>
              ) : (
                <div className="book-summary__empty">
                  {cheapest?.quote
                    ? `From ${money(cheapest.quote.totalCents / 100)} for your dates. Select a room to see the full total.`
                    : 'Choose your dates to see availability and the total for your stay.'}
                </div>
              )}

              <p className="book-summary__note">
                {payment?.configured ? (
                  <>
                    <Icon name="lock" size={12} /> Secure payment by Stripe. No charge is
                    taken until you complete checkout.
                  </>
                ) : (
                  <>
                    <Icon name="lock" size={12} /> Online payment is not configured here.
                    No card is requested and no charge is taken.
                  </>
                )}
              </p>
            </aside>
          </div>
        </div>
      </div>
    </>
  )
}
