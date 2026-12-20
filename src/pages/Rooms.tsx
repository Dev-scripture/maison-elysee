import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, ApiError, type AvailabilityRoom, type Room } from '../lib/api'
import { Seo } from '../lib/Seo'
import { addDays, money, nightsBetween, plural, todayISO } from '../lib/format'
import { SmartImage } from '../components/SmartImage'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Reveal'
import { EmptyState, LoadingState } from '../components/UI'

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price · low to high' },
  { value: 'price-desc', label: 'Price · high to low' },
  { value: 'size-desc', label: 'Largest first' },
]

export function Rooms() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || 'all'
  const sort = params.get('sort') || 'recommended'
  const [rooms, setRooms] = useState<Room[]>([])
  const [categories, setCategories] = useState<{ category: string; count: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [availability, setAvailability] = useState<Record<number, AvailabilityRoom>>({})
  const [availabilityChecked, setAvailabilityChecked] = useState(false)
  const [checking, setChecking] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')

  const today = todayISO()
  const [checkIn, setCheckIn] = useState(params.get('checkIn') || '')
  const [checkOut, setCheckOut] = useState(params.get('checkOut') || '')
  const [guests, setGuests] = useState(Number(params.get('guests') || 2))
  const [roomsCount, setRoomsCount] = useState(Number(params.get('rooms') || 1))

  const datesActive = Boolean(checkIn && checkOut && nightsBetween(checkIn, checkOut) > 0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .getRooms({ category, sort, guests })
      .then((result) => {
        if (!active) return
        setRooms(result.rooms)
        setCategories(result.categories)
      })
      .catch((requestError) => {
        if (!active) return
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'We could not load the rooms just now.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [category, sort, guests])

  useEffect(() => {
    if (!datesActive) {
      setAvailability({})
      setAvailabilityChecked(false)
      setAvailabilityError('')
      return
    }
    let active = true
    setChecking(true)
    setAvailabilityChecked(false)
    setAvailabilityError('')
    api
      .checkAvailability({ checkIn, checkOut, guests, rooms: roomsCount })
      .then((result) => {
        if (!active) return
        const map: Record<number, AvailabilityRoom> = {}
        result.rooms.forEach((item) => {
          map[item.room.id] = item
        })
        setAvailability(map)
        setAvailabilityChecked(true)
      })
      .catch((requestError) => {
        if (!active) return
        setAvailabilityChecked(false)
        setAvailabilityError(
          requestError instanceof ApiError
            ? requestError.message
            : 'We could not check those dates.',
        )
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [checkIn, checkOut, datesActive, guests, roomsCount])

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value && value !== 'all' && value !== 'recommended') next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  function checkDates() {
    if (!checkIn || !checkOut) {
      setAvailabilityError('Choose both an arrival and a departure date.')
      return
    }
    if (nightsBetween(checkIn, checkOut) < 1) {
      setAvailabilityError('Departure must be at least one night after arrival.')
      return
    }
    const next = new URLSearchParams(params)
    next.set('checkIn', checkIn)
    next.set('checkOut', checkOut)
    next.set('guests', String(guests))
    next.set('rooms', String(roomsCount))
    setParams(next, { replace: true })
  }

  function clearDates() {
    setCheckIn('')
    setCheckOut('')
    setAvailabilityError('')
    const next = new URLSearchParams(params)
    ;['checkIn', 'checkOut', 'guests', 'rooms'].forEach((key) => next.delete(key))
    setParams(next, { replace: true })
  }

  const visibleRooms = useMemo(() => {
    if (!datesActive || !availabilityChecked) return rooms
    return rooms.filter((room) => availability[room.id] !== undefined)
  }, [availability, availabilityChecked, datesActive, rooms])

  return (
    <>
      <Seo
        title="Rooms & Suites"
        description="Explore the rooms, suites and villas of Maison Élysée — garden rooms, ocean suites, a presidential suite and the Royal Penthouse on Mahé, Seychelles."
        path="/rooms"
        image="/images/pages/rooms-hero.jpg"
      />

      <section className="page-hero">
        <div className="page-hero__media">
          <SmartImage
            src="/images/pages/rooms-hero.jpg"
            alt="A guest room at the Maison, dressed in warm neutrals"
            sizes="100vw"
            priority
          />
        </div>
        <div className="container page-hero__content">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span aria-current="page">Rooms &amp; Suites</span>
          </nav>
          <h1>Rooms &amp; Suites</h1>
          <p className="page-hero__lede">
            Six ways to stay, each with its own view and its own pace — from a garden
            room for two to the whole top floor of the Maison.
          </p>
        </div>
      </section>

      <section className="section section--ivory section--tight">
        <div className="container">
          <div className="rooms-page__intro">
            <div>
              <span className="eyebrow">The rooms</span>
              <h2 style={{ marginTop: '1rem' }}>
                A room for the way you <span className="italic">travel.</span>
              </h2>
            </div>
            <p>
              Every category is designed around a different kind of stay. Filter by
              character or price, or tell us your dates and we will show you what is
              genuinely available — not merely what is advertised.
            </p>
          </div>
        </div>
      </section>

      <div className="rooms-toolbar">
        <div className="container">
          <div className="filter-bar">
            <div className="chips" role="group" aria-label="Filter by room category">
              <button
                type="button"
                className="chip"
                aria-pressed={category === 'all'}
                onClick={() => updateParam('category', 'all')}
              >
                All rooms
                <span className="chip__count">
                  {categories.reduce((total, item) => total + item.count, 0)}
                </span>
              </button>
              {categories.map((item) => (
                <button
                  type="button"
                  key={item.category}
                  className="chip"
                  aria-pressed={category === item.category.toLowerCase()}
                  onClick={() => updateParam('category', item.category.toLowerCase())}
                >
                  {item.category}
                  <span className="chip__count">{item.count}</span>
                </button>
              ))}
            </div>

            <div className="filter-bar__right">
              <span className="result-count" aria-live="polite">
                {loading
                  ? 'Loading'
                  : checking
                    ? 'Checking dates'
                    : `${visibleRooms.length} ${visibleRooms.length === 1 ? 'room' : 'rooms'}`}
                {datesActive && !checking ? ' for your dates' : ''}
              </span>
              <label className="select-inline">
                Sort
                <select
                  value={sort}
                  onChange={(event) => updateParam('sort', event.target.value)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="rooms-toolbar__dates">
            <label>
              Arrival
              <input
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
              />
            </label>
            <label>
              Departure
              <input
                type="date"
                value={checkOut}
                min={checkIn ? addDays(checkIn, 1) : addDays(today, 1)}
                onChange={(event) => setCheckOut(event.target.value)}
              />
            </label>
            <label>
              Guests
              <select
                value={guests}
                onChange={(event) => setGuests(Number(event.target.value))}
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Rooms
              <select
                value={roomsCount}
                onChange={(event) => setRoomsCount(Number(event.target.value))}
              >
                {[1, 2, 3, 4].map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn--solid btn--sm" onClick={checkDates}>
              {checking ? 'Checking' : 'Check availability'}
            </button>
            {datesActive || checkIn || checkOut ? (
              <button type="button" className="btn btn--text" onClick={clearDates}>
                Clear
              </button>
            ) : null}
          </div>

          {availabilityError ? (
            <p className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
              {availabilityError}
            </p>
          ) : null}
        </div>
      </div>

      <section className="rooms-list section--ivory">
        <div className="container">
          {loading ? (
            <LoadingState label="Preparing the rooms" />
          ) : error ? (
            <EmptyState title="The rooms are momentarily out of view.">{error}</EmptyState>
          ) : visibleRooms.length === 0 ? (
            <div className="rooms-list__empty">
              <EmptyState
                title="No rooms match those details."
                action={
                  <button type="button" className="btn btn--outline btn--sm" onClick={clearDates}>
                    Clear dates
                  </button>
                }
              >
                Try a different date range or party size, or speak with our reservations
                team who can arrange connecting rooms and longer stays.
              </EmptyState>
            </div>
          ) : (
            visibleRooms.map((room, index) => {
              const state = availability[room.id]
              const unavailable = datesActive && state && !state.isAvailable
              const nights = datesActive ? nightsBetween(checkIn, checkOut) : 0
              const bookHref = `/book?room=${room.slug}${
                datesActive
                  ? `&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&rooms=${roomsCount}`
                  : ''
              }`
              return (
                <Reveal key={room.id} as="article" className="room-row" delay={index * 0.03}>
                  <Link to={`/rooms/${room.slug}`} className="room-row__media" aria-label={room.name}>
                    <SmartImage
                      src={room.image}
                      alt={room.imageAlt}
                      sizes="(max-width: 700px) 100vw, 55vw"
                      className="media--hover"
                    />
                  </Link>
                  <div className="room-row__body">
                    <span className="room-row__kicker">
                      {String(index + 1).padStart(2, '0')} · {room.category}
                    </span>
                    <h2 className="room-row__name">
                      <Link to={`/rooms/${room.slug}`}>{room.name}</Link>
                    </h2>
                    <p className="room-row__desc">{room.description}</p>

                    <dl className="room-row__specs">
                      <div className="room-row__spec">
                        <dt>Size</dt>
                        <dd>{room.sizeSqm} m²</dd>
                      </div>
                      <div className="room-row__spec">
                        <dt>Guests</dt>
                        <dd>{plural(room.capacity, 'guest')}</dd>
                      </div>
                      <div className="room-row__spec">
                        <dt>Bed</dt>
                        <dd>{room.beds}</dd>
                      </div>
                      <div className="room-row__spec">
                        <dt>View</dt>
                        <dd>{room.view}</dd>
                      </div>
                    </dl>

                    {datesActive && state ? (
                      <span
                        className={`availability-pill${
                          unavailable
                            ? ' availability-pill--out'
                            : state.availableUnits <= 2
                              ? ' availability-pill--low'
                              : ''
                        }`}
                      >
                        {unavailable
                          ? 'Not available for these dates'
                          : state.availableUnits <= 2
                            ? `Only ${plural(state.availableUnits, 'room')} left`
                            : 'Available for your dates'}
                      </span>
                    ) : (
                      <span className="availability-pill">Available year-round</span>
                    )}

                    <div className="room-row__foot">
                      <div className="room-row__price">
                        <strong>{money(room.price)}</strong>
                        <span>per night · taxes included at checkout</span>
                        {datesActive && state?.quote ? (
                          <span>
                            {money(state.quote.totalCents / 100)} for {plural(nights, 'night')}
                          </span>
                        ) : null}
                      </div>
                      <div className="room-row__actions">
                        <Link to={`/rooms/${room.slug}`} className="btn btn--outline btn--sm">
                          View details
                        </Link>
                        {unavailable ? (
                          <button type="button" className="btn btn--solid btn--sm" disabled>
                            Unavailable
                          </button>
                        ) : (
                          <Link to={bookHref} className="btn btn--solid btn--sm">
                            Book now
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </Reveal>
              )
            })
          )}
        </div>
      </section>

      <section className="section section--beige section--tight">
        <div className="container">
          <div className="dining-page__note">
            <div>
              <span className="eyebrow">A note on staying</span>
              <h2 style={{ marginTop: '0.75rem', fontSize: 'clamp(1.8rem, 3vw, 2.6rem)' }}>
                Longer stays, connecting rooms, a private house.
              </h2>
              <p style={{ marginTop: '0.75rem' }}>
                For stays beyond thirty nights, family combinations or a full-estate
                buyout, our reservations team will arrange everything personally.
              </p>
            </div>
            <Link to="/contact" className="btn btn--outline">
              Speak with reservations
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
