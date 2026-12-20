export const API_BASE = import.meta.env.VITE_API_BASE || '/api'

export class ApiError extends Error {
  status: number
  details?: { field: string; message: string }[]

  constructor(status: number, message: string, details?: { field: string; message: string }[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown }

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options
  const isForm = body instanceof FormData
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      ...(isForm ? {} : body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  })

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error || `Request failed (${response.status}).`,
      payload?.details,
    )
  }
  return payload as T
}

function query(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const result = search.toString()
  return result ? `?${result}` : ''
}

export interface GalleryImage {
  src: string
  alt: string
}

export interface Room {
  id: number
  slug: string
  name: string
  category: string
  tagline: string
  description: string
  longDescription: string
  sizeSqm: number
  capacity: number
  beds: string
  view: string
  priceCents: number
  price: number
  totalUnits: number
  image: string
  imageAlt: string
  gallery: GalleryImage[]
  amenities: string[]
  featured: boolean
  active: boolean
  sortOrder: number
  createdAt?: string
  updatedAt?: string
}

export interface Quote {
  nights: number
  rooms: number
  nightlyRate: number
  accommodationCents: number
  taxesCents: number
  totalCents: number
  currency: string
}

export interface AvailabilityRoom {
  room: Room
  availableUnits: number
  isAvailable: boolean
  isClosed: boolean
  quote: Quote | null
}

export interface AvailabilityResponse {
  query: { checkIn: string; checkOut: string; guests: number; rooms: number }
  rooms: AvailabilityRoom[]
  availableCount: number
}

export interface User {
  id: number
  name: string
  email: string
  role: 'guest' | 'admin'
  phone: string | null
  createdAt: string
}

export interface PaymentInfo {
  configured: boolean
  provider: 'stripe' | null
  mode: 'test' | 'live'
  currency: string
  checkoutUrl?: string | null
  error?: string
}

export interface Booking {
  id: number
  reference: string
  roomId: number
  roomName: string
  roomSlug: string
  roomImage: string
  checkIn: string
  checkOut: string
  nights: number
  guests: number
  rooms: number
  firstName: string
  lastName: string
  email: string
  phone: string | null
  country: string | null
  arrivalTime: string | null
  specialRequests: string | null
  totalCents: number
  total: number
  currency: string
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  paymentStatus: 'unpaid' | 'paid' | 'refunded' | 'failed'
  paymentProvider: string | null
  createdAt: string
  updatedAt: string
}

export interface BookingResponse {
  booking: Booking
  room: Room
  confirmationToken: string
  payment: PaymentInfo
}

export interface ConfigResponse {
  payment: PaymentInfo
  contact: {
    reservations: string
    concierge: string
    phone: string
    address: string
  }
  currency: string
  taxRate: number
  maxNights: number
}

export interface AdminStats {
  totalRooms: number
  totalBookings: number
  arrivals: number
  revenueCents: number
  revenue: number
  newMessages: number
  subscribers: number
  pending: number
}

export interface AdminBooking extends Booking {
  adminNotes: string | null
}

export interface ContactMessage {
  id: number
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
  status: 'new' | 'handled'
  createdAt: string
}

export interface GuestRecord {
  email: string
  name: string
  phone: string | null
  stays: number
  lastStay: string
  spendCents: number
  spend: number
}

