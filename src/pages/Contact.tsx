import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CONTACT_SUBJECTS, HOTEL } from '../data/content'
import { api, ApiError, IS_STATIC_DEMO } from '../lib/api'
import { Seo } from '../lib/Seo'
import { SmartImage } from '../components/SmartImage'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Reveal'
import { StaticNotice } from '../components/StaticNotice'

const initialForm = {
  name: '',
  email: '',
  phone: '',
  subject: 'Reservation enquiry',
  message: '',
}

export function Contact() {
  const [params] = useSearchParams()
  const subjectParam = params.get('subject') || ''
  const messageParam = params.get('message') || ''
  const [form, setForm] = useState({
    ...initialForm,
    subject: CONTACT_SUBJECTS.includes(subjectParam) ? subjectParam : initialForm.subject,
    message: messageParam,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
    setError('')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (IS_STATIC_DEMO) {
      setError(`The static preview cannot send messages. Please email ${HOTEL.reservations}.`)
      return
    }
    setLoading(true)
    setError('')
    setSuccess('')
    setErrors({})
    try {
      const result = await api.contact(form)
      setSuccess(result.message)
      setForm({ ...initialForm })
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        setError(requestError.message)
        if (requestError.details) {
          const map: Record<string, string> = {}
          requestError.details.forEach((detail) => {
            map[detail.field] = detail.message
          })
          setErrors(map)
        }
      } else {
        setError('We could not send your message. Please try again or email us directly.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Seo
        title="Contact & Directions"
        description="Contact Maison Élysée in Mahé, Seychelles — reservations, concierge, directions by air, helicopter and car, and private event enquiries."
        path="/contact"
        image="/images/pages/contact-hero.jpg"
      />

      <section className="page-hero">
        <div className="page-hero__media">
          <SmartImage
            src="/images/pages/contact-hero.jpg"
            alt="The entrance hall with columns and potted palms"
            sizes="100vw"
            priority
          />
        </div>
        <div className="container page-hero__content">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span aria-current="page">Contact</span>
          </nav>
          <h1>Contact</h1>
          <p className="page-hero__lede">
            Write to us, call us, or simply tell us when you would like to arrive. A
            person — not a form — will answer.
          </p>
        </div>
      </section>

      <section className="section section--ivory section--tight">
        <div className="container contact-page">
          <Reveal className="contact-page__aside">
            <span className="eyebrow">The Maison</span>
            <h2>We are at your service.</h2>

            <div className="contact-block">
              <span className="contact-block__label">Reservations</span>
              <a href={`mailto:${HOTEL.reservations}`}>{HOTEL.reservations}</a>
              <a href={`tel:${HOTEL.phone.replace(/\s/g, '')}`}>{HOTEL.phone}</a>
            </div>

            <div className="contact-block">
              <span className="contact-block__label">Concierge</span>
              <a href={`mailto:${HOTEL.concierge}`}>{HOTEL.concierge}</a>
              <p>Available from 07:00 to 23:00, island time.</p>
            </div>

            <div className="contact-block">
              <span className="contact-block__label">Address</span>
              <p>{HOTEL.address}</p>
              <p>{HOTEL.coordinates}</p>
            </div>

            <div className="contact-block">
              <span className="contact-block__label">Reservations hours</span>
              <p>Monday to Saturday · 08:00 – 20:00 (GMT+4)</p>
              <p>For urgent matters outside these hours, please call the main number.</p>
            </div>

            <div className="contact-block">
              <span className="contact-block__label">Follow</span>
              <p>
                <a href="https://www.instagram.com/" target="_blank" rel="noreferrer noopener">
                  Instagram
                </a>{' '}
                ·{' '}
                <a href="https://www.pinterest.com/" target="_blank" rel="noreferrer noopener">
                  Pinterest
                </a>
              </p>
            </div>
          </Reveal>

          <Reveal className="contact-page__form" delay={0.08}>
            <span className="eyebrow">Write to us</span>
            <h2>How may we help?</h2>
            <p>
              For reservations, dining, spa appointments, events or anything else — tell
              us a little and we will reply within one working day.
            </p>

            <StaticNotice />

            {success ? (
              <div className="contact-page__success" role="status">
                <strong>Thank you.</strong> {success}
              </div>
            ) : null}

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}

            <form className="form" onSubmit={onSubmit} noValidate>
              <div className="form-grid">
                <div className={`field${errors.name ? ' field--invalid' : ''}`}>
                  <label htmlFor="contact-name">Name</label>
                  <input
                    id="contact-name"
                    name="name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(event) => update('name', event.target.value)}
                    required
                  />
                  {errors.name ? <span className="field__error">{errors.name}</span> : null}
                </div>

                <div className={`field${errors.email ? ' field--invalid' : ''}`}>
                  <label htmlFor="contact-email">Email</label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                    required
                  />
                  {errors.email ? <span className="field__error">{errors.email}</span> : null}
                </div>

                <div className="field">
                  <label htmlFor="contact-phone">
                    Telephone <span className="optional">optional</span>
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(event) => update('phone', event.target.value)}
                  />
                </div>

                <div className={`field${errors.subject ? ' field--invalid' : ''}`}>
                  <label htmlFor="contact-subject">Subject</label>
                  <span className="field__select-wrap">
                    <select
                      id="contact-subject"
                      name="subject"
                      value={form.subject}
                      onChange={(event) => update('subject', event.target.value)}
                    >
                      {CONTACT_SUBJECTS.map((subject) => (
                        <option key={subject} value={subject}>
                          {subject}
                        </option>
                      ))}
                    </select>
                  </span>
                  {errors.subject ? <span className="field__error">{errors.subject}</span> : null}
                </div>

                <div className={`field field--full${errors.message ? ' field--invalid' : ''}`}>
                  <label htmlFor="contact-message">Message</label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={6}
                    value={form.message}
                    onChange={(event) => update('message', event.target.value)}
                    required
                  />
                  {errors.message ? <span className="field__error">{errors.message}</span> : null}
                </div>
              </div>

              <div className="form-actions">
                <p className="field__hint">
                  Your details are used only to answer this enquiry. See our{' '}
                  <Link to="/privacy" style={{ textDecoration: 'underline' }}>
                    privacy policy
                  </Link>
                  .
                </p>
                <button
                  type="submit"
                  className="btn btn--solid"
                  disabled={loading || IS_STATIC_DEMO}
                >
                  {IS_STATIC_DEMO ? 'Email us directly' : loading ? 'Sending' : 'Send message'}
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </section>

      <section className="section section--ivory-soft section--tight">
        <div className="container">
          <div className="contact-directions">
            <Reveal className="contact-directions__media">
              <SmartImage
                src="/images/pages/book-hero.jpg"
                alt="The fountain courtyard in front of the Maison"
                sizes="(max-width: 900px) 100vw, 55vw"
              />
            </Reveal>
            <Reveal className="contact-directions__body" delay={0.08}>
              <span className="eyebrow">Getting here</span>
              <h2>Twenty minutes from the airport, a world away.</h2>
              <p>
                The Maison is on the south-west coast of Mahé, twenty minutes by car from
                Seychelles International Airport (SEZ). Transfers can be arranged with the
                concierge, as can a helicopter transfer for a more direct arrival.
              </p>
              <ul className="directions-list">
                <li>
                  <strong>By air</strong>
                  <span>
                    Seychelles International Airport (SEZ), then a private car transfer of
                    approximately 20 minutes.
                  </span>
                </li>
                <li>
                  <strong>By helicopter</strong>
                  <span>
                    A 12-minute scenic transfer from the airport, arranged on request.
                  </span>
                </li>
                <li>
                  <strong>By car</strong>
                  <span>
                    Follow the coastal road south from Victoria toward Anse d’Élysée. The
                    estate entrance is marked by a low coral-stone wall and two frangipani
                    trees.
                  </span>
                </li>
                <li>
                  <strong>By sea</strong>
                  <span>
                    Private moorings are available at the estate jetty for guests arriving
                    by yacht; please advise the concierge in advance.
                  </span>
                </li>
              </ul>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Mah%C3%A9%2C+Seychelles"
                target="_blank"
                rel="noreferrer noopener"
                className="text-link"
              >
                Open in maps <Icon name="arrowUpRight" size={14} />
              </a>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  )
}
