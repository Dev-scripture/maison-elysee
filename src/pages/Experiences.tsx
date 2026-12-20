import { Link } from 'react-router-dom'
import { EXPERIENCES } from '../data/content'
import { Seo } from '../lib/Seo'
import { SmartImage } from '../components/SmartImage'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Reveal'

export function Experiences() {
  return (
    <>
      <Seo
        title="Experiences"
        description="The spa, the infinity pool, a private beach, fitness and wellness, private events and dining — the experiences of Maison Élysée, Mahé."
        path="/experiences"
        image="/images/experiences/experiences-hero.jpg"
      />

      <section className="page-hero">
        <div className="page-hero__media">
          <SmartImage
            src="/images/experiences/experiences-hero.jpg"
            alt="Turquoise infinity pool above the reef"
            sizes="100vw"
            priority
          />
        </div>
        <div className="container page-hero__content">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span aria-current="page">Experiences</span>
          </nav>
          <h1>Experiences</h1>
          <p className="page-hero__lede">
            The estate is designed for days that do not need filling — but if you would
            like them composed, our concierge has a gift for it.
          </p>
        </div>
      </section>

      <section className="section section--ivory section--tight">
        <div className="container">
          <div className="exp-page__intro">
            <div>
              <span className="eyebrow">The estate</span>
              <h2 style={{ marginTop: '1rem' }}>
                Days, <span className="italic">composed.</span>
              </h2>
            </div>
            <p>
              Six ways to spend your time here, from the ritual of the spa to a table set
              on a deserted beach. Everything can be arranged before you arrive, or on the
              morning you decide.
            </p>
          </div>
        </div>
      </section>

      <div className="container">
        <nav className="exp-anchors" aria-label="Experiences on this page">
          {EXPERIENCES.map((experience) => (
            <a key={experience.slug} href={`#${experience.slug}`}>
              {experience.title}
            </a>
          ))}
        </nav>

        {EXPERIENCES.map((experience) => (
          <article className="exp-detail" id={experience.slug} key={experience.slug}>
            <Reveal className="exp-detail__media" clip>
              <SmartImage
                src={experience.image}
                alt={experience.imageAlt}
                sizes="(max-width: 1100px) 100vw, 52vw"
                className="media--hover"
              />
            </Reveal>
            <Reveal className="exp-detail__body" delay={0.06}>
              <span className="exp-detail__num">{experience.number}</span>
              <span className="exp-detail__kicker">{experience.kicker}</span>
              <h2 className="exp-detail__title">{experience.title}</h2>
              <p className="exp-detail__desc">{experience.description}</p>
              <p className="exp-detail__detail">{experience.detail}</p>
              <Link
                to={`/contact?subject=${encodeURIComponent('Spa & wellness')}&message=${encodeURIComponent(`I would like to arrange: ${experience.title}.`)}`}
                className="text-link"
              >
                Arrange with the concierge <Icon name="arrowRight" size={14} />
              </Link>
            </Reveal>
          </article>
        ))}
      </div>

      <section className="section section--ivory">
        <div className="container">
          <div className="exp-page__cta">
            <div>
              <span className="eyebrow">Beyond the estate</span>
              <h2>The island is yours to explore.</h2>
              <p>
                A private boat to the neighbouring islands, a guided walk through the
                Morne Seychellois forest, a picnic on a beach with no name. Tell us what
                you have in mind and we will make the day around it.
              </p>
            </div>
            <Link to="/contact?subject=Reservation%20enquiry" className="btn btn--light">
              Speak with the concierge
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
