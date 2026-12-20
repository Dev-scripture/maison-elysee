import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { db } from './db.js'
import { config } from './config.js'
import { ApiError } from './errors.js'

const COOKIE_NAME = 'me_session'

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${hash}`
}

export function verifyPassword(password, stored) {
  try {
    const [scheme, salt, hash] = String(stored).split('$')
    if (scheme !== 'scrypt' || !salt || !hash) return false
    const candidate = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(hash, 'hex')
    if (candidate.length !== expected.length) return false
    return crypto.timingSafeEqual(candidate, expected)
  } catch {
    return false
  }
}

export function signSession(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.jwtSecret, {
    expiresIn: `${config.sessionDays}d`,
  })
}

export function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: config.sessionDays * 24 * 60 * 60 * 1000,
    path: '/',
  })
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    path: '/',
  })
}

export function serializeUser(user) {
  if (!user) return null
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || null,
    createdAt: user.created_at,
  }
}

export function findUserById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id)
}

export function findUserByEmail(email) {
  return db
    .prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE')
    .get(String(email).trim().toLowerCase())
}

export function attachUser(req, res, next) {
  req.user = null
  const token = req.cookies?.[COOKIE_NAME]
  if (!token) return next()

  try {
    const payload = jwt.verify(token, config.jwtSecret)
    const user = findUserById(Number(payload.sub))
    if (user) req.user = user
    else clearSessionCookie(res)
  } catch {
    clearSessionCookie(res)
  }
  next()
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Please sign in to continue.'))
  }
  next()
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Please sign in to continue.'))
  }
  if (req.user.role !== 'admin') {
    return next(new ApiError(403, 'This area is reserved for hotel staff.'))
  }
  next()
}

export function requireSameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()

  const origin = req.get('origin')
  if (!origin) return next()

  const allowed = new Set([config.appOrigin])
  if (!config.isProd) {
    // localhost and 127.0.0.1 are the same development origin; accept both.
    try {
      const url = new URL(config.appOrigin)
      if (url.port) {
        allowed.add(`${url.protocol}//localhost:${url.port}`)
        allowed.add(`${url.protocol}//127.0.0.1:${url.port}`)
        allowed.add(`${url.protocol}//[::1]:${url.port}`)
      }
    } catch {
      /* ignore malformed APP_ORIGIN */
    }
  }
  if (config.isProd && req.get('host')) {
    allowed.add(`${req.protocol}://${req.get('host')}`)
  }
  if (!allowed.has(origin)) {
    return next(new ApiError(403, 'This request was blocked for security reasons.'))
  }
  next()
}

export const SESSION_COOKIE = COOKIE_NAME
