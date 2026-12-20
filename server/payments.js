import Stripe from 'stripe'
import { db } from './db.js'
import { config, paymentConfigured } from './config.js'
import { ApiError } from './errors.js'

let stripe = null
if (paymentConfigured) {
  stripe = new Stripe(config.stripe.secretKey)
}

export function paymentConfig() {
  return {
    configured: paymentConfigured,
    provider: paymentConfigured ? 'stripe' : null,
    mode: config.stripe.secretKey.startsWith('sk_live_') ? 'live' : 'test',
    currency: config.currency,
  }
}

export async function createCheckoutSession(booking, room) {
  if (!stripe) throw new ApiError(503, 'Online payment is not configured.')
  if (booking.payment_status === 'paid') {
    throw new ApiError(409, 'This reservation has already been paid.')
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: booking.email,
    client_reference_id: booking.reference,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: config.currency,
          unit_amount: booking.total_cents,
          product_data: {
            name: `${room.name} · ${booking.nights} night${booking.nights === 1 ? '' : 's'}`,
            description: `${booking.rooms_count} room${booking.rooms_count === 1 ? '' : 's'}, ${booking.guests} guest${booking.guests === 1 ? '' : 's'} · ${booking.check_in} to ${booking.check_out}. Rates include taxes and service.`,
          },
        },
      },
    ],
    metadata: {
      reference: booking.reference,
      bookingId: String(booking.id),
      roomId: String(room.id),
    },
    payment_intent_data: {
      metadata: {
        reference: booking.reference,
        bookingId: String(booking.id),
      },
    },
    success_url: `${config.appOrigin}/book/confirmation/${booking.reference}?token=${booking.access_token}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${config.appOrigin}/book?payment=cancelled&reference=${booking.reference}&token=${booking.access_token}`,
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    billing_address_collection: 'auto',
    phone_number_collection: { enabled: true },
  })

  db.prepare(
    `UPDATE bookings
     SET stripe_session_id = ?, payment_provider = 'stripe', updated_at = datetime('now')
     WHERE id = ?`,
  ).run(session.id, booking.id)

  return session
}

export async function retrieveCheckoutSession(sessionId) {
  if (!stripe) throw new ApiError(503, 'Online payment is not configured.')
  if (!sessionId || !sessionId.startsWith('cs_')) {
    throw new ApiError(400, 'That payment reference is not valid.')
  }
  return stripe.checkout.sessions.retrieve(sessionId)
}

export function applyPaidSession(session) {
  const reference = session?.metadata?.reference
  if (!reference) return null

  const booking = db.prepare('SELECT * FROM bookings WHERE reference = ?').get(reference)
  if (!booking) return null
  if (session.payment_status !== 'paid') return booking

  db.prepare(
    `UPDATE bookings
     SET payment_status = 'paid',
         status = CASE WHEN status = 'pending' THEN 'confirmed' ELSE status END,
         payment_provider = 'stripe',
         stripe_session_id = ?,
         updated_at = datetime('now')
     WHERE id = ?`,
  ).run(session.id, booking.id)

  return db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id)
}

export function applyExpiredSession(session) {
  const reference = session?.metadata?.reference
  if (!reference) return null
  db.prepare(
    `UPDATE bookings
     SET status = CASE WHEN status = 'pending' THEN 'cancelled' ELSE status END,
         payment_status = CASE WHEN payment_status = 'unpaid' THEN 'failed' ELSE payment_status END,
         updated_at = datetime('now')
     WHERE reference = ? AND payment_status != 'paid'`,
  ).run(reference)
  return db.prepare('SELECT * FROM bookings WHERE reference = ?').get(reference)
}

export async function constructWebhookEvent(rawBody, signature) {
  if (!stripe) throw new ApiError(503, 'Online payment is not configured.')
  if (!config.stripe.webhookSecret) {
    throw new ApiError(503, 'Stripe webhook signing is not configured.')
  }
  return stripe.webhooks.constructEvent(rawBody, signature, config.stripe.webhookSecret)
}
