import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { db } from '../db.js'
import { config } from '../config.js'
import { paymentConfig } from '../payments.js'
import { ApiError, wrap } from '../errors.js'
import { contactSchema, newsletterSchema } from '../validation.js'

export const publicRouter = Router()

const formLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: config.isProd ? 12 : 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many messages. Please try again later or email us directly.' },
})

publicRouter.get('/health', (req, res) => {
  res.json({ ok: true, service: 'maison-elysee', time: new Date().toISOString() })
})

publicRouter.get('/config', (req, res) => {
  res.json({
    payment: paymentConfig(),
    contact: config.contact,
    currency: config.currency,
    taxRate: config.taxRate,
    maxNights: config.maxNights,
  })
})

publicRouter.post(
  '/contact',
  formLimiter,
  wrap((req, res) => {
    const data = contactSchema.parse(req.body)
    const result = db
      .prepare(
        `INSERT INTO contact_messages (name, email, phone, subject, message)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(data.name, data.email, data.phone || null, data.subject, data.message)
    res.status(201).json({
      ok: true,
      id: Number(result.lastInsertRowid),
      message:
        'Thank you. Our concierge team will reply within one working day.',
    })
  }),
)

publicRouter.post(
  '/newsletter',
  formLimiter,
  wrap((req, res) => {
    const data = newsletterSchema.parse(req.body)
    const existing = db
      .prepare('SELECT id FROM newsletter_subscribers WHERE email = ? COLLATE NOCASE')
      .get(data.email)
    if (existing) {
      return res.json({
        ok: true,
        alreadySubscribed: true,
        message: 'You are already on the list. We look forward to writing to you.',
      })
    }
    db.prepare(
      'INSERT INTO newsletter_subscribers (email, source) VALUES (?, ?)',
    ).run(data.email, data.source || 'website')
    res.status(201).json({
      ok: true,
      message: 'Welcome to the Maison. Our next letter will find you soon.',
    })
  }),
)

publicRouter.use((req, res, next) => {
  next(new ApiError(404, 'That endpoint does not exist.'))
})
