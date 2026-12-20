import crypto from 'node:crypto'
import path from 'node:path'
import fs from 'node:fs'
import { Router } from 'express'
import multer from 'multer'
import { db } from '../db.js'
import { config } from '../config.js'
import { ApiError, wrap } from '../errors.js'
import { requireAdmin } from '../auth.js'
import { serializeRoom, getRoomRowById } from '../rooms.js'
import {
  blockSchema,
  bookingStatusSchema,
  messageStatusSchema,
  roomCreateSchema,
  roomUpdateSchema,
} from '../validation.js'
import { parseISODate, todayISO } from '../pricing.js'

export const adminRouter = Router()
adminRouter.use(requireAdmin)

fs.mkdirSync(config.uploadsDir, { recursive: true })

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, config.uploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
      cb(null, `room-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`)
    },
  }),
  limits: { fileSize: 6 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, cb) => {
    if (!/^image\/(jpeg|png|webp|avif)$/i.test(file.mimetype)) {
      return cb(new ApiError(400, 'Please upload JPG, PNG, WebP or AVIF images.'))
    }
    cb(null, true)
  },
})

function parseRow(row) {
  if (!row) return null
  return {
    ...row,
    gallery: safeJson(row.gallery, []),
    amenities: safeJson(row.amenities, []),
    featured: Boolean(row.featured),
    active: Boolean(row.active),
  }
}

