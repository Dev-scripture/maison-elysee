import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GALLERY, GALLERY_CATEGORIES } from '../data/content'
import { Seo } from '../lib/Seo'
import { SmartImage } from '../components/SmartImage'
import { Lightbox } from '../components/Lightbox'
import { Reveal } from '../components/Reveal'

export function Gallery() {
  const [category, setCategory] = useState('All')
  const [index, setIndex] = useState<number | null>(null)

  const images = useMemo(
    () => (category === 'All' ? GALLERY : GALLERY.filter((image) => image.category === category)),
    [category],
  )

  return (
    <>
      <Seo
        title="Gallery"
        description="A visual journey through Maison Élysée: architecture, suites, the infinity pool, dining, the spa and the beaches of Mahé."
        path="/gallery"
        image="/images/pages/gallery-hero.jpg"
      />

      <section className="page-hero">
        <div className="page-hero__media">
          <SmartImage
            src="/images/pages/gallery-hero.jpg"
            alt="The infinity pool at midday, turquoise water meeting the sky"
            sizes="100vw"
            priority
          />
        </div>
        <div className="container page-hero__content">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span aria-current="page">Gallery</span>
          </nav>
          <h1>Gallery</h1>
          <p className="page-hero__lede">
            A visual journey through the estate — the architecture, the water, the table
            and the light that arrives before rain.
          </p>
        </div>
      </section>

      <section className="section section--ivory section--tight">
        <div className="container">
          <div className="gallery-page__intro">
            <div>
              <span className="eyebrow">A visual journey</span>
              <h2 style={{ marginTop: '1rem' }}>
                The Maison, <span className="italic">unhurried.</span>
              </h2>
            </div>
            <p>
              Photography from across the estate, taken over the course of a year. Select
              any frame to see it full screen; use the arrow keys to move through the
              collection.
            </p>
          </div>

          <div className="filter-bar">
            <div className="chips" role="group" aria-label="Filter gallery by subject">
              {GALLERY_CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="chip"
                  aria-pressed={category === item}
                  onClick={() => {
                    setCategory(item)
                    setIndex(null)
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
            <span className="result-count" aria-live="polite">
              {images.length} {images.length === 1 ? 'photograph' : 'photographs'}
            </span>
          </div>
        </div>
      </section>

      <section className="section--ivory" style={{ paddingBottom: '1rem' }}>
        <div className="container">
          <div className="gallery-page__grid">
            {images.map((image, imageIndex) => (
              <Reveal key={image.src} delay={Math.min(imageIndex * 0.03, 0.3)} clip>
                <button
                  type="button"
                  className="gallery-page__item"
                  onClick={() => setIndex(imageIndex)}
                  aria-label={`Open photograph: ${image.caption}`}
                >
                  <SmartImage
                    src={image.src}
                    alt={image.alt}
                    sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                  />
                  <span className="gallery-page__caption">
                    <span>{image.caption}</span>
                    <span>{image.category}</span>
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--beige section--tight">
        <div className="container">
          <div className="dining-page__note">
            <div>
              <span className="eyebrow">A note on the photography</span>
              <p style={{ marginTop: '0.75rem' }}>
                The images on this site are licensed stock photography used to demonstrate
                the design of the Maison Élysée website. They do not depict a real property
                or real guests.
              </p>
            </div>
            <Link to="/book" className="btn btn--outline">
              Plan your stay
            </Link>
          </div>
        </div>
      </section>

      {index !== null ? (
        <Lightbox
          items={images}
          index={index}
          onClose={() => setIndex(null)}
          onIndexChange={setIndex}
        />
      ) : null}
    </>
  )
}
