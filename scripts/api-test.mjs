// End-to-end API checks for Maison Ã‰lysÃ©e.
// Usage: node scripts/api-test.mjs [baseUrl]
// The script creates and then cancels a test booking and removes a temporary room.

const base = (process.argv[2] || 'http://localhost:4010').replace(/\/$/, '')
let cookie = ''
const results = []

function remember(response) {
  const setCookies = response.headers.getSetCookie?.() || []
  if (setCookies.length) cookie = setCookies.map((item) => item.split(';')[0]).join('; ')
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) }
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  if (cookie) headers.Cookie = cookie
  const response = await fetch(base + path, { ...options, headers })
  remember(response)
  const type = response.headers.get('content-type') || ''
  const data = type.includes('application/json') ? await response.json() : await response.text()
  return { status: response.status, data, response }
}

function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail })
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ` â€” ${detail}` : ''}`)
}

function iso(offset) {
  return new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
}

const health = await request('/api/health')
check('health endpoint', health.status === 200 && health.data.ok)

const config = await request('/api/config')
check('public config', config.status === 200 && config.data.payment && config.data.contact)
check(
  'payment is honest about configuration',
  config.data.payment.configured === true || config.data.payment.configured === false,
  `configured=${config.data.payment.configured}`,
)

const rooms = await request('/api/rooms')
check('rooms list', rooms.status === 200 && Array.isArray(rooms.data.rooms) && rooms.data.rooms.length >= 4, `${rooms.data.rooms?.length} rooms`)

const slug = rooms.data.rooms[0]?.slug
const room = await request(`/api/rooms/${slug}`)
check('room detail', room.status === 200 && room.data.room.slug === slug)
check('room gallery normalised', Array.isArray(room.data.room.gallery) && typeof room.data.room.gallery[0] === 'object')

const checkIn = iso(120)
const checkOut = iso(123)
const availability = await request(`/api/rooms/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=2&rooms=1`)
check(
  'availability returns quote',
  availability.status === 200 &&
    availability.data.rooms.some((item) => item.isAvailable && item.quote?.totalCents > 0),
)

const badRange = await request(`/api/rooms/availability?checkIn=${checkOut}&checkOut=${checkIn}&guests=2`)
check('invalid date range rejected', badRange.status === 400)

const unauthorisedAdmin = await request('/api/admin/stats')
check('admin protected without session', unauthorisedAdmin.status === 401)

const login = await request('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email: 'admin@maisonelysee.com', password: 'ElyseeAdmin!2026' }),
})
check('admin login', login.status === 200 && login.data.user?.role === 'admin')

const adminStats = await request('/api/admin/stats')
check('admin stats', adminStats.status === 200 && adminStats.data.stats.totalRooms >= 4)

const adminRooms = await request('/api/admin/rooms')
check('admin rooms', adminRooms.status === 200 && adminRooms.data.rooms.length >= 4)

const tempSlug = `api-test-room-${Date.now()}`
const createRoom = await request('/api/admin/rooms', {
  method: 'POST',
  body: JSON.stringify({
    name: 'API Test Room',
    slug: tempSlug,
    category: 'Rooms',
    tagline: 'Temporary test category',
    description: 'A temporary room created by the automated API test and removed afterwards.',
    longDescription: 'Temporary.',
    sizeSqm: 40,
    capacity: 2,
    beds: 'One king bed',
    view: 'Garden',
    price: 300,
    totalUnits: 1,
    image: '/images/rooms/deluxe-garden-room.jpg',
    imageAlt: 'Temporary test room',
    gallery: [{ src: '/images/rooms/deluxe-garden-room-2.jpg', alt: 'Temporary test gallery' }],
    amenities: ['Test amenity'],
    featured: false,
    active: true,
    sortOrder: 99,
  }),
})
check('admin create room', createRoom.status === 201 && createRoom.data.room?.slug === tempSlug)

const tempId = createRoom.data.room?.id
if (tempId) {
  const updateRoom = await request(`/api/admin/rooms/${tempId}`, {
    method: 'PATCH',
    body: JSON.stringify({ price: 350, active: false }),
  })
  check('admin update room', updateRoom.status === 200 && updateRoom.data.room.price === 350)

  const deleteRoom = await request(`/api/admin/rooms/${tempId}`, { method: 'DELETE' })
  check('admin delete room', deleteRoom.status === 200 && deleteRoom.data.deleted === true)
}

// Leave the admin session so the public access rules are tested properly.
const adminLogout = await request('/api/auth/logout', { method: 'POST' })
check('admin logout', adminLogout.status === 200)

const createBooking = await request('/api/bookings', {
  method: 'POST',
  body: JSON.stringify({
    roomId: rooms.data.rooms[0].id,
    checkIn,
    checkOut,
    guests: 2,
    rooms: 1,
    firstName: 'API',
    lastName: 'Tester',
    email: 'api.tester@example.com',
    phone: '+248 400 0000',
    country: 'Seychelles',
    arrivalTime: 'Afternoon (14:00â€“17:00)',
    specialRequests: 'Automated test booking â€” will be cancelled.',
    termsAccepted: true,
  }),
})
check('booking created', createBooking.status === 201 && Boolean(createBooking.data.booking?.reference))
check(
  'booking never claims payment without provider',
  createBooking.data.booking?.paymentStatus === 'unpaid' &&
    createBooking.data.payment?.checkoutUrl == null,
  `payment configured=${createBooking.data.payment?.configured}`,
)

const reference = createBooking.data.booking?.reference
const token = createBooking.data.confirmationToken
const lookup = await request(`/api/bookings/${reference}?token=${token}`)
check('booking lookup with token', lookup.status === 200 && lookup.data.booking.reference === reference)

const badLookup = await request(`/api/bookings/${reference}?token=wrong-token`)
check('booking lookup rejects wrong token', badLookup.status === 404)

const cancel = await request(`/api/bookings/${reference}/cancel`, {
  method: 'POST',
  body: JSON.stringify({ token }),
})
check('booking cancel', cancel.status === 200 && cancel.data.booking.status === 'cancelled')

const overlap = await request('/api/bookings', {
  method: 'POST',
  body: JSON.stringify({
    roomId: rooms.data.rooms[0].id,
    checkIn,
    checkOut,
    guests: 2,
    rooms: 1,
    firstName: 'API',
    lastName: 'Tester',
    email: 'api.tester@example.com',
    phone: '+248 400 0000',
    termsAccepted: true,
  }),
})
check('booking creation works after cancellation', overlap.status === 201)
if (overlap.status === 201) {
  await request(`/api/bookings/${overlap.data.booking.reference}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ token: overlap.data.confirmationToken }),
  })
}

