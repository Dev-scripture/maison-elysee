import { config } from './config.js'
import { ApiError } from './errors.js'

const DAY_MS = 86_400_000

export function todayISO() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}

export function nightsBetween(checkIn, checkOut) {
  const start = parseISODate(checkIn)
  const end = parseISODate(checkOut)
  if (!start || !end) return 0
  return Math.round((end.getTime() - start.getTime()) / DAY_MS)
}

export function assertStayRange(checkIn, checkOut) {
  const start = parseISODate(checkIn)
  const end = parseISODate(checkOut)
  if (!start || !end) {
    throw new ApiError(400, 'Please choose valid arrival and departure dates.')
  }
  if (end <= start) {
    throw new ApiError(400, 'Departure must be after arrival.')
  }
  const nights = nightsBetween(checkIn, checkOut)
  if (nights < 1) {
    throw new ApiError(400, 'A stay must include at least one night.')
  }
  if (nights > config.maxNights) {
    throw new ApiError(
      400,
      `For stays longer than ${config.maxNights} nights, please contact our reservations team.`,
    )
  }
  if (start < parseISODate(todayISO())) {
    throw new ApiError(400, 'Arrival cannot be in the past.')
  }
  const horizon = new Date(Date.now() + 365 * DAY_MS)
  if (start > horizon) {
    throw new ApiError(400, 'We are currently accepting stays within the next twelve months.')
  }
  return nights
}

export function computeQuote(room, checkIn, checkOut, roomsCount = 1) {
  const nights = nightsBetween(checkIn, checkOut)
  const accommodation = room.price_cents * nights * roomsCount
  const taxes = Math.round(accommodation * config.taxRate)
  return {
    nights,
    rooms: roomsCount,
    nightlyRate: room.price_cents,
    accommodationCents: accommodation,
    taxesCents: taxes,
    totalCents: accommodation + taxes,
    currency: config.currency,
  }
}