export const api = {
  getConfig: () => request<ConfigResponse>('/config'),

  getRooms: (params: { category?: string; sort?: string; guests?: number } = {}) =>
    request<{ rooms: Room[]; categories: { category: string; count: number }[] }>(
      `/rooms${query(params)}`,
    ),

  getRoom: (slug: string) =>
    request<{ room: Room; related: Room[] }>(`/rooms/${encodeURIComponent(slug)}`),

  checkAvailability: (params: {
    checkIn: string
    checkOut: string
    guests: number
    rooms?: number
  }) => request<AvailabilityResponse>(`/rooms/availability${query(params)}`),

  createBooking: (payload: Record<string, unknown>) =>
    request<BookingResponse>('/bookings', { method: 'POST', body: payload }),

  getBooking: (reference: string, token?: string) =>
    request<{ booking: Booking; payment: PaymentInfo }>(
      `/bookings/${encodeURIComponent(reference)}${query({ token })}`,
    ),

  getMyBookings: () => request<{ bookings: Booking[] }>('/bookings/mine'),

  cancelBooking: (reference: string, token?: string) =>
    request<{ booking: Booking; message: string }>(
      `/bookings/${encodeURIComponent(reference)}/cancel`,
      { method: 'POST', body: { token } },
    ),

  confirmPayment: (reference: string, sessionId: string, token?: string) =>
    request<{ booking: Booking; payment: PaymentInfo }>(
      `/bookings/${encodeURIComponent(reference)}/confirm-payment`,
      { method: 'POST', body: { sessionId, token } },
    ),

  retryPayment: (reference: string, token?: string) =>
    request<{ checkoutUrl: string }>(`/bookings/${encodeURIComponent(reference)}/pay`, {
      method: 'POST',
      body: { token },
    }),

  login: (email: string, password: string) =>
    request<{ user: User }>('/auth/login', { method: 'POST', body: { email, password } }),

  register: (payload: { name: string; email: string; password: string; phone?: string }) =>
    request<{ user: User }>('/auth/register', { method: 'POST', body: payload }),

  logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),

  me: () => request<{ user: User | null }>('/auth/me'),

  updateProfile: (payload: { name: string; phone?: string }) =>
    request<{ user: User }>('/auth/me', { method: 'PATCH', body: payload }),

  contact: (payload: Record<string, string>) =>
    request<{ ok: true; message: string }>('/contact', { method: 'POST', body: payload }),

  newsletter: (email: string, source = 'footer') =>
    request<{ ok: true; message: string; alreadySubscribed?: boolean }>('/newsletter', {
      method: 'POST',
      body: { email, source },
    }),

  admin: {
    stats: () =>
      request<{
        stats: AdminStats
        recent: AdminBooking[]
        upcoming: AdminBooking[]
      }>('/admin/stats'),

    rooms: () => request<{ rooms: Room[] }>('/admin/rooms'),

    createRoom: (payload: Record<string, unknown>) =>
      request<{ room: Room }>('/admin/rooms', { method: 'POST', body: payload }),

    updateRoom: (id: number, payload: Record<string, unknown>) =>
      request<{ room: Room }>(`/admin/rooms/${id}`, { method: 'PATCH', body: payload }),

    deleteRoom: (id: number) =>
      request<{ deleted?: boolean; deactivated?: boolean; message?: string }>(
        `/admin/rooms/${id}`,
        { method: 'DELETE' },
      ),

    uploadImages: (files: File[]) => {
      const form = new FormData()
      files.forEach((file) => form.append('images', file))
      return request<{ urls: string[] }>('/admin/uploads', { method: 'POST', body: form })
    },

    bookings: (params: { status?: string; q?: string } = {}) =>
      request<{ bookings: AdminBooking[] }>(`/admin/bookings${query(params)}`),

    updateBooking: (
      id: number,
      payload: { status: string; paymentStatus?: string; adminNotes?: string },
    ) => request<{ booking: AdminBooking }>(`/admin/bookings/${id}`, { method: 'PATCH', body: payload }),

    availability: (roomId: number) =>
      request<{
        room: Room | null
        bookings: {
          id: number
          reference: string
          checkIn: string
          checkOut: string
          rooms: number
          guests: number
          status: string
          guest: string
        }[]
        blocks: { id: number; startDate: string; endDate: string; reason: string | null }[]
      }>(`/admin/availability${query({ roomId })}`),

    createBlock: (payload: { roomId: number; startDate: string; endDate: string; reason?: string }) =>
      request<{ block: unknown }>('/admin/blocks', { method: 'POST', body: payload }),

    deleteBlock: (id: number) =>
      request<{ deleted: true }>(`/admin/blocks/${id}`, { method: 'DELETE' }),

    guests: () => request<{ guests: GuestRecord[] }>('/admin/guests'),

    messages: () => request<{ messages: ContactMessage[] }>('/admin/messages'),

    updateMessage: (id: number, status: 'new' | 'handled') =>
      request<{ ok: true }>(`/admin/messages/${id}`, { method: 'PATCH', body: { status } }),

    subscribers: () =>
      request<{ subscribers: { id: number; email: string; source: string; created_at: string }[] }>(
        '/admin/subscribers',
      ),
  },
}