// Overbooking: the Royal Penthouse has one unit, so a second overlapping
// reservation must be refused while the first is pending.
const penthouse = rooms.data.rooms.find((item) => item.totalUnits === 1)
if (penthouse) {
  const phIn = iso(200)
  const phOut = iso(203)
  const first = await request('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      roomId: penthouse.id,
      checkIn: phIn,
      checkOut: phOut,
      guests: 2,
      rooms: 1,
      firstName: 'Overlap',
      lastName: 'One',
      email: 'overlap.one@example.com',
      phone: '+248 400 0002',
      termsAccepted: true,
    }),
  })
  check('single-unit room booked', first.status === 201)

  const second = await request('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      roomId: penthouse.id,
      checkIn: phIn,
      checkOut: phOut,
      guests: 2,
      rooms: 1,
      firstName: 'Overlap',
      lastName: 'Two',
      email: 'overlap.two@example.com',
      phone: '+248 400 0003',
      termsAccepted: true,
    }),
  })
  check('overlapping booking refused', second.status === 409, `status=${second.status}`)

  if (first.status === 201) {
    await request(`/api/bookings/${first.data.booking.reference}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ token: first.data.confirmationToken }),
    })
  }
}

const overCapacity = await request('/api/bookings', {
  method: 'POST',
  body: JSON.stringify({
    roomId: rooms.data.rooms[0].id,
    checkIn: iso(240),
    checkOut: iso(242),
    guests: 12,
    rooms: 1,
    firstName: 'Too',
    lastName: 'Many',
    email: 'too.many@example.com',
    phone: '+248 400 0004',
    termsAccepted: true,
  }),
})
check('capacity limit enforced', overCapacity.status === 400, `status=${overCapacity.status}`)

const contact = await request('/api/contact', {
  method: 'POST',
  body: JSON.stringify({
    name: 'API Test',
    email: 'api.contact@example.com',
    subject: 'Reservation enquiry',
    message: 'This is an automated contact-form test message.',
  }),
})
check('contact form', contact.status === 201 && contact.data.ok)

const newsletter = await request('/api/newsletter', {
  method: 'POST',
  body: JSON.stringify({ email: `api.newsletter.${Date.now()}@example.com`, source: 'api-test' }),
})
check('newsletter subscription', newsletter.status === 201 && newsletter.data.ok)

const guestLogin = await request('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email: 'guest@maisonelysee.com', password: 'GuestStay!2026' }),
})
check('guest login', guestLogin.status === 200 && guestLogin.data.user?.role === 'guest')

const mine = await request('/api/bookings/mine')
check('guest bookings', mine.status === 200 && Array.isArray(mine.data.bookings))

const registerEmail = `api.user.${Date.now()}@example.com`
const register = await request('/api/auth/register', {
  method: 'POST',
  body: JSON.stringify({ name: 'API Guest', email: registerEmail, password: 'TestPass123', phone: '+248 400 0001' }),
})
check('user registration', register.status === 201 && register.data.user?.email === registerEmail)

const logout = await request('/api/auth/logout', { method: 'POST' })
check('logout', logout.status === 200)

const failed = results.filter((result) => !result.ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`)
if (failed.length) {
  console.log('Failures:')
  failed.forEach((item) => console.log(`- ${item.name}: ${item.detail}`))
  process.exit(1)
}
