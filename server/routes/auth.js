import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { db } from '../db.js'
import { config } from '../config.js'
import {
  findUserByEmail,
  hashPassword,
  serializeUser,
  setSessionCookie,
  clearSessionCookie,
  signSession,
  verifyPassword,
  requireAuth,
} from '../auth.js'
import { wrap, ApiError } from '../errors.js'
import { loginSchema, registerSchema } from '../validation.js'

export const authRouter = Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isProd ? 20 : 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
})

authRouter.post(
  '/register',
  authLimiter,
  wrap((req, res) => {
    const data = registerSchema.parse(req.body)
    if (findUserByEmail(data.email)) {
      throw new ApiError(409, 'An account already exists with this email address.')
    }
    const result = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, phone, role)
         VALUES (?, ?, ?, ?, 'guest')`,
      )
      .run(data.name, data.email, hashPassword(data.password), data.phone || null)

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid))
    setSessionCookie(res, signSession(user))
    res.status(201).json({ user: serializeUser(user) })
  }),
)

authRouter.post(
  '/login',
  authLimiter,
  wrap((req, res) => {
    const data = loginSchema.parse(req.body)
    const user = findUserByEmail(data.email)
    if (!user || !verifyPassword(data.password, user.password_hash)) {
      throw new ApiError(401, 'Those details do not match our records.')
    }
    setSessionCookie(res, signSession(user))
    res.json({ user: serializeUser(user) })
  }),
)

authRouter.post('/logout', (req, res) => {
  clearSessionCookie(res)
  res.json({ ok: true })
})

authRouter.get('/me', (req, res) => {
  res.json({ user: serializeUser(req.user) })
})

authRouter.patch(
  '/me',
  requireAuth,
  wrap((req, res) => {
    const name = String(req.body?.name || '').trim()
    const phone = String(req.body?.phone || '').trim()
    if (name.length < 2 || name.length > 80) {
      throw new ApiError(400, 'Please enter your full name.')
    }
    db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(
      name,
      phone || null,
      req.user.id,
    )
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
    res.json({ user: serializeUser(user) })
  }),
)
