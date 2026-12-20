import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError, type Room } from '../lib/api'
import { Seo } from '../lib/Seo'
import { addDays, money, nightsBetween, plural, todayISO } from '../lib/format'
import { SmartImage } from '../components/SmartImage'
import { Icon } from '../components/Icon'
import { Lightbox } from '../components/Lightbox'
import { EmptyState, LoadingState } from '../components/UI'
import { Reveal } from '../components/Reveal'

export function RoomDetail() {
  const { slug = '' } = useParams()
  const [room, setRoom] = useState<Room | null>(null)
  const [related, setRelated] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)

  const today = todayISO()
  const [checkIn, setCheckIn] = useState(addDays(today, 14))
  const [checkOut, setCheckOut] = useState(addDays(today, 17))
  const [guests, setGuests] = useState(2)
  const [roomsCount, setRoomsCount] = useState(1)
  const [checking, setChecking] = useState(false)
  const [stay, setStay] = useState<{
    available: boolean
    total: number
    nights: number
    message: string
  } | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setStay(null)
    api
      .getRoom(slug)
      .then((result) => {
        if (!active) return
        setRoom(result.room)
        setRelated(result.related)
        setGuests(Math.min(2, result.room.capacity))
        document.title = `${result.room.name} — Maison Élysée`
      })
      .catch((requestError) => {
        if (!active) return
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'We could not load this room.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  const gallery = useMemo(() => {
    if (!room) return []
    return [
      { src: room.image, alt: room.imageAlt, caption: room.name },
      ...room.gallery.map((image) => ({ src: image.src, alt: image.alt, caption: room.name })),
    ]
  }, [room])

  async function checkStay(event?: FormEvent) {
    event?.preventDefault()
    if (!room) return
    if (nightsBetween(checkIn, checkOut) < 1) {
      setStay({ available: false, total: 0, nights: 0, message: 'Departure must be after arrival.' })
      return
    }
    setChecking(true)
    setStay(null)
    try {
      const result = await api.checkAvailability({
        checkIn,
        checkOut,
        guests,
        rooms: roomsCount,
      })
      const match = result.rooms.find((item) => item.room.id === room.id)
      if (!match) {
        setStay({
          available: false,
          total: 0,
          nights: nightsBetween(checkIn, checkOut),
          message: `This room accommodates ${plural(room.capacity, 'guest')} per room. Please add a room or choose a larger category.`,
        })
      } else {
        setStay({
          available: match.isAvailable,
          total: match.quote ? match.quote.totalCents / 100 : 0,
          nights: match.quote?.nights || nightsBetween(checkIn, checkOut),
          message: match.isAvailable
            ? match.availableUnits <= 2
              ? `Only ${plural(match.availableUnits, 'room')} left for these dates.`
              : 'Available for your dates.'
            : match.isClosed
              ? 'This category is closed for the selected dates.'
              : 'Those dates are no longer available for this room.',
        })
      }
    } catch (requestError) {
      setStay({
        available: false,
        total: 0,
        nights: nightsBetween(checkIn, checkOut),
        message:
          requestError instanceof ApiError
            ? requestError.message
            : 'We could not check those dates.',
      })
    } finally {
      setChecking(false)
    }
  }

  const bookHref = room
    ? `/book?room=${room.slug}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&rooms=${roomsCount}`
    : '/book'

  if (loading) {
    return (
      <div className="page--offset">
        <LoadingState label="Opening the room" />
      </div>
    )
  }

  if (error || !room) {
    return (
      <div className="page--offset">
        <div className="container" style={{ paddingBlock: '6rem' }}>
          <EmptyState
            title="That room could not be found."
            action={
              <Link to="/rooms" className="btn btn--outline">
                Back to all rooms
              </Link>
            }
          >
            {error || 'The room may have been renamed or taken off sale.'}
          </EmptyState>
        </div>
      </div>
    )
  }

  return (
    <>
      <Seo
        title={`${room.name} — ${room.category}`}
        description={`${room.description} ${room.sizeSqm} m², ${room.beds}, ${room.view} view. From ${money(room.price)} per night.`}
        path={`/rooms/${room.slug}`}
        image={room.image}
      />

      <section className="room-hero">
        <div className="room-hero__media">
          <SmartImage
            src={room.image}
            alt={room.imageAlt}
            sizes="100vw"
            priority
            objectPosition="center 55%"
          />
        </div>
        <div className="container room-hero__content">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/rooms">Rooms &amp; Suites</Link>
            <span>/</span>
            <span aria-current="page">{room.name}</span>
          </nav>
          <span className="room-hero__kicker">
            {room.category} · {room.sizeSqm} m²
          </span>
          <h1>{room.name}</h1>
          <p className="room-hero__tagline">{room.tagline}</p>
        </div>
      </section>

      <div className="container">
        <div className="room-specs">
          <div className="room-specs__item">
            <span className="room-specs__label">Size</span>
            <span className="room-specs__value">{room.sizeSqm} m²</span>
          </div>
          <div className="room-specs__item">
            <span className="room-specs__label">Guests</span>
            <span className="room-specs__value">Up to {room.capacity}</span>
          </div>
          <div className="room-specs__item">
            <span className="room-specs__label">Bed</span>
            <span className="room-specs__value">{room.beds}</span>
          </div>
          <div className="room-specs__item">
            <span className="room-specs__label">View</span>
            <span className="room-specs__value">{room.view}</span>
          </div>
          <div className="room-specs__item">
            <span className="room-specs__label">From</span>
            <span className="room-specs__value">{money(room.price)} / night</span>
          </div>
        </div>
      </div>

      <div className="container room-detail">
        <div className="room-detail__main">
          <Reveal className="room-detail__intro">
            <span className="eyebrow">The room</span>
            <h2>{room.tagline}</h2>
            <div className="room-detail__prose">
              {room.longDescription
                .split('\n\n')
                .filter(Boolean)
                .map((paragraph) => (
                  <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                ))}
            </div>
          </Reveal>

          <Reveal className="room-detail__amenities">
            <span className="eyebrow">In the room</span>
            <h3>Everything, quietly considered.</h3>
            <ul className="amenities-list">
              {room.amenities.map((amenity) => (
                <li key={amenity}>{amenity}</li>
              ))}
            </ul>
          </Reveal>

          <Reveal>
            <span className="eyebrow">The gallery</span>
            <h3 style={{ margin: '0.9rem 0 1.5rem' }}>A closer look.</h3>
            <div className="room-gallery">
              {gallery.map((image, index) => (
                <button
                  type="button"
                  key={`${image.src}-${index}`}
                  className="room-gallery__item"
                  onClick={() => setGalleryIndex(index)}
                  aria-label={`Open photograph ${index + 1}: ${image.alt}`}
                >
                  <SmartImage
                    src={image.src}
                    alt={image.alt}
                    sizes="(max-width: 700px) 100vw, 40vw"
                    className="media--hover"
                  />
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <aside className="booking-card" aria-label="Check availability for this room">
          <div className="booking-card__head">
            <div className="booking-card__price">
              <strong>{money(room.price)}</strong>
              <span>per night · taxes at checkout</span>
            </div>
            <span className="availability-pill">Best rate</span>
          </div>

          <form className="booking-card__form" onSubmit={checkStay}>
            <div className="booking-card__row">
              <div className="field">
                <label htmlFor="room-checkin">Arrival</label>
                <input
                  id="room-checkin"
                  type="date"
                  value={checkIn}
                  min={today}
                  onChange={(event) => {
                    const value = event.target.value
                    setCheckIn(value)
                    setStay(null)
                    if (value && nightsBetween(value, checkOut) < 1) {
                      setCheckOut(addDays(value, 1))
                    }
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="room-checkout">Departure</label>
                <input
                  id="room-checkout"
                  type="date"
                  value={checkOut}
                  min={addDays(checkIn || today, 1)}
                  onChange={(event) => {
                    setCheckOut(event.target.value)
                    setStay(null)
                  }}
                />
              </div>
            </div>

            <div className="booking-card__row">
              <div className="field">
                <label htmlFor="room-guests">Guests</label>
                <select
                  id="room-guests"
                  value={guests}
                  onChange={(event) => {
                    setGuests(Number(event.target.value))
                    setStay(null)
                  }}
                >
                  {Array.from({ length: room.capacity }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'guest' : 'guests'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="room-count">Rooms</label>
                <select
                  id="room-count"
                  value={roomsCount}
                  onChange={(event) => {
                    setRoomsCount(Number(event.target.value))
                    setStay(null)
                  }}
                >
                  {[1, 2, 3, 4].map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'room' : 'rooms'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn--outline btn--wide" disabled={checking}>
              {checking ? 'Checking availability' : 'Check availability'}
            </button>
          </form>

          {stay ? (
            <>
              <p
                className={`availability-pill${stay.available ? '' : ' availability-pill--out'}`}
                role="status"
              >
                {stay.message}
              </p>
              {stay.available ? (
                <div className="booking-card__total">
                  <span>{plural(stay.nights, 'night')} · total</span>
                  <strong>{money(stay.total)}</strong>
                </div>
              ) : null}
            </>
          ) : null}

          {stay?.available ? (
            <Link to={bookHref} className="btn btn--solid btn--wide">
              Reserve this room
            </Link>
          ) : (
            <Link to={bookHref} className="btn btn--solid btn--wide">
              Continue to booking
            </Link>
          )}

          <p className="booking-card__note">
            No payment is taken until you reach the secure checkout. Rates include
            breakfast and taxes are added at the final step.
          </p>
        </aside>
      </div>

      <section className="section--ivory">
        <div className="container room-detail__related">
          <span className="eyebrow">You may also like</span>
          <h2 style={{ marginTop: '0.9rem' }}>Other rooms in the Maison.</h2>
          <div className="related-grid">
            {related.map((item) => (
              <article key={item.id}>
                <Link to={`/rooms/${item.slug}`}>
                  <SmartImage
                    src={item.image}
                    alt={item.imageAlt}
                    sizes="(max-width: 700px) 100vw, 30vw"
                    className="media--hover"
                  />
                </Link>
                <h3>
                  <Link to={`/rooms/${item.slug}`}>{item.name}</Link>
                </h3>
                <p>
                  {item.sizeSqm} m² · {plural(item.capacity, 'guest')} · from{' '}
                  {money(item.price)}
                </p>
              </article>
            ))}
          </div>
          <div style={{ marginTop: '2.5rem' }}>
            <Link to="/rooms" className="text-link">
              View all rooms <Icon name="arrowRight" size={14} />
            </Link>
          </div>
        </div>
      </section>

      {galleryIndex !== null ? (
        <Lightbox
          items={gallery}
          index={galleryIndex}
          onClose={() => setGalleryIndex(null)}
          onIndexChange={setGalleryIndex}
        />
      ) : null}
    </>
  )
}
