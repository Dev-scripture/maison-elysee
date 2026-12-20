import { Router } from 'express'
import { db } from '../db.js'
import { availabilitySchema } from '../validation.js'
import { availabilityForDates, releaseExpiredHolds } from '../availability.js'
import { serializeRoom, getRoomRowBySlug } from '../rooms.js'
import { wrap, ApiError } from '../errors.js'
import { computeQuote } from '../pricing.js'

export const roomsRouter = Router()

const SORTS = {
  recommended: 'sort_order ASC, price_cents ASC',
  'price-asc': 'price_cents ASC',
  'price-desc': 'price_cents DESC',
  'size-desc': 'size_sqm DESC',
  'name-asc': 'name ASC',
}

roomsRouter.get(
  '/',
  wrap((req, res) => {
    const category = String(req.query.category || 'all').toLowerCase()
    const sort = SORTS[String(req.query.sort || 'recommended')] || SORTS.recommended
    const guests = Number(req.query.guests || 0)
    const featured = req.query.featured === 'true'

    let sql = 'SELECT * FROM rooms WHERE active = 1'
    const params = []
    if (category !== 'all') {
      sql += ' AND lower(category) = ?'
      params.push(category)
    }
    if (featured) sql += ' AND featured = 1'
    if (Number.isFinite(guests) && guests > 0) {
      sql += ' AND capacity >= ?'
      params.push(guests)
    }
    sql += ` ORDER BY ${sort}`

    const rooms = db
      .prepare(sql)
      .all(...params)
      .map((row) => serializeRoom(row))

    const categories = db
      .prepare(
        `SELECT category, COUNT(*) AS count
         FROM rooms WHERE active = 1
         GROUP BY category ORDER BY MIN(sort_order)`,
      )
      .all()

    res.json({ rooms, categories })
  }),
)

roomsRouter.get(
  '/availability',
  wrap((req, res) => {
    const query = availabilitySchema.parse(req.query)
    res.json(availabilityForDates(query))
  }),
)

roomsRouter.get(
  '/:slug',
  wrap((req, res) => {
    const row = getRoomRowBySlug(req.params.slug)
    if (!row || !row.active) throw new ApiError(404, 'That room could not be found.')
    const room = serializeRoom(row)

    const related = db
      .prepare(
        `SELECT * FROM rooms
         WHERE active = 1 AND id != ?
         ORDER BY ABS(price_cents - ?) ASC, sort_order ASC
         LIMIT 3`,
      )
      .all(row.id, row.price_cents)
      .map((item) => serializeRoom(item))

    res.json({
      room,
      related,
      quoteExample: computeQuote(row, new Date().toISOString().slice(0, 10), addDays(3), 1),
    })
  }),
)

function addDays(days) {
  const date = new Date(Date.now() + days * 86_400_000)
  return date.toISOString().slice(0, 10)
}
