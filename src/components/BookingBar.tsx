import { useId, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, nightsBetween, todayISO } from '../lib/format'

interface BookingBarProps {
  overlap?: boolean
  initial?: {
    checkIn?: string
    checkOut?: string
    guests?: number
    rooms?: number
  }
  submitLabel?: string
}

export function BookingBar({ overlap = false, initial, submitLabel = 'Check availability' }: BookingBarProps) {
  const navigate = useNavigate()
  const id = useId()
  const today = todayISO()

  const [checkIn, setCheckIn] = useState(initial?.checkIn || addDays(today, 14))
  const [checkOut, setCheckOut] = useState(initial?.checkOut || addDays(today, 17))
  const [guests, setGuests] = useState(initial?.guests || 2)
  const [rooms, setRooms] = useState(initial?.rooms || 1)
  const [error, setError] = useState('')

  const minCheckOut = useMemo(() => addDays(checkIn || today, 1), [checkIn, today])

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!checkIn || !checkOut) {
      setError('Please choose your arrival and departure dates.')
      return
    }
    if (nightsBetween(checkIn, checkOut) < 1) {
      setError('Departure must be at least one night after arrival.')
      return
    }
    setError('')
    const params = new URLSearchParams({
      checkIn,
      checkOut,
      guests: String(guests),
      rooms: String(rooms),
    })
    navigate(`/book?${params.toString()}`)
  }

  return (
    <form className={`booking-bar${overlap ? ' booking-bar--overlap' : ''}`} onSubmit={onSubmit} aria-label="Check room availability">
      <div className="booking-bar__field">
        <label htmlFor={`${id}-in`}>Arrival</label>
        <input
          id={`${id}-in`}
          type="date"
          value={checkIn}
          min={today}
          onChange={(event) => {
            const value = event.target.value
            setCheckIn(value)
            if (value && nightsBetween(value, checkOut) < 1) {
              setCheckOut(addDays(value, 1))
            }
          }}
          required
        />
      </div>

      <div className="booking-bar__field">
        <label htmlFor={`${id}-out`}>Departure</label>
        <input
          id={`${id}-out`}
          type="date"
          value={checkOut}
          min={minCheckOut}
          onChange={(event) => setCheckOut(event.target.value)}
          required
        />
      </div>

      <div className="booking-bar__field booking-bar__field--select">
        <label htmlFor={`${id}-guests`}>Guests</label>
        <select
          id={`${id}-guests`}
          value={guests}
          onChange={(event) => setGuests(Number(event.target.value))}
        >
          {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'guest' : 'guests'}
            </option>
          ))}
        </select>
      </div>

      <div className="booking-bar__field booking-bar__field--select">
        <label htmlFor={`${id}-rooms`}>Rooms</label>
        <select
          id={`${id}-rooms`}
          value={rooms}
          onChange={(event) => setRooms(Number(event.target.value))}
        >
          {[1, 2, 3, 4].map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'room' : 'rooms'}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="booking-bar__submit">
        {submitLabel}
      </button>

      {error ? (
        <p className="booking-bar__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="booking-bar__note" aria-hidden="true">
        <span>Best available rate</span>
        <span>No booking fees</span>
        <span>Secure payment by Stripe</span>
      </div>
    </form>
  )
}
