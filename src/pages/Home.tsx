import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Room } from '../lib/api'
import { DINING, EXPERIENCES, GALLERY, STATS, HOTEL } from '../data/content'
import { Seo } from '../lib/Seo'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { money, plural } from '../lib/format'
import { BookingBar } from '../components/BookingBar'
import { SmartImage } from '../components/SmartImage'
import { Reveal } from '../components/Reveal'
import { Icon } from '../components/Icon'
import { Lightbox } from '../components/Lightbox'
import { Testimonials } from '../components/Testimonials'
import { SectionHead } from '../components/UI'

export function Home() {
  const heroRef = useRef<HTMLElement>(null)
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomsError, setRoomsError] = useState(false)
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    api
      .getRooms()
      .then((result) => {
        if (!active) return
        setRooms(result.rooms.filter((room) => room.featured).slice(0, 4))
      })
      .catch(() => {
        if (active) setRoomsError(true)
      })
    return () => {
      active = false
    }
  }, [])

  useLayoutEffect(() => {
    if (!heroRef.current || prefersReducedMotion()) return
    const context = gsap.context(() => {
      gsap.fromTo(
        '.hero__media img',
        { scale: 1.07 },
        { scale: 1, duration: 2.8, ease: 'power2.out' },
      )
      const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
      timeline
        .from('.hero__eyebrow', { opacity: 0, y: 14, duration: 0.8 })
        .from('.hero-line > span', { yPercent: 115, duration: 1.15, stagger: 0.1 }, '-=0.45')
        .from('.hero__sub', { opacity: 0, y: 18, duration: 0.9 }, '-=0.7')
        .from('.hero__actions', { opacity: 0, y: 18, duration: 0.8 }, '-=0.6')
        .from('.hero__meta, .hero__scroll', { opacity: 0, duration: 0.9 }, '-=0.5')
    }, heroRef)
    return () => context.revert()
  }, [])

  return (
    <>
      <Seo
        title="Maison Élysée — An Experience Beyond Expectations"
        description="A private five-star resort on the island of Mahé, Seychelles. Thirty-four suites and villas, three restaurants, a spa and a private beach."
        path="/"
      />

      <section className="hero" ref={heroRef}>
        <div className="hero__media">
          <SmartImage
            src="/images/hero/maison-elysee.jpg"
            alt="Maison Élysée at dusk: a torch-lit pool framed by palms above the Indian Ocean"
            sizes="100vw"
            priority
            objectPosition="center 55%"
          />
        </div>

        <div className="container hero__content">
          <span className="hero__eyebrow">Mahé · Seychelles — Est. 1998</span>
          <h1 className="hero__title">
            <span className="hero-line">
              <span>Where Luxury</span>
            </span>
            <span className="hero-line">
              <span>
                <em>Finds</em> Its Meaning.
              </span>
            </span>
          </h1>
          <p className="hero__sub">
            Discover an exceptional world of comfort, refined hospitality and
            unforgettable experiences — on a private estate where the Indian Ocean is
            never far from view.
          </p>
          <div className="hero__actions">
            <Link to="/rooms" className="btn btn--light">
              Explore the hotel
            </Link>
            <Link to="/book" className="btn btn--outline-light">
              Reserve your stay
            </Link>
          </div>
        </div>

        <span className="hero__meta">4°40′ S · 55°29′ E — Indian Ocean</span>
        <span className="hero__scroll">Scroll to discover</span>
      </section>

      <div className="container">
        <Reveal y={24}>
          <BookingBar overlap />
        </Reveal>
      </div>

      <section className="section section--ivory welcome">
        <div className="container">
          <div className="welcome__top">
            <Reveal>
              <span className="eyebrow">01 — The Maison</span>
              <h2 className="welcome__heading">
                An Art of Living, <em>Perfected.</em>
              </h2>
            </Reveal>
            <Reveal className="welcome__copy" delay={0.12}>
              <p>
                There are hotels that impress, and houses that remember you. Maison
                Élysée is the second kind.
              </p>
              <p>
                Thirty-four suites and villas are set among frangipani gardens above a
                private beach on Mahé. Days here find their own rhythm: breakfast under
                the tamarind trees, a long swim, the quiet ritual of dinner as the light
                goes. Nothing is rushed, and very little is asked of you.
              </p>
              <Link to="/about" className="text-link">
                Our story <Icon name="arrowRight" size={14} />
              </Link>
            </Reveal>
          </div>

          <div className="welcome__gallery">
            <Reveal className="welcome__image-a" clip>
              <SmartImage
                src="/images/hero/welcome-architecture.jpg"
                alt="The Maison's pale stone façade behind frangipani trees"
                sizes="(max-width: 900px) 100vw, 58vw"
              />
              <span className="image-caption">
                <span>The main house, from the garden</span>
                <span>Pointe d’Élysée</span>
              </span>
            </Reveal>

            <Reveal className="welcome__note" delay={0.15}>
              <strong>“A house that has been expecting you.”</strong>
              <span>
                The estate was never built to be a hotel. It still behaves like a home —
                only one with a spa, a cellar and four hundred metres of sand.
              </span>
            </Reveal>

            <Reveal className="welcome__image-b" delay={0.08} clip>
              <SmartImage
                src="/images/hero/welcome-interior.jpg"
                alt="A quiet guest room corner in warm afternoon light"
                sizes="(max-width: 900px) 50vw, 24vw"
              />
            </Reveal>
          </div>

          <div className="stats">
            {STATS.map((stat) => (
              <div className="stat" key={stat.label}>
                <span className="stat__value">{stat.value}</span>
                <span className="stat__label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--forest rooms-feature">
        <div className="container">
          <SectionHead
            eyebrow="02 — Rooms & Suites"
            title={
              <>
                Rest, <span className="italic">considered.</span>
              </>
            }
            aside={
              <>
                <p>
                  Each room opens to something worth looking at: a garden, the sea, or
                  the long horizon from a private terrace. No two are quite the same.
                </p>
                <Link to="/rooms" className="text-link">
                  View all rooms <Icon name="arrowRight" size={14} />
                </Link>
              </>
            }
          />

          {roomsError ? (
            <div className="empty-state">
              <h3>Our rooms are resting for a moment.</h3>
              <p>
                We could not load availability just now. Please try again, or write to{' '}
                <a href={`mailto:${HOTEL.reservations}`}>{HOTEL.reservations}</a>.
              </p>
            </div>
          ) : rooms.length === 0 ? (
            <div className="page-loader" role="status">
              <div className="loader-line" />
              <span className="loader-label">Preparing the rooms</span>
            </div>
          ) : (
            <div className="rooms-feature__grid">
              {rooms.map((room, index) => (
                <Reveal className="rooms-feature__item" key={room.id} delay={index * 0.05}>
                  <article className="room-card">
                    <Link
                      to={`/rooms/${room.slug}`}
                      className="room-card__media"
                      aria-label={`View ${room.name}`}
                    >
                      <SmartImage
                        src={room.image}
                        alt={room.imageAlt}
                        sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 45vw"
                        className="media--hover"
                      />
                      <span className="room-card__index">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </Link>
                    <div className="room-card__body">
                      <div className="room-card__top">
                        <h3 className="room-card__name">
                          <Link to={`/rooms/${room.slug}`}>{room.name}</Link>
                        </h3>
                      </div>
                      <span className="room-card__tagline">{room.tagline}</span>
                      <p className="room-card__desc">{room.description}</p>
                      <div className="room-card__meta">
                        <span>{room.sizeSqm} m²</span>
                        <span>{plural(room.capacity, 'guest')}</span>
                        <span>{room.view}</span>
                      </div>
                      <div className="room-card__foot">
                        <div className="room-card__price">
                          <strong>{money(room.price)}</strong>
                          <span>per night</span>
                        </div>
                        <div className="room-card__actions">
                          <Link to={`/rooms/${room.slug}`} className="text-link">
                            View details
                          </Link>
                          <Link to={`/book?room=${room.slug}`} className="text-link">
                            Book now
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}

          <div className="rooms-feature__foot">
            <Link to="/rooms" className="btn btn--outline-light">
              Explore all rooms &amp; suites
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--ivory dining-feature">
        <div className="container">
          <div className="dining-feature__top">
            <Reveal>
              <span className="eyebrow">03 — Dining</span>
              <h2>
                A Taste of <em>Extraordinary.</em>
              </h2>
            </Reveal>
            <Reveal className="dining-feature__intro" delay={0.1}>
              <p>
                Three rooms, three moods: the candlelit formality of the main house, the
                barefoot generosity of the garden, and the last light at Azure. All of
                them cook the island first.
              </p>
              <Link to="/dining" className="text-link">
                Discover the restaurants <Icon name="arrowRight" size={14} />
              </Link>
            </Reveal>
          </div>

          <div className="dining-feature__grid">
            {DINING.map((restaurant) => (
              <Reveal className="dining-card" key={restaurant.slug}>
                <Link to={`/dining#${restaurant.slug}`} className="dining-card__media">
                  <SmartImage
                    src={restaurant.image}
                    alt={restaurant.imageAlt}
                    sizes="(max-width: 700px) 100vw, 45vw"
                    className="media--hover"
                  />
                </Link>
                <div className="dining-card__body">
                  <div className="dining-card__kicker">
                    <span>{restaurant.kicker}</span>
                    <span>{restaurant.setting}</span>
                  </div>
                  <h3 className="dining-card__name">
                    <Link to={`/dining#${restaurant.slug}`}>{restaurant.name}</Link>
                  </h3>
                  <p className="dining-card__desc">{restaurant.description}</p>
                  <p className="dining-card__hours">{restaurant.hours}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="dining-chef">
            <div className="dining-chef__media">
              <SmartImage
                src="/images/dining/chef.jpg"
                alt="A delicate seafood course finished with herbs"
                sizes="(max-width: 900px) 100vw, 40vw"
              />
            </div>
            <div className="dining-chef__quote">
              <span className="eyebrow">From the kitchen</span>
              <blockquote>
                “We cook what the island gives us that morning. The menu is written after
                the boats come in — never before.”
              </blockquote>
              <cite>Lucien Roche · Executive Chef</cite>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section--forest section--flush">
        <div className="exp-intro">
          <div className="exp-intro__media">
            <SmartImage
              src="/images/experiences/experiences-hero.jpg"
              alt="Turquoise infinity pool above the reef"
              sizes="100vw"
            />
          </div>
          <div className="container exp-intro__content">
            <Reveal>
              <span className="eyebrow">04 — Experiences</span>
              <h2>
                Days, <em className="italic">composed.</em>
              </h2>
            </Reveal>
            <Reveal className="exp-intro__copy" delay={0.1}>
              <p>
                A private beach, a spa in the garden, a pool that meets the horizon. And
                behind them, a concierge team who would rather arrange the unexpected.
              </p>
              <Link to="/experiences" className="text-link">
                Explore the estate <Icon name="arrowRight" size={14} />
              </Link>
            </Reveal>
          </div>
        </div>

        <div className="container">
          <div className="exp-mosaic">
            {EXPERIENCES.map((experience) => (
              <Link
                to={`/experiences#${experience.slug}`}
                className="exp-tile"
                key={experience.slug}
                aria-label={`${experience.title} — ${experience.kicker}`}
              >
                <span className="exp-tile__media">
                  <SmartImage
                    src={experience.image}
                    alt={experience.imageAlt}
                    sizes="(max-width: 700px) 100vw, 45vw"
                  />
                </span>
                <span className="exp-tile__content">
                  <span className="exp-tile__num">{experience.number}</span>
                  <span className="exp-tile__kicker">{experience.kicker}</span>
                  <span className="exp-tile__title">{experience.title}</span>
                  <span className="exp-tile__desc">{experience.description}</span>
                  <span className="exp-tile__link">
                    Discover <Icon name="arrowRight" size={13} />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ivory">
        <div className="container">
          <SectionHead
            eyebrow="05 — A Visual Journey"
            title={
              <>
                The Maison, <span className="italic">unhurried.</span>
              </>
            }
            aside={
              <>
                <p>
                  A few frames from the estate — architecture, water, the table, and the
                  particular light that arrives before rain.
                </p>
                <Link to="/gallery" className="text-link">
                  View the full gallery <Icon name="arrowRight" size={14} />
                </Link>
              </>
            }
          />

          <div className="gallery-feature__grid">
            {GALLERY.slice(0, 6).map((image, index) => (
              <button
                type="button"
                className="gallery-feature__item"
                key={image.src}
                onClick={() => setGalleryIndex(index)}
                aria-label={`Open photograph: ${image.caption}`}
              >
                <SmartImage
                  src={image.src}
                  alt={image.alt}
                  sizes="(max-width: 700px) 100vw, 30vw"
                  className="media--hover"
                />
                <span className="gallery-feature__label">{image.category}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--beige testimonials-section">
        <div className="container">
          <div className="testimonials-section__head">
            <span className="eyebrow">06 — Guest Impressions</span>
            <h2 className="display--md">
              In their <span className="italic">words.</span>
            </h2>
          </div>
          <Testimonials />
        </div>
      </section>

      <section className="final-cta">
        <div className="final-cta__media">
          <SmartImage
            src="/images/hero/final-cta.jpg"
            alt="Sunset reflected in the resort pool beneath palms"
            sizes="100vw"
          />
        </div>
        <Reveal className="container final-cta__content">
          <span className="eyebrow">Your stay</span>
          <h2>Your Extraordinary Stay Awaits.</h2>
          <p>
            Allow us to make your next escape unforgettable — a room held, a table by the
            water, and the island at your own pace.
          </p>
          <Link to="/book" className="btn btn--light">
            Reserve your stay
          </Link>
          <p className="final-cta__contact">
            Or speak with reservations on{' '}
            <a href={`tel:${HOTEL.phone.replace(/\s/g, '')}`}>{HOTEL.phone}</a>
          </p>
        </Reveal>
      </section>

      {galleryIndex !== null ? (
        <Lightbox
          items={GALLERY}
          index={galleryIndex}
          onClose={() => setGalleryIndex(null)}
          onIndexChange={setGalleryIndex}
        />
      ) : null}
    </>
  )
}
