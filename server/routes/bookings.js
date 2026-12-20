import crypto from 'node:crypto'
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { db, transaction } from '../db.js'
import { config, paymentConfigured } from '../config.js'
import { ApiError, wrap } from '../errors.js'
import { assertStayRange, computeQuote, todayISO } from '../pricing.js'
import {
  assertRoomAvailable,
  releaseExpiredHolds,
} from '../availability.js'
import { bookingSchema } from '../validation.js'
import { getRoomRowById, serializeRoom } from '../rooms.js'
import {
  applyPaidSession,
  createCheckoutSession,
  paymentConfig,
  retrieveCheckoutSession,
} from '../payments.js'
import { requireAuth } from '../auth.js'

export const bookingsRouter = Router()

const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: config.isProd ? 20 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many booking attempts. Please contact our reservations team.' },
})

function reference() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += alphabet[crypto.randomInt(0, alphabet.length)]
  }
  return `ME-${out}`
}

function serializeBooking(row) {
  if (!row) return null
  return {
    id: row.id,
    reference: row.reference,
    roomId: row.room_id,
    roomName: row.room_name,
    roomSlug: row.room_slug,
    roomImage: row.room_image,
    checkIn: row.check_in,
    checkOut: row.check_out,
    nights: row.nights,
    guests: row.guests,
    rooms: row.rooms_count,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    country: row.country,
    arrivalTime: row.arrival_time,
    specialRequests: row.special_requests,
    totalCents: row.total_cents,
    total: row.total_cents / 100,
    currency: config.currency,
    status: row.status,
    paymentStatus: row.payment_status,
    paymentProvider: row.payment_provider,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function bookingRow(reference) {
  return db
    .prepare(
      `SELECT b.*, r.name AS room_name, r.slug AS room_slug, r.image AS room_image
       FROM bookings b JOIN rooms r ON r.id = b.room_id
       WHERE b.reference = ?`,
    )
    .get(String(reference || '').toUpperCase())
}

function safeEqual(a, b) {
  if (!a || !b) return false
  const left = Buffer.from(String(a))
  const right = Buffer.from(String(b))
  if (left.length !== right.length) return false
  return crypto.timingSafeEqual(left, right)
}

function isAuthorized(req, booking) {
  if (!booking) return false
  if (req.user?.role === 'admin') return true
  if (
    req.user &&
    (booking.user_id === req.user.id ||
      booking.email.toLowerCase() === req.user.email.toLowerCase())
  ) {
    return true
  }
  const token =
    req.query.token || req.body?.token || req.get('x-booking-token') || ''
  if (safeEqual(token, booking.access_token)) return true
  const email = String(req.query.email || req.body?.email || '').toLowerCase()
  return Boolean(email) && email === booking.email.toLowerCase()
}

function requireBookingAccess(req, booking) {
  if (!isAuthorized(req, booking)) {
    throw new ApiError(404, 'We could not find a reservation with those details.')
  }
}

bookingsRouter.post(
  '/',
  bookingLimiter,
  wrap(async (req, res) => {
    const data = bookingSchema.parse(req.body)
    const nights = assertStayRange(data.checkIn, data.checkOut)
    const roomRow = getRoomRowById(data.roomId)
    if (!roomRow || !roomRow.active) {
      throw new ApiError(404, 'That room is not currently available.')
    }
    if (data.guests > roomRow.capacity * data.rooms) {
      throw new ApiError(
        400,
        `This room accommodates ${roomRow.capacity} guests per room. Please add a room or choose a larger category.`,
      )
    }

    const booking = transaction(() => {
      releaseExpiredHolds()
      const availability = assertRoomAvailable(roomRow, data.checkIn, data.checkOut, data.rooms)
      const quote = computeQuote(roomRow, data.checkIn, data.checkOut, data.rooms)
      const accessToken = crypto.randomBytes(24).toString('hex')

      let ref = reference()
      for (let attempt = 0; attempt < 6; attempt++) {
        const existing = db
          .prepare('SELECT 1 FROM bookings WHERE reference = ?')
          .get(ref)
        if (!existing) break
        ref = reference()
      }

      const result = db
        .prepare(
          `INSERT INTO bookings (
             reference, access_token, user_id, room_id, check_in, check_out, nights,
             guests, rooms_count, first_name, last_name, email, phone, country,
             arrival_time, special_requests, total_cents, status, payment_status
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'unpaid')`,
        )
        .run(
          ref,
          accessToken,
          req.user?.id || null,
          roomRow.id,
          data.checkIn,
          data.checkOut,
          nights,
          data.guests,
          data.rooms,
          data.firstName,
          data.lastName,
          data.email,
          data.phone || null,
          data.country || null,
          data.arrivalTime || null,
          data.specialRequests || null,
          quote.totalCents,
        )

      return {
        row: db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(result.lastInsertRowid)),
        accessToken,
        availability,
      }
    })

    const fullBooking = bookingRow(booking.row.reference)
    let checkoutUrl = null
    let paymentError = null

    if (paymentConfigured) {
      try {
        const session = await createCheckoutSession(booking.row, roomRow)
        checkoutUrl = session.url
      } catch (error) {
        paymentError =
          'Your reservation is held, but we could not open the secure payment page. Please retry payment from your confirmation page.'
        console.error('[maison-elysee] Stripe session error:', error?.message)
      }
    }

    res.status(201).json({
      booking: serializeBooking(fullBooking),
      room: serializeRoom(roomRow),
      confirmationToken: booking.accessToken,
      payment: {
        ...paymentConfig(),
        checkoutUrl,
        ...(paymentError ? { error: paymentError } : {}),
      },
    })
  }),
)

bookingsRouter.get(
  '/mine',
  requireAuth,
  wrap((req, res) => {
    const rows = db
      .prepare(
        `SELECT b.*, r.name AS room_name, r.slug AS room_slug, r.image AS room_image
         FROM bookings b JOIN rooms r ON r.id = b.room_id
         WHERE b.user_id = ? OR lower(b.email) = lower(?)
         ORDER BY b.check_in DESC, b.created_at DESC`,
      )
      .all(req.user.id, req.user.email)
    res.json({ bookings: rows.map(serializeBooking) })
  }),
)

bookingsRouter.get(
  '/:reference',
  wrap((req, res) => {
    const booking = bookingRow(req.params.reference)
    if (!booking) throw new ApiError(404, 'We could not find that reservation.')
    requireBookingAccess(req, booking)
    res.json({
      booking: serializeBooking(booking),
      payment: paymentConfig(),
    })
  }),
)

bookingsRouter.post(
  '/:reference/confirm-payment',
  wrap(async (req, res) => {
    const booking = bookingRow(req.params.reference)
    if (!booking) throw new ApiError(404, 'We could not find that reservation.')
    requireBookingAccess(req, booking)
    if (!paymentConfigured) {
      throw new ApiError(503, 'Online payment is not configured for this property yet.')
    }
    if (booking.payment_status === 'paid') {
      return res.json({
        booking: serializeBooking(booking),
        payment: paymentConfig(),
      })
    }
    const sessionId = req.body?.sessionId || booking.stripe_session_id
    const session = await retrieveCheckoutSession(sessionId)
    if (session.metadata?.reference !== booking.reference) {
      throw new ApiError(400, 'That payment does not belong to this reservation.')
    }
    if (session.payment_status !== 'paid') {
      throw new ApiError(409, 'The payment has not been completed yet.')
    }
    applyPaidSession(session)
    res.json({
      booking: serializeBooking(bookingRow(booking.reference)),
      payment: paymentConfig(),
    })
  }),
)

bookingsRouter.post(
  '/:reference/cancel',
  wrap((req, res) => {
    const booking = bookingRow(req.params.reference)
    if (!booking) throw new ApiError(404, 'We could not find that reservation.')
    requireBookingAccess(req, booking)
    if (!['pending', 'confirmed'].includes(booking.status)) {
      throw new ApiError(409, 'This reservation can no longer be cancelled online.')
    }
    if (booking.check_in < todayISO()) {
      throw new ApiError(409, 'Please contact our reservations team to amend a stay in progress.')
    }
    db.prepare(
      `UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?`,
    ).run(booking.id)
    res.json({
      booking: serializeBooking(bookingRow(booking.reference)),
      message: booking.payment_status === 'paid'
        ? 'Your reservation has been cancelled. Our team will contact you regarding the refund.'
        : 'Your reservation has been cancelled.',
    })
  }),
)

bookingsRouter.post(
  '/:reference/pay',
  wrap(async (req, res) => {
    const booking = bookingRow(req.params.reference)
    if (!booking) throw new ApiError(404, 'We could not find that reservation.')
    requireBookingAccess(req, booking)
    if (!paymentConfigured) {
      throw new ApiError(503, 'Online payment is not configured for this property yet.')
    }
    if (booking.payment_status === 'paid') {
      throw new ApiError(409, 'This reservation is already paid.')
    }
    if (booking.status === 'cancelled') {
      throw new ApiError(409, 'This reservation has been cancelled.')
    }
    const room = getRoomRowById(booking.room_id)
    const session = await createCheckoutSession(booking, room)
    res.json({ checkoutUrl: session.url })
  }),
)