function safeJson(value, fallback) {
  try {
    return JSON.parse(value) ?? fallback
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

function adminBooking(row) {
  return {
    id: row.id,
    reference: row.reference,
    roomId: row.room_id,
    roomName: row.room_name,
    roomSlug: row.room_slug,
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
    status: row.status,
    paymentStatus: row.payment_status,
    paymentProvider: row.payment_provider,
    adminNotes: row.admin_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

const bookingSelect = `SELECT b.*, r.name AS room_name, r.slug AS room_slug
  FROM bookings b JOIN rooms r ON r.id = b.room_id`

adminRouter.get(
  '/stats',
  wrap((req, res) => {
    const today = todayISO()
    const totalRooms = db.prepare('SELECT COUNT(*) AS n FROM rooms WHERE active = 1').get().n
    const totalBookings = db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n
    const arrivals = db
      .prepare(
        `SELECT COUNT(*) AS n FROM bookings
         WHERE check_in = ? AND status IN ('pending','confirmed')`,
      )
      .get(today).n
    const revenue = db
      .prepare(
        `SELECT COALESCE(SUM(total_cents),0) AS n FROM bookings
         WHERE payment_status = 'paid' AND status != 'cancelled'`,
      )
      .get().n
    const newMessages = db
      .prepare("SELECT COUNT(*) AS n FROM contact_messages WHERE status = 'new'")
      .get().n
    const subscribers = db
      .prepare('SELECT COUNT(*) AS n FROM newsletter_subscribers')
      .get().n
    const pending = db
      .prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'pending'")
      .get().n

    const recent = db
      .prepare(`${bookingSelect} ORDER BY b.created_at DESC LIMIT 6`)
      .all()
      .map(adminBooking)

    const upcoming = db
      .prepare(
        `${bookingSelect}
         WHERE b.check_in >= ? AND b.status IN ('pending','confirmed')
         ORDER BY b.check_in ASC LIMIT 6`,
      )
      .all(today)
      .map(adminBooking)

    res.json({
      stats: {
        totalRooms,
        totalBookings,
        arrivals,
        revenueCents: revenue,
        revenue: revenue / 100,
        newMessages,
        subscribers,
        pending,
      },
      recent,
      upcoming,
    })
  }),
)

adminRouter.get(
  '/rooms',
  wrap((req, res) => {
    const rows = db
      .prepare('SELECT * FROM rooms ORDER BY sort_order ASC, id ASC')
      .all()
      .map((row) => serializeRoom(row, { admin: true }))
    res.json({ rooms: rows })
  }),
)

adminRouter.post(
  '/rooms',
  wrap((req, res) => {
    const data = roomCreateSchema.parse(req.body)
    const exists = db.prepare('SELECT 1 FROM rooms WHERE slug = ?').get(data.slug)
    if (exists) throw new ApiError(409, 'A room with that URL slug already exists.')

    const result = db
      .prepare(
        `INSERT INTO rooms (
           slug, name, category, tagline, description, long_description, size_sqm,
           capacity, beds, view, price_cents, total_units, image, image_alt,
           gallery, amenities, featured, active, sort_order
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        data.slug,
        data.name,
        data.category,
        data.tagline || null,
        data.description,
        data.longDescription || null,
        data.sizeSqm,
        data.capacity,
        data.beds || null,
        data.view || null,
        Math.round(data.price * 100),
        data.totalUnits,
        data.image,
        data.imageAlt || data.name,
        JSON.stringify(normaliseGallery(data.gallery, data.name)),
        JSON.stringify(data.amenities || []),
        data.featured ? 1 : 0,
        data.active === false ? 0 : 1,
        data.sortOrder || 0,
      )
    res.status(201).json({
      room: serializeRoom(getRoomRowById(Number(result.lastInsertRowid)), { admin: true }),
    })
  }),
)

adminRouter.patch(
  '/rooms/:id',
  wrap((req, res) => {
    const existing = getRoomRowById(req.params.id)
    if (!existing) throw new ApiError(404, 'That room could not be found.')
    const data = roomUpdateSchema.parse(req.body)

    if (data.slug && data.slug !== existing.slug) {
      const clash = db
        .prepare('SELECT 1 FROM rooms WHERE slug = ? AND id != ?')
        .get(data.slug, existing.id)
      if (clash) throw new ApiError(409, 'A room with that URL slug already exists.')
    }

    const merged = {
      slug: data.slug ?? existing.slug,
      name: data.name ?? existing.name,
      category: data.category ?? existing.category,
      tagline: data.tagline ?? existing.tagline,
      description: data.description ?? existing.description,
      long_description: data.longDescription ?? existing.long_description,
      size_sqm: data.sizeSqm ?? existing.size_sqm,
      capacity: data.capacity ?? existing.capacity,
      beds: data.beds ?? existing.beds,
      view: data.view ?? existing.view,
      price_cents:
        data.price !== undefined ? Math.round(data.price * 100) : existing.price_cents,
      total_units: data.totalUnits ?? existing.total_units,
      image: data.image ?? existing.image,
      image_alt: data.imageAlt ?? existing.image_alt,
      gallery: data.gallery
        ? JSON.stringify(normaliseGallery(data.gallery, data.name ?? existing.name))
        : existing.gallery,
      amenities: data.amenities ? JSON.stringify(data.amenities) : existing.amenities,
      featured: data.featured !== undefined ? (data.featured ? 1 : 0) : existing.featured,
      active: data.active !== undefined ? (data.active ? 1 : 0) : existing.active,
      sort_order: data.sortOrder ?? existing.sort_order,
    }

    db.prepare(
      `UPDATE rooms SET
         slug = ?, name = ?, category = ?, tagline = ?, description = ?,
         long_description = ?, size_sqm = ?, capacity = ?, beds = ?, view = ?,
         price_cents = ?, total_units = ?, image = ?, image_alt = ?, gallery = ?,
         amenities = ?, featured = ?, active = ?, sort_order = ?,
         updated_at = datetime('now')
       WHERE id = ?`,
    ).run(
      merged.slug,
      merged.name,
      merged.category,
      merged.tagline || null,
      merged.description,
      merged.long_description || null,
      merged.size_sqm,
      merged.capacity,
      merged.beds || null,
      merged.view || null,
      merged.price_cents,
      merged.total_units,
      merged.image,
      merged.image_alt || merged.name,
      merged.gallery,
      merged.amenities,
      merged.featured,
      merged.active,
      merged.sort_order,
      existing.id,
    )

    res.json({ room: serializeRoom(getRoomRowById(existing.id), { admin: true }) })
  }),
)

adminRouter.delete(
  '/rooms/:id',
  wrap((req, res) => {
    const existing = getRoomRowById(req.params.id)
    if (!existing) throw new ApiError(404, 'That room could not be found.')
    const bookings = db
      .prepare('SELECT COUNT(*) AS n FROM bookings WHERE room_id = ?')
      .get(existing.id).n
    if (bookings > 0) {
      db.prepare("UPDATE rooms SET active = 0, updated_at = datetime('now') WHERE id = ?").run(
        existing.id,
      )
      return res.json({
        deactivated: true,
        message:
          'This room has reservation history, so it has been taken off sale rather than deleted.',
      })
    }
    db.prepare('DELETE FROM rooms WHERE id = ?').run(existing.id)
    res.json({ deleted: true })
  }),
)

adminRouter.post(
  '/uploads',
  upload.array('images', 8),
  wrap((req, res) => {
    const files = req.files || []
    if (!files.length) throw new ApiError(400, 'No image was uploaded.')
    res.status(201).json({
      urls: files.map((file) => `/uploads/${file.filename}`),
    })
  }),
)

adminRouter.get(
  '/bookings',
  wrap((req, res) => {
    const status = String(req.query.status || 'all')
    const q = String(req.query.q || '').trim()
    let sql = bookingSelect + ' WHERE 1=1'
    const params = []
    if (['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
      sql += ' AND b.status = ?'
      params.push(status)
    }
    if (q) {
      sql += ` AND (b.reference LIKE ? OR b.email LIKE ? OR b.first_name LIKE ? OR b.last_name LIKE ?)`
      const like = `%${q}%`
      params.push(like, like, like, like)
    }
    sql += ' ORDER BY b.check_in DESC, b.created_at DESC LIMIT 300'
    const bookings = db.prepare(sql).all(...params).map(adminBooking)
    res.json({ bookings })
  }),
)

adminRouter.patch(
  '/bookings/:id',
  wrap((req, res) => {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)
    if (!booking) throw new ApiError(404, 'That reservation could not be found.')
    const data = bookingStatusSchema.parse(req.body)
    db.prepare(
      `UPDATE bookings SET status = ?, payment_status = ?, admin_notes = ?,
         updated_at = datetime('now') WHERE id = ?`,
    ).run(
      data.status,
      data.paymentStatus || booking.payment_status,
      data.adminNotes ?? booking.admin_notes,
      booking.id,
    )
    const row = db.prepare(`${bookingSelect} WHERE b.id = ?`).get(booking.id)
    res.json({ booking: adminBooking(row) })
  }),
)

adminRouter.get(
  '/availability',
  wrap((req, res) => {
    const roomId = Number(req.query.roomId)
    if (!roomId) throw new ApiError(400, 'Choose a room category.')
    const today = todayISO()
    const bookings = db
      .prepare(
        `SELECT * FROM bookings
         WHERE room_id = ? AND check_out >= ? AND status IN ('pending','confirmed')
         ORDER BY check_in ASC`,
      )
      .all(roomId, today)
      .map((row) => ({
        id: row.id,
        reference: row.reference,
        checkIn: row.check_in,
        checkOut: row.check_out,
        rooms: row.rooms_count,
        guests: row.guests,
        status: row.status,
        guest: `${row.first_name} ${row.last_name}`,
      }))
    const blocks = db
      .prepare(
        `SELECT * FROM availability_blocks
         WHERE room_id = ? AND end_date >= ?
         ORDER BY start_date ASC`,
      )
      .all(roomId, today)
      .map((row) => ({
        id: row.id,
        startDate: row.start_date,
        endDate: row.end_date,
        reason: row.reason,
        createdAt: row.created_at,
      }))
    const room = getRoomRowById(roomId)
    res.json({
      room: room ? serializeRoom(room, { admin: true }) : null,
      bookings,
      blocks,
    })
  }),
)

adminRouter.post(
  '/blocks',
  wrap((req, res) => {
    const data = blockSchema.parse(req.body)
    const room = getRoomRowById(data.roomId)
    if (!room) throw new ApiError(404, 'That room could not be found.')
    if (!parseISODate(data.startDate) || !parseISODate(data.endDate)) {
      throw new ApiError(400, 'Enter valid dates.')
    }
    if (data.endDate <= data.startDate) {
      throw new ApiError(400, 'The end date must be after the start date.')
    }
    const result = db
      .prepare(
        `INSERT INTO availability_blocks (room_id, start_date, end_date, reason)
         VALUES (?, ?, ?, ?)`,
      )
      .run(data.roomId, data.startDate, data.endDate, data.reason || null)
    res.status(201).json({
      block: db.prepare('SELECT * FROM availability_blocks WHERE id = ?').get(
        Number(result.lastInsertRowid),
      ),
    })
  }),
)

adminRouter.delete(
  '/blocks/:id',
  wrap((req, res) => {
    const block = db.prepare('SELECT * FROM availability_blocks WHERE id = ?').get(req.params.id)
    if (!block) throw new ApiError(404, 'That closure could not be found.')
    db.prepare('DELETE FROM availability_blocks WHERE id = ?').run(block.id)
    res.json({ deleted: true })
  }),
)

adminRouter.get(
  '/guests',
  wrap((req, res) => {
    const guests = db
      .prepare(
        `SELECT lower(email) AS email,
                MAX(first_name || ' ' || last_name) AS name,
                MAX(phone) AS phone,
                COUNT(*) AS stays,
                MAX(check_in) AS last_stay,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_cents ELSE 0 END),0) AS spend_cents
         FROM bookings
         GROUP BY lower(email)
         ORDER BY last_stay DESC
         LIMIT 300`,
      )
      .all()
      .map((row) => ({
        email: row.email,
        name: row.name,
        phone: row.phone,
        stays: row.stays,
        lastStay: row.last_stay,
        spendCents: row.spend_cents,
        spend: row.spend_cents / 100,
      }))
    res.json({ guests })
  }),
)

adminRouter.get(
  '/messages',
  wrap((req, res) => {
    const messages = db
      .prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 300')
      .all()
      .map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        subject: row.subject,
        message: row.message,
        status: row.status,
        createdAt: row.created_at,
      }))
    res.json({ messages })
  }),
)

adminRouter.patch(
  '/messages/:id',
  wrap((req, res) => {
    const data = messageStatusSchema.parse(req.body)
    const message = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(req.params.id)
    if (!message) throw new ApiError(404, 'That message could not be found.')
    db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(data.status, message.id)
    res.json({ ok: true, status: data.status })
  }),
)

adminRouter.get(
  '/subscribers',
  wrap((req, res) => {
    const subscribers = db
      .prepare('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 500')
      .all()
    res.json({ subscribers })
  }),
)
