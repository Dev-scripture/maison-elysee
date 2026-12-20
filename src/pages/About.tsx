import { Link } from 'react-router-dom'
import { TIMELINE, VALUES } from '../data/content'
import { Seo } from '../lib/Seo'
import { SmartImage } from '../components/SmartImage'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Reveal'

export function About() {
  return (
    <>
      <Seo
        title="About the Maison"
        description="The story of Maison Élysée — a private estate on Mahé, Seychelles, opened as a thirty-four-room house in 1998 and still run with the instincts of a home."
        path="/about"
        image="/images/pages/about-hero.jpg"
      />

      <section className="page-hero">
        <div className="page-hero__media">
          <SmartImage
            src="/images/pages/about-hero.jpg"
            alt="The resort's white façades framed by palms"
            sizes="100vw"
            priority
          />
        </div>
        <div className="container page-hero__content">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span aria-current="page">About</span>
          </nav>
          <h1>About the Maison</h1>
          <p className="page-hero__lede">
            A private house on Mahé, opened to guests in 1998. Thirty-four rooms, one
            family, and a belief that hospitality is an art of small things.
          </p>
        </div>
      </section>

      <section className="section section--ivory section--tight">
        <div className="container">
          <div className="about-intro">
            <div>
              <span className="eyebrow">Our story</span>
              <h2 style={{ marginTop: '1rem' }}>
                A house with a long <span className="italic">memory.</span>
              </h2>
            </div>
            <p>
              Maison Élysée began as a private colonial-era house above Anse d’Élysée. It
              was never intended to become a hotel; it became one because guests refused
              to leave. That instinct — to treat people as friends of the house — still
              governs everything we do.
            </p>
          </div>

          <div className="about-story">
            <Reveal className="about-story__image-a" clip>
              <SmartImage
                src="/images/about/story.jpg"
                alt="The garden path leading down to the resort"
                sizes="(max-width: 700px) 100vw, 55vw"
              />
              <span className="image-caption">
                <span>The garden path, early morning</span>
                <span>Anse d’Élysée</span>
              </span>
            </Reveal>

            <Reveal className="about-story__copy" delay={0.08}>
              <p>
                The house was built in the 1940s by a family of vanilla growers. When we
                found it, the gardens had grown over and the veranda looked straight into
                the sea. We kept the bones — the coral stone, the high ceilings, the
                tamarind trees — and added only what a house needs to be lived in.
              </p>
              <p>
                Over the years, twelve rooms became thirty-four. A spa arrived in the
                garden; a pool was set at the edge of the estate; six villas were built
                among the palms. But the scale stayed deliberately small. We know how many
                guests are in residence at any moment, and we prefer it that way.
              </p>
              <p>
                The Maison is still family-owned, still run with the instincts of a home,
                and still happiest when the house is full of people who feel they have
                found somewhere rather than merely booked somewhere.
              </p>
            </Reveal>

            <Reveal className="about-story__image-b" delay={0.12} clip>
              <SmartImage
                src="/images/about/estate.jpg"
                alt="The estate gardens and villas seen through palms"
                sizes="(max-width: 700px) 100vw, 40vw"
              />
            </Reveal>

            <Reveal className="about-story__pull" delay={0.16}>
              <blockquote>
                “We are not trying to impress you. We are trying to make you feel at home
                — in a house that happens to be on the most beautiful island we know.”
              </blockquote>
              <cite>Élise Marchand · Founder</cite>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section section--forest">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">What we believe</span>
              <h2 className="section-head__title">
                Three things, held <span className="italic">quietly.</span>
              </h2>
            </div>
            <div className="section-head__aside">
              <p>
                They are not slogans. They are the reasons the estate looks and feels the
                way it does, and the test we apply to every decision.
              </p>
            </div>
          </div>

          <div className="values">
            {VALUES.map((value) => (
              <Reveal className="value" key={value.number}>
                <span className="value__num">{value.number}</span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ivory">
        <div className="container">
          <span className="eyebrow">The years</span>
          <h2 style={{ marginTop: '0.9rem', maxWidth: '16ch' }}>
            A slow, deliberate <span className="italic">restoration.</span>
          </h2>
          <div className="timeline">
            {TIMELINE.map((item) => (
              <Reveal className="timeline__item" key={item.year}>
                <span className="timeline__year">{item.year}</span>
                <span className="timeline__title">{item.title}</span>
                <span className="timeline__text">{item.text}</span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ivory-soft section--tight">
        <div className="container">
          <div className="about-sustainability">
            <Reveal className="about-sustainability__media" clip>
              <SmartImage
                src="/images/about/nature.jpg"
                alt="The island's shoreline and forested hills"
                sizes="(max-width: 900px) 100vw, 48vw"
              />
            </Reveal>
            <Reveal className="about-sustainability__body" delay={0.08}>
              <span className="eyebrow">The island first</span>
              <h2>We are guests here too.</h2>
              <p>
                The estate sits within a fragile coastal ecosystem. We keep our footprint
                small not as a marketing exercise, but because the island is the reason
                people come and the reason we stay.
              </p>
              <ul className="about-sustainability__list">
                <li>Solar water heating across the main house and villas</li>
                <li>Rainwater harvesting for the gardens</li>
                <li>No single-use plastic in the rooms or restaurants</li>
                <li>Fish sourced from named local boats, never endangered species</li>
                <li>An on-site nursery propagating native and endemic plants</li>
                <li>A marine programme with the island conservation trust</li>
              </ul>
              <Link to="/contact?subject=Press%20%26%20partnerships" className="text-link">
                Our conservation work <Icon name="arrowRight" size={14} />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section section--beige section--tight">
        <div className="container">
          <div className="dining-page__note">
            <div>
              <span className="eyebrow">Come and see</span>
              <h2 style={{ marginTop: '0.75rem', fontSize: 'clamp(1.9rem, 3vw, 2.8rem)' }}>
                The best introduction is a night in the house.
              </h2>
              <p style={{ marginTop: '0.75rem' }}>
                We would be glad to hold a room for you, or to answer any question before
                you book.
              </p>
            </div>
            <div className="btn-row">
              <Link to="/rooms" className="btn btn--outline">
                View rooms
              </Link>
              <Link to="/book" className="btn btn--solid">
                Reserve your stay
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
