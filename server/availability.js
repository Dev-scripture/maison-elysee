import { db } from './db.js'
import { config } from './config.js'
import { ApiError } from './errors.js'
import { assertStayRange, computeQuote } from './pricing.js'

export function releaseExpiredHolds() {
  db.prepare(
    `UPDATE bookings
     SET status = 'cancelled',
         payment_status = CASE WHEN payment_status = 'paid' THEN payment_status ELSE 'failed' END,
         updated_at = datetime('now')
     WHERE status = 'pending'
       AND payment_status = 'unpaid'
       AND datetime(created_at) < datetime('now', ?)`,
  ).run(`-${config.holdMinutes} minutes`)
}

export function bookedUnits(roomId, checkIn, checkOut) {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(rooms_count), 0) AS units
       FROM bookings
       WHERE room_id = ?
         AND status IN ('pending', 'confirmed')
         AND check_in < ?
         AND check_out > ?`,
    )
    .get(roomId, checkOut, checkIn)
  return Number(row?.units || 0)
}

export function isRoomBlocked(roomId, checkIn, checkOut) {
  const row = db
    .prepare(
      `SELECT id FROM availability_blocks
       WHERE room_id = ? AND start_date < ? AND end_date > ?
       LIMIT 1`,
    )
    .get(roomId, checkOut, checkIn)
  return Boolean(row)
}

export function roomAvailability(room, checkIn, checkOut, roomsRequested = 1) {
  const blocked = isRoomBlocked(room.id, checkIn, checkOut)
  const occupied = blocked ? room.total_units : bookedUnits(room.id, checkIn, checkOut)
  const availableUnits = Math.max(0, room.total_units - occupied)
  const isAvailable = !blocked && availableUnits >= roomsRequested
  return {
    availableUnits,
    isAvailable,
    isClosed: blocked,
    quote: isAvailable ? computeQuote(room, checkIn, checkOut, roomsRequested) : null,
  }
}

export function assertRoomAvailable(room, checkIn, checkOut, roomsRequested) {
  const availability = roomAvailability(room, checkIn, checkOut, roomsRequested)
  if (!availability.isAvailable) {
    throw new ApiError(
      409,
      availability.isClosed
        ? 'This room category is closed for the selected dates.'
        : 'Those dates have just been taken for this room. Please choose another room or different dates.',
    )
  }
  return availability
}

export function availabilityForDates({ checkIn, checkOut, guests, rooms }) {
  assertStayRange(checkIn, checkOut)
  releaseExpiredHolds()

  const rows = db
    .prepare('SELECT * FROM rooms WHERE active = 1 ORDER BY sort_order ASC, price_cents ASC')
    .all()
    .map((row) => ({
      ...row,
      gallery: safeJson(row.gallery, []),
      amenities: safeJson(row.amenities, []),
      featured: Boolean(row.featured),
      active: Boolean(row.active),
    }))

  const results = rows
    .filter((room) => room.capacity * rooms >= guests)
    .map((room) => {
      const availability = roomAvailability(room, checkIn, checkOut, rooms)
      return {
        room: {
          id: room.id,
          slug: room.slug,
          name: room.name,
          category: room.category,
          tagline: room.tagline,
          description: room.description,
          sizeSqm: room.size_sqm,
          capacity: room.capacity,
          beds: room.beds,
          view: room.view,
          priceCents: room.price_cents,
          price: room.price_cents / 100,
          totalUnits: room.total_units,
          image: room.image,
          imageAlt: room.image_alt,
          gallery: normaliseGallery(room.gallery, room.name),
          amenities: room.amenities,
        },
        ...availability,
      }
    })

  return {
    query: { checkIn, checkOut, guests, rooms },
    rooms: results,
    availableCount: results.filter((item) => item.isAvailable).length,
  }
}

function safeJson(value, fallback) {
  try {
    const parsed = JSON.parse(value)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function normaliseGallery(value, name) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (typeof item === 'string') return { src: item, alt: name }
      if (item && typeof item === 'object' && typeof item.src === 'string') {
        return { src: item.src, alt: item.alt || name }
      }
      return null
    })
    .filter(Boolean)
}
