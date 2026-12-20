import path from 'node:path'
import fs from 'node:fs'
import express from 'express'
import helmet from 'helmet'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import { config } from './config.js'
import { migrate, db } from './db.js'
import { attachUser, requireSameOrigin } from './auth.js'
import { ApiError, errorHandler, notFound, wrap } from './errors.js'
import { authRouter } from './routes/auth.js'
import { roomsRouter } from './routes/rooms.js'
import { bookingsRouter } from './routes/bookings.js'
import { adminRouter } from './routes/admin.js'
import { publicRouter } from './routes/public.js'
import {
  applyExpiredSession,
  applyPaidSession,
  constructWebhookEvent,
} from './payments.js'
import { seed } from './seed.js'

migrate()
if (db.prepare('SELECT COUNT(*) AS n FROM rooms').get().n === 0) {
  seed({ silent: true })
}

const app = express()
app.disable('x-powered-by')
if (config.isProd) app.set('trust proxy', 1)

app.use(
  helmet({
    contentSecurityPolicy: config.isProd
      ? {
          useDefaults: true,
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'blob:'],
            fontSrc: ["'self'", 'data:'],
            connectSrc: ["'self'"],
            formAction: ["'self'", 'https://checkout.stripe.com'],
            frameAncestors: ["'none'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            upgradeInsecureRequests: [],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
  }),
)
app.use(compression())
app.use(cookieParser())

// Stripe requires the raw request body, so this route is mounted before JSON parsing.
app.post(
  '/api/webhooks/stripe',
  express.raw({ type: 'application/json' }),
  wrap(async (req, res) => {
    const signature = req.get('stripe-signature')
    if (!signature) throw new ApiError(400, 'Missing Stripe signature.')
    const event = await constructWebhookEvent(req.body, signature)
    if (
      event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded'
    ) {
      applyPaidSession(event.data.object)
    }
    if (event.type === 'checkout.session.expired') {
      applyExpiredSession(event.data.object)
    }
    res.json({ received: true })
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: false }))
app.use(attachUser)
app.use(requireSameOrigin)

app.use(
  '/uploads',
  express.static(config.uploadsDir, {
    maxAge: '30d',
    fallthrough: true,
    index: false,
  }),
)
app.use('/uploads', (req, res) => {
  res.status(404).end()
})

app.use('/api/auth', authRouter)
app.use('/api/rooms', roomsRouter)
app.use('/api/bookings', bookingsRouter)
app.use('/api/admin', adminRouter)
app.use('/api', publicRouter)

const distPath = path.resolve(process.cwd(), 'dist')
if (fs.existsSync(distPath)) {
  app.use(
    express.static(distPath, {
      maxAge: '7d',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache')
      },
    }),
  )
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next()
    res.sendFile(path.join(distPath, 'index.html'))
  })
} else if (config.isProd) {
  console.warn('[maison-elysee] dist/ not found. Run `npm run build` before starting in production.')
}

app.use('/api', notFound)
app.use(notFound)
app.use(errorHandler)

const server = app.listen(config.port, () => {
  console.log(
    `[maison-elysee] API listening on http://localhost:${config.port} (${config.isProd ? 'production' : 'development'})`,
  )
  console.log(
    `[maison-elysee] Online payment: ${config.stripe.secretKey ? 'Stripe configured' : 'not configured (bookings remain pending, no charge is taken)'}`,
  )
})

function shutdown(signal) {
  console.log(`\n[maison-elysee] ${signal} received, closing server.`)
  server.close(() => {
    try {
      db.close()
    } catch {
      /* ignore */
    }
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 5000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
