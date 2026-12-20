import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(__dirname, '..')

const isProd = process.env.NODE_ENV === 'production'

export const config = {
  isProd,
  port: Number(process.env.PORT || 4010),
  appOrigin: (process.env.APP_ORIGIN || 'http://localhost:5174').replace(/\/$/, ''),
  databasePath: process.env.DATABASE_PATH
    ? path.resolve(ROOT, process.env.DATABASE_PATH)
    : path.join(ROOT, 'data', 'maison-elysee.db'),
  uploadsDir: path.join(ROOT, 'server', 'uploads'),
  jwtSecret:
    process.env.JWT_SECRET ||
    'maison-elysee-development-secret-do-not-use-in-production-9f2c',
  sessionDays: 7,
  currency: 'usd',
  taxRate: 0.12,
  maxNights: 30,
  holdMinutes: 45,
  admin: {
    name: process.env.ADMIN_NAME || 'Ã‰lise Marchand',
    email: (process.env.ADMIN_EMAIL || 'admin@maisonelysee.com').toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'ElyseeAdmin!2026',
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    publishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || '',
  },
  contact: {
    reservations: 'reservations@maisonelysee.com',
    concierge: 'concierge@maisonelysee.com',
    phone: '+248 4 000 000',
    address: "Pointe d'Ã‰lysÃ©e, MahÃ©, Republic of Seychelles",
  },
}

if (isProd && !process.env.JWT_SECRET) {
  console.warn(
    '[maison-elysee] JWT_SECRET is not set. Sessions will use the development secret.',
  )
}

export const paymentConfigured = Boolean(config.stripe.secretKey)
