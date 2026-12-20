import { z } from 'zod'
import { parseISODate } from './pricing.js'

const dateField = z
  .string()
  .trim()
  .refine((value) => Boolean(parseISODate(value)), 'Enter a valid date (YYYY-MM-DD).')

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(160, 'That email address is too long.')

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(80),
  email: emailField,
  password: z
    .string()
    .min(8, 'Use at least 8 characters.')
    .max(128, 'That password is too long.')
    .regex(/[A-Za-z]/, 'Include at least one letter.')
    .regex(/[0-9]/, 'Include at least one number.'),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
})

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.').max(128),
})

export const availabilitySchema = z.object({
  checkIn: dateField,
  checkOut: dateField,
  guests: z.coerce.number().int().min(1).max(12),
  rooms: z.coerce.number().int().min(1).max(4).default(1),
})

export const bookingSchema = z.object({
  roomId: z.coerce.number().int().positive(),
  checkIn: dateField,
  checkOut: dateField,
  guests: z.coerce.number().int().min(1).max(12),
  rooms: z.coerce.number().int().min(1).max(4).default(1),
  firstName: z.string().trim().min(1, 'Enter your first name.').max(60),
  lastName: z.string().trim().min(1, 'Enter your last name.').max(60),
  email: emailField,
  phone: z.string().trim().min(5, 'Enter a contact number.').max(40),
  country: z.string().trim().max(80).optional().or(z.literal('')),
  arrivalTime: z.string().trim().max(40).optional().or(z.literal('')),
  specialRequests: z.string().trim().max(1200).optional().or(z.literal('')),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Please accept the reservation terms.' }),
  }),
})

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(80),
  email: emailField,
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  subject: z.string().trim().min(2, 'Choose a subject.').max(120),
  message: z.string().trim().min(10, 'Tell us a little more.').max(3000),
})

export const newsletterSchema = z.object({
  email: emailField,
  source: z.string().trim().max(60).optional(),
})

const roomBase = {
  name: z.string().trim().min(2).max(90),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(90)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use a lowercase URL slug, e.g. garden-suite.'),
  category: z.string().trim().min(2).max(40),
  tagline: z.string().trim().max(160).optional().or(z.literal('')),
  description: z.string().trim().min(10).max(1200),
  longDescription: z.string().trim().max(5000).optional().or(z.literal('')),
  sizeSqm: z.coerce.number().int().min(1).max(2000),
  capacity: z.coerce.number().int().min(1).max(12),
  beds: z.string().trim().max(80).optional().or(z.literal('')),
  view: z.string().trim().max(80).optional().or(z.literal('')),
  price: z.coerce.number().min(0).max(100000),
  totalUnits: z.coerce.number().int().min(0).max(200),
  image: z.string().trim().min(1).max(500),
  imageAlt: z.string().trim().max(240).optional().or(z.literal('')),
  gallery: z
    .array(
      z.union([
        z.string().trim().min(1).max(500),
        z.object({
          src: z.string().trim().min(1).max(500),
          alt: z.string().trim().max(240).optional(),
        }),
      ]),
    )
    .max(12)
    .optional(),
  amenities: z.array(z.string().trim().max(120)).max(30).optional(),
  featured: z.boolean().optional(),
  active: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
}

export const roomCreateSchema = z.object(roomBase)
export const roomUpdateSchema = z.object(roomBase).partial()

export const bookingStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed']),
  paymentStatus: z.enum(['unpaid', 'paid', 'refunded', 'failed']).optional(),
  adminNotes: z.string().trim().max(2000).optional().or(z.literal('')),
})

export const blockSchema = z.object({
  roomId: z.coerce.number().int().positive(),
  startDate: dateField,
  endDate: dateField,
  reason: z.string().trim().max(200).optional().or(z.literal('')),
})

export const messageStatusSchema = z.object({
  status: z.enum(['new', 'handled']),
})
