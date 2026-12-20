import { Link } from 'react-router-dom'
import { Seo } from '../lib/Seo'
import { HOTEL } from '../data/content'

interface Section {
  heading: string
  paragraphs?: string[]
  list?: string[]
}

const privacySections: Section[] = [
  {
    heading: 'About this website',
    paragraphs: [
      'Maison Élysée is a demonstration hospitality website. The property, its address and its telephone number are fictional; photography is licensed stock imagery. This policy explains how the demonstration application handles the information you choose to enter.',
    ],
  },
  {
    heading: 'What we collect',
    paragraphs: [
      'We collect only the information needed to provide the features you use:',
    ],
    list: [
      'Account details: your name, email address, telephone number and a securely hashed password.',
      'Reservation details: dates, room selection, party size, guest names, contact details, arrival time and any special requests you provide.',
      'Enquiries and newsletter subscriptions: the name, email address, telephone number and message you submit.',
      'Technical data: a session cookie used to keep you signed in, and standard server logs for security and error diagnosis.',
    ],
  },
  {
    heading: 'How we use it',
    paragraphs: [
      'Your information is used to display and manage your reservations, respond to enquiries, send the newsletter you asked for, and keep the application secure. We do not sell personal information, and we do not use it for third-party advertising.',
    ],
  },
  {
    heading: 'Cookies',
    paragraphs: [
      'The application sets one essential session cookie after you sign in. It is HTTP-only and is not used for tracking or advertising. Booking confirmation links use a private access token so that a reservation can be viewed without an account; anyone with the link can view that reservation, so please treat it as confidential.',
    ],
  },
  {
    heading: 'Payments',
    paragraphs: [
      'When online payment is configured, card payment is processed by Stripe in test or live mode. Card details are entered on Stripe’s secure checkout page and are never stored by this application. The application records only the payment status, provider reference and total. If payment is not configured, no card details are requested and no charge is taken.',
    ],
  },
  {
    heading: 'Retention and security',
    paragraphs: [
      'Reservation and account records are retained for the life of the demonstration database. Passwords are hashed with scrypt; sessions are signed and stored in HTTP-only cookies. No system is perfectly secure, and this demonstration should not be used to store real payment card data.',
    ],
  },
  {
    heading: 'Your choices',
    paragraphs: [
      'You may request a copy or deletion of the information associated with your account by writing to us. Newsletter subscribers can ask to be removed at any time. Reservation records may need to be retained where required for accounting or legal reasons.',
    ],
  },
  {
    heading: 'Contact',
    paragraphs: [
      `Questions about this policy can be sent to ${HOTEL.reservations} or by post to ${HOTEL.address}.`,
    ],
  },
]

const termsSections: Section[] = [
  {
    heading: 'Demonstration terms',
    paragraphs: [
      'This website is a demonstration of a luxury hospitality booking experience. Maison Élysée is not a real hotel, and no real accommodation contract is formed by using it. Any payment flow runs in test mode and must not be used with real card details.',
    ],
  },
  {
    heading: 'Reservations',
    paragraphs: [
      'A reservation request is held as pending until it is confirmed. Confirmation occurs when payment is verified by the payment provider, or when a member of the reservations team confirms the booking directly. Availability is checked again at the moment of booking; dates can be released if a request is not completed within the hold period.',
      'Rates are quoted per room, per night, in US dollars, and include breakfast. Taxes and service are shown separately and added at checkout. The total shown before payment is the amount charged for the stay.',
    ],
  },
  {
    heading: 'Arrival and departure',
    paragraphs: [
      'Check-in is from 14:00 and check-out is by 11:00. Early arrival and late departure can be requested and are subject to availability. Please provide an estimated arrival time so that the house can prepare.',
    ],
  },
  {
    heading: 'Cancellation',
    paragraphs: [
      'Reservations may be cancelled online before arrival from the confirmation page or your guest account. Where a payment has been taken, cancellation does not automatically issue a refund; the reservations team will contact you to arrange it. For this demonstration, no real funds are moved.',
    ],
  },
  {
    heading: 'Occupancy and conduct',
    paragraphs: [
      'Each room has a maximum occupancy shown on its page. Additional guests must be declared. The house asks guests to respect the quiet of the estate, the privacy of other guests, and the island environment.',
    ],
  },
  {
    heading: 'Liability',
    paragraphs: [
      'This demonstration is provided as-is, without warranties of availability, accuracy or fitness for a particular purpose. To the extent permitted by law, the operators are not liable for indirect or consequential loss arising from use of the demonstration.',
    ],
  },
  {
    heading: 'Governing law',
    paragraphs: [
      'Any dispute relating to a real stay would be governed by the laws of the Republic of Seychelles. For this demonstration, no such dispute can arise.',
    ],
  },
  {
    heading: 'Contact',
    paragraphs: [
      `For any question about these terms, write to ${HOTEL.reservations}.`,
    ],
  },
]

export function Legal({ type }: { type: 'privacy' | 'terms' }) {
  const isPrivacy = type === 'privacy'
  const sections = isPrivacy ? privacySections : termsSections
  const title = isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'
  const description = isPrivacy
    ? 'How the Maison Élysée demonstration website handles account, reservation, enquiry and newsletter information.'
    : 'The reservation, payment, cancellation and website terms for the Maison Élysée demonstration.'

  return (
    <>
      <Seo
        title={title}
        description={description}
        path={isPrivacy ? '/privacy' : '/terms'}
        noIndex
      />
      <div className="legal-page">
        <div className="container">
          <div className="legal">
            <nav className="breadcrumbs breadcrumbs--dark" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span>/</span>
              <span aria-current="page">{title}</span>
            </nav>
            <h1 style={{ marginTop: '1.5rem' }}>{title}</h1>
            <p className="legal__meta">Last updated · January 2026</p>

            <div className="legal__body">
              <div className="notice">
                <span className="notice__mark">i</span>
                <div>
                  This is a demonstration website. Maison Élysée is a fictional property,
                  and photography is licensed stock imagery. Payments, where enabled, run
                  in test mode only.
                </div>
              </div>

              {sections.map((section) => (
                <section key={section.heading}>
                  <h2>{section.heading}</h2>
                  {section.paragraphs?.map((paragraph) => (
                    <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                  ))}
                  {section.list ? (
                    <ul>
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}

              <p>
                <Link to="/contact">Contact the Maison</Link> ·{' '}
                <Link to="/book">Book a stay</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
