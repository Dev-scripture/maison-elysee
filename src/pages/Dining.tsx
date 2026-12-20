import { Link } from 'react-router-dom'
import { DINING } from '../data/content'
import { Seo } from '../lib/Seo'
import { SmartImage } from '../components/SmartImage'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Reveal'

export function Dining() {
  return (
    <>
      <Seo
        title="Dining"
        description="Three restaurants at Maison Élysée: Élysée Restaurant for fine dining, Le Jardin for garden breakfasts and lunches, and Azure Lounge above the pool."
        path="/dining"
        image="/images/pages/dining-hero.jpg"
      />

      <section className="page-hero">
        <div className="page-hero__media">
          <SmartImage
            src="/images/pages/dining-hero.jpg"
            alt="An elegant dining table set with wine and a tasting menu"
            sizes="100vw"
            priority
          />
        </div>
        <div className="container page-hero__content">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span aria-current="page">Dining</span>
          </nav>
          <h1>Dining</h1>
          <p className="page-hero__lede">
            Three rooms, three moods. The island decides the menu; the kitchen decides
            how quietly to surprise you.
          </p>
        </div>
      </section>

      <section className="section section--ivory section--tight">
        <div className="container">
          <div className="dining-page__intro">
            <div>
              <span className="eyebrow">The table</span>
              <h2 style={{ marginTop: '1rem' }}>
                A taste of <span className="italic">extraordinary.</span>
              </h2>
            </div>
            <p>
              Chef Lucien Roche and his brigade cook across three kitchens, each with its
              own discipline. What they share is a short supply chain: the boats at Port
              Glaud, the estate gardens, and a handful of growers on the island.
            </p>
          </div>
        </div>
      </section>

      <div className="container">
        {DINING.map((restaurant, index) => (
          <article className="restaurant" id={restaurant.slug} key={restaurant.slug}>
            <Reveal className="restaurant__media">
              <SmartImage
                src={restaurant.image}
                alt={restaurant.imageAlt}
                sizes="(max-width: 1100px) 100vw, 52vw"
                className="media--hover"
              />
              <SmartImage
                src={restaurant.secondary}
                alt={restaurant.secondaryAlt}
                sizes="(max-width: 1100px) 40vw, 24vw"
              />
            </Reveal>

            <Reveal className="restaurant__body" delay={0.08}>
              <span className="restaurant__num">0{index + 1}</span>
              <span className="restaurant__kicker">{restaurant.kicker}</span>
              <h2 className="restaurant__name">{restaurant.name}</h2>
              <p className="restaurant__desc">{restaurant.description}</p>

              <dl className="restaurant__meta">
                <div>
                  <dt>Hours</dt>
                  <dd>{restaurant.hours}</dd>
                </div>
                <div>
                  <dt>Setting</dt>
                  <dd>{restaurant.setting}</dd>
                </div>
                <div>
                  <dt>Dress</dt>
                  <dd>{restaurant.dress}</dd>
                </div>
                <div>
                  <dt>Reservations</dt>
                  <dd>Recommended · guests and residents</dd>
                </div>
              </dl>

              <p className="restaurant__detail">{restaurant.detail}</p>

              <ul className="restaurant__highlights">
                {restaurant.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>

              <Link
                to={`/contact?subject=${encodeURIComponent('Dining reservation')}&message=${encodeURIComponent(`I would like to reserve a table at ${restaurant.name}.`)}`}
                className="text-link"
              >
                Reserve a table <Icon name="arrowRight" size={14} />
              </Link>
            </Reveal>
          </article>
        ))}
      </div>

      <section className="section section--ivory-soft section--tight">
        <div className="container">
          <div className="dining-page__note">
            <div>
              <span className="eyebrow">A few practicalities</span>
              <p style={{ marginTop: '0.75rem' }}>
                Dietary requirements are welcomed with notice; the kitchen will write a
                menu around them. Children are welcome at Le Jardin throughout the day and
                at Élysée Restaurant for the early sitting. Azure Lounge is for guests aged
                twelve and over after 20:00.
              </p>
            </div>
            <Link to="/contact" className="btn btn--outline">
              Ask the concierge
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--beige">
        <div className="container">
          <div className="about-sustainability" style={{ borderTop: 0, paddingBlock: 0 }}>
            <Reveal className="about-sustainability__media">
              <SmartImage
                src="/images/dining/dining-hero.jpg"
                alt="The dining room prepared for the evening service"
                sizes="(max-width: 900px) 100vw, 48vw"
              />
            </Reveal>
            <Reveal className="about-sustainability__body" delay={0.08}>
              <span className="eyebrow">The cellar</span>
              <h2>Old Champagne, island rarities.</h2>
              <p>
                Our cellar is deliberately small and personally chosen: grower Champagne,
                Burgundy from vintages worth waiting for, and a section devoted to the
                Indian Ocean — cane rum, island botanicals, and wines made by a handful of
                producers we know by name.
              </p>
              <p>
                The sommelier is happy to build a pairing around your table, or to open
                something from your own year. Tell us when you book; we will take care of
                the rest.
              </p>
              <Link to="/contact?subject=Dining%20reservation" className="text-link">
                Speak with the sommelier <Icon name="arrowRight" size={14} />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  )
}
