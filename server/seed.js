import { pathToFileURL } from 'node:url'
import { db, migrate } from './db.js'
import { config } from './config.js'
import { hashPassword } from './auth.js'
import { computeQuote } from './pricing.js'

const image = (path) => `/images/${path}`

const rooms = [
  {
    slug: 'deluxe-garden-room',
    name: 'Deluxe Garden Room',
    category: 'Rooms',
    tagline: 'A quiet corner of the garden.',
    description:
      'A light-filled retreat opening onto the frangipani gardens, with a private terrace, a deep soaking tub and the soft hush of the estate at dusk.',
    longDescription:
      "The Deluxe Garden Room is our most intimate expression of the Maison: cool limestone underfoot, ivory linen, and shutters that open onto a private terrace scented with frangipani. Mornings arrive slowly here — coffee on the terrace, the sound of water in the distance, nowhere in particular to be.\n\nThe room is composed around a king bed dressed in Egyptian cotton, a writing desk looking into the garden, and a bathroom in honed stone with a freestanding bath and rain shower. Thoughtful details — a hand-thrown carafe, a linen robe, a book chosen by our librarian — make the room feel less like a hotel and more like a house that has been expecting you.",
    sizeSqm: 48,
    capacity: 2,
    beds: 'One king bed',
    view: 'Garden',
    priceCents: 48_000,
    totalUnits: 8,
    featured: 1,
    sortOrder: 1,
    image: image('rooms/deluxe-garden-room.jpg'),
    imageAlt: 'Deluxe Garden Room with a king bed, linen curtains and garden light',
    gallery: [
      { src: image('rooms/deluxe-garden-room-2.jpg'), alt: 'Private terrace of the Deluxe Garden Room' },
      { src: image('rooms/deluxe-garden-room-3.jpg'), alt: 'Writing desk and garden view in the Deluxe Garden Room' },
      { src: image('rooms/deluxe-garden-room-bath.jpg'), alt: 'Stone bathroom with freestanding bath' },
    ],
    amenities: [
      'Private garden terrace',
      'Freestanding bath and rain shower',
      'King bed with Egyptian cotton linen',
      'Nespresso and tea service',
      'Complimentary breakfast',
      'High-speed Wi-Fi',
      'Climate control',
      'Curated minibar',
      'In-room safe',
      'Evening turndown',
    ],
  },
  {
    slug: 'executive-ocean-suite',
    name: 'Executive Ocean Suite',
    category: 'Suites',
    tagline: 'The Indian Ocean, at your window.',
    description:
      'A generous suite with a separate sitting room and a wide balcony facing the water — made for long lunches, late conversations and the luxury of an unhurried morning.',
    longDescription:
      "The Executive Ocean Suite places the sea at the centre of the room. A wall of sliding glass opens the sitting room to a private balcony, where the horizon shifts from silver to rose over the course of the day. Inside, the palette is warm and quiet: oak, raw silk, ivory linen and a single bronze lamp.\n\nThe suite includes a separate living room, a dining table for four, a generous dressing area and a bathroom in pale stone with a soaking tub positioned to catch the view. It is equally suited to a romantic escape and to a longer stay in which work and rest need to coexist gracefully.",
    sizeSqm: 82,
    capacity: 3,
    beds: 'One king bed and daybed',
    view: 'Ocean',
    priceCents: 92_000,
    totalUnits: 5,
    featured: 1,
    sortOrder: 2,
    image: image('rooms/executive-ocean-suite.jpg'),
    imageAlt: 'Executive Ocean Suite sitting room opening to an ocean balcony',
    gallery: [
      { src: image('rooms/executive-ocean-suite-2.jpg'), alt: 'Ocean-facing balcony of the Executive Ocean Suite' },
      { src: image('rooms/executive-ocean-suite-3.jpg'), alt: 'Dressing area and reading corner in the Executive Ocean Suite' },
      { src: image('rooms/executive-ocean-suite-bath.jpg'), alt: 'Stone bathroom with ocean view from the bath' },
    ],
    amenities: [
      'Private ocean-view balcony',
      'Separate sitting room',
      'Dining table for four',
      'Soaking tub with sea view',
      'Daily breakfast',
      'Butler service on request',
      'Nespresso and tea service',
      'High-speed Wi-Fi',
      'Curated minibar',
      'Evening turndown',
    ],
  },
  {
    slug: 'presidential-suite',
    name: 'Presidential Suite',
    category: 'Suites',
    tagline: 'A residence in the trees.',
    description:
      'Two bedrooms, a formal sitting room and a wraparound terrace above the gardens — a private residence for families and friends who prefer to travel without compromise.',
    longDescription:
      "Set on the highest garden level, the Presidential Suite is a house within the Maison. Two bedrooms open onto a wraparound terrace where breakfast can be served at any hour, and the formal sitting room — with its deep sofas, writing desk and piano — is made for the kind of evening that stretches pleasantly past midnight.\n\nA dedicated host looks after the details: a favourite tea, a table by the water, a car waiting at the door. The suite also includes a private dining room for six, a study, and bathrooms in veined marble with double vanities and a freestanding bath.",
    sizeSqm: 165,
    capacity: 4,
    beds: 'Two king bedrooms',
    view: 'Garden and ocean',
    priceCents: 240_000,
    totalUnits: 2,
    featured: 1,
    sortOrder: 3,
    image: image('rooms/presidential-suite.jpg'),
    imageAlt: 'Presidential Suite sitting room with deep sofas and garden light',
    gallery: [
      { src: image('rooms/presidential-suite-2.jpg'), alt: 'Formal dining room of the Presidential Suite' },
      { src: image('rooms/presidential-suite-3.jpg'), alt: 'Second bedroom of the Presidential Suite' },
      { src: image('rooms/presidential-suite-terrace.jpg'), alt: 'Wraparound terrace of the Presidential Suite' },
    ],
    amenities: [
      'Two king bedrooms',
      'Wraparound private terrace',
      'Formal sitting room and study',
      'Private dining room for six',
      'Dedicated suite host',
      'Marble bathrooms with double vanities',
      'Daily breakfast and afternoon tea',
      'Airport transfer included',
      'High-speed Wi-Fi',
      'Evening turndown',
    ],
  },
  {
    slug: 'royal-penthouse',
    name: 'Royal Penthouse',
    category: 'Penthouse',
    tagline: 'The whole horizon, privately yours.',
    description:
      'Our crowning residence: three bedrooms, a rooftop pool, an open-air dining pavilion and uninterrupted views across the bay. Arrive by private lift and leave the world below.',
    longDescription:
      "The Royal Penthouse occupies the entire upper level of the Maison, reached by a private lift and entered through a courtyard of frangipani and water. Three bedroom suites open onto the roof terrace, where a heated infinity pool appears to meet the bay and a dining pavilion seats twelve beneath the stars.\n\nInside, the scale is generous but never impersonal: a double-height living room, a library, a professional kitchen with a private chef on request, and a spa bathroom with a hammam. A dedicated team — host, chef and housekeeper — is available throughout the stay. This is the most private address on the estate, and the one most often reserved a year in advance.",
    sizeSqm: 280,
    capacity: 6,
    beds: 'Three king bedrooms',
    view: 'Panoramic ocean',
    priceCents: 480_000,
    totalUnits: 1,
    featured: 1,
    sortOrder: 4,
    image: image('rooms/royal-penthouse.jpg'),
    imageAlt: 'Royal Penthouse living room with double-height windows and sea view',
    gallery: [
      { src: image('rooms/royal-penthouse-2.jpg'), alt: 'Rooftop infinity pool of the Royal Penthouse' },
      { src: image('rooms/royal-penthouse-3.jpg'), alt: 'Principal bedroom of the Royal Penthouse' },
      { src: image('rooms/royal-penthouse-terrace.jpg'), alt: 'Open-air dining pavilion on the Royal Penthouse terrace' },
    ],
    amenities: [
      'Three bedroom suites',
      'Private rooftop infinity pool',
      'Open-air dining pavilion for twelve',
      'Private lift and entrance',
      'Dedicated host, chef and housekeeper',
      'Hammam and spa bathroom',
      'Private library and study',
      'Chauffeured car throughout the stay',
      'Daily breakfast and evening canapés',
      'Priority restaurant reservations',
    ],
  },
  {
    slug: 'garden-villa',
    name: 'Garden Villa',
    category: 'Villas',
    tagline: 'A walled garden, a private pool.',
    description:
      'A two-bedroom villa hidden within the estate gardens, with a private plunge pool, an outdoor shower and a shaded pavilion for long, lazy afternoons.',
    longDescription:
      "The Garden Villa is built around a walled tropical garden, where the only sounds are birdsong and water moving through the pool. Two bedrooms open directly onto the terrace; the living pavilion is open to the breeze on three sides, with a daybed, a dining table and a small kitchen for the mornings you prefer not to leave.\n\nA private plunge pool sits at the centre of the garden, shaded by a mature tamarind tree. The villa is a short walk from the spa and the main house, but feels entirely its own — ideal for families or two couples travelling together.",
    sizeSqm: 120,
    capacity: 4,
    beds: 'Two king bedrooms',
    view: 'Private garden',
    priceCents: 185_000,
    totalUnits: 3,
    featured: 0,
    sortOrder: 5,
    image: image('rooms/garden-villa.jpg'),
    imageAlt: 'Garden Villa living pavilion opening onto a private plunge pool',
    gallery: [
      { src: image('rooms/garden-villa-2.jpg'), alt: 'Private plunge pool and shaded terrace of the Garden Villa' },
      { src: image('rooms/garden-villa-3.jpg'), alt: 'Second bedroom of the Garden Villa' },
      { src: image('rooms/garden-villa-pool.jpg'), alt: 'Outdoor shower and tropical planting at the Garden Villa' },
    ],
    amenities: [
      'Two king bedrooms',
      'Private plunge pool',
      'Walled tropical garden',
      'Open-air living pavilion',
      'Outdoor rain shower',
      'Kitchenette and dining terrace',
      'Daily breakfast',
      'High-speed Wi-Fi',
      'Bicycles for estate use',
      'Evening turndown',
    ],
  },
  {
    slug: 'ocean-pavilion',
    name: 'Ocean Pavilion',
    category: 'Villas',
    tagline: 'Barefoot luxury at the water’s edge.',
    description:
      'A single-bedroom pavilion set directly above the sand, with a private deck, an outdoor bath and a short, barefoot path to the sea.',
    longDescription:
      "The Ocean Pavilion is the closest residence to the water: a single bedroom, a sunlit bathroom and a wide timber deck that steps down toward the beach. The architecture is simple and quiet — white plaster, aged timber, linen — allowing the view to do the talking.\n\nAn outdoor bath is screened by palms, and breakfast is served on the deck whenever you wake. In the evening, the pavilion is lit by lanterns and the sound of the tide. It is a room for two, and for the particular pleasure of doing very little, beautifully.",
    sizeSqm: 95,
    capacity: 3,
    beds: 'One king bed and daybed',
    view: 'Oceanfront',
    priceCents: 135_000,
    totalUnits: 3,
    featured: 0,
    sortOrder: 6,
    image: image('rooms/ocean-pavilion.jpg'),
    imageAlt: 'Ocean Pavilion bedroom with open doors onto a timber deck',
    gallery: [
      { src: image('rooms/ocean-pavilion-2.jpg'), alt: 'Timber deck of the Ocean Pavilion above the sand' },
      { src: image('rooms/ocean-pavilion-3.jpg'), alt: 'Outdoor bath screened by palms at the Ocean Pavilion' },
      { src: image('rooms/ocean-pavilion-deck.jpg'), alt: 'Path from the Ocean Pavilion to the private beach' },
    ],
    amenities: [
      'Direct beach access',
      'Private timber deck',
      'Outdoor bath and rain shower',
      'King bed and daybed',
      'Breakfast served on the deck',
      'High-speed Wi-Fi',
      'Curated minibar',
      'Beach kit and linen robes',
      'Evening turndown',
      'Bicycles for estate use',
    ],
  },
]

function isoDate(offsetDays) {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10)
}

export function seed({ silent = false } = {}) {
  migrate()
  const log = (...args) => {
    if (!silent) console.log(...args)
  }

  if (db.prepare('SELECT COUNT(*) AS n FROM rooms').get().n > 0) {
    log('[seed] Rooms already present — skipping seed.')
    return { skipped: true }
  }

  const insertRoom = db.prepare(
    `INSERT INTO rooms (
       slug, name, category, tagline, description, long_description, size_sqm,
       capacity, beds, view, price_cents, total_units, image, image_alt,
       gallery, amenities, featured, active, sort_order
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
  )

  for (const room of rooms) {
    insertRoom.run(
      room.slug,
      room.name,
      room.category,
      room.tagline,
      room.description,
      room.longDescription,
      room.sizeSqm,
      room.capacity,
      room.beds,
      room.view,
      room.priceCents,
      room.totalUnits,
      room.image,
      room.imageAlt,
      JSON.stringify(room.gallery),
      JSON.stringify(room.amenities),
      room.featured,
      room.sortOrder,
    )
  }

  const adminExists = db
    .prepare('SELECT 1 FROM users WHERE email = ?')
    .get(config.admin.email)
  if (!adminExists) {
    db.prepare(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, 'admin')`,
    ).run(config.admin.name, config.admin.email, hashPassword(config.admin.password))
  }

  const guestEmail = 'guest@maisonelysee.com'
  if (!db.prepare('SELECT 1 FROM users WHERE email = ?').get(guestEmail)) {
    db.prepare(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES (?, ?, ?, ?, 'guest')`,
    ).run(
      'Camille Laurent',
      guestEmail,
      hashPassword('GuestStay!2026'),
      '+33 6 12 34 56 78',
    )
  }

  const roomRows = db.prepare('SELECT * FROM rooms').all()
  const bySlug = Object.fromEntries(roomRows.map((row) => [row.slug, row]))
  const guest = db.prepare('SELECT * FROM users WHERE email = ?').get(guestEmail)

  const demoBookings = [
    {
      reference: 'ME-DEMO01',
      room: bySlug['deluxe-garden-room'],
      checkIn: isoDate(14),
      checkOut: isoDate(17),
      guests: 2,
      rooms: 1,
      status: 'confirmed',
      paymentStatus: 'paid',
      firstName: 'Camille',
      lastName: 'Laurent',
      email: guestEmail,
      phone: '+33 6 12 34 56 78',
      country: 'France',
      arrivalTime: 'Afternoon (14:00–17:00)',
      requests: 'A quiet room away from the main path, if possible.',
    },
    {
      reference: 'ME-DEMO02',
      room: bySlug['executive-ocean-suite'],
      checkIn: isoDate(21),
      checkOut: isoDate(25),
      guests: 2,
      rooms: 1,
      status: 'pending',
      paymentStatus: 'unpaid',
      firstName: 'Jonah',
      lastName: 'Reid',
      email: 'jonah.reid@example.com',
      phone: '+44 7700 900 123',
      country: 'United Kingdom',
      arrivalTime: 'Evening (17:00–21:00)',
      requests: 'Celebrating an anniversary.',
    },
    {
      reference: 'ME-DEMO03',
      room: bySlug['presidential-suite'],
      checkIn: isoDate(35),
      checkOut: isoDate(38),
      guests: 4,
      rooms: 1,
      status: 'confirmed',
      paymentStatus: 'paid',
      firstName: 'Amara',
      lastName: 'Okafor',
      email: 'amara.okafor@example.com',
      phone: '+234 803 000 0000',
      country: 'Nigeria',
      arrivalTime: 'Afternoon (14:00–17:00)',
      requests: 'Two cots for young children; private dining on the first evening.',
    },
    {
      reference: 'ME-DEMO04',
      room: bySlug['ocean-pavilion'],
      checkIn: isoDate(-45),
      checkOut: isoDate(-41),
      guests: 2,
      rooms: 1,
      status: 'completed',
      paymentStatus: 'paid',
      firstName: 'Sofia',
      lastName: 'Marchetti',
      email: 'sofia.marchetti@example.com',
      phone: '+39 333 123 4567',
      country: 'Italy',
      arrivalTime: 'Morning (before 12:00)',
      requests: '',
    },
  ]

  const insertBooking = db.prepare(
    `INSERT INTO bookings (
       reference, access_token, user_id, room_id, check_in, check_out, nights,
       guests, rooms_count, first_name, last_name, email, phone, country,
       arrival_time, special_requests, total_cents, status, payment_status,
       payment_provider, admin_notes, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
  )

  for (const booking of demoBookings) {
    const quote = computeQuote(booking.room, booking.checkIn, booking.checkOut, booking.rooms)
    insertBooking.run(
      booking.reference,
      `demo-token-${booking.reference.toLowerCase()}`,
      booking.reference === 'ME-DEMO01' ? guest.id : null,
      booking.room.id,
      booking.checkIn,
      booking.checkOut,
      quote.nights,
      booking.guests,
      booking.rooms,
      booking.firstName,
      booking.lastName,
      booking.email,
      booking.phone,
      booking.country,
      booking.arrivalTime,
      booking.requests || null,
      quote.totalCents,
      booking.status,
      booking.paymentStatus,
      booking.paymentStatus === 'paid' ? 'seed-demo' : null,
      'Demonstration booking — no real payment was taken.',
    )
  }

  db.prepare(
    `INSERT INTO availability_blocks (room_id, start_date, end_date, reason)
     VALUES (?, ?, ?, ?)`,
  ).run(
    bySlug['royal-penthouse'].id,
    isoDate(40),
    isoDate(43),
    'Reserved for a private residence hold',
  )

  db.prepare(
    `INSERT INTO contact_messages (name, email, phone, subject, message)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(
    'Isabelle Moreau',
    'isabelle.moreau@example.com',
    '+33 6 98 76 54 32',
    'A private celebration in June',
    'We are planning a small anniversary dinner for twelve guests and would love to discuss the private dining room and a menu with the chef. Could we arrange a call this week?',
  )

  db.prepare(
    'INSERT INTO newsletter_subscribers (email, source) VALUES (?, ?)',
  ).run('isabelle.moreau@example.com', 'seed')

  log(`[seed] Created ${rooms.length} rooms, ${demoBookings.length} demo bookings, 2 users.`)
  log(`[seed] Admin: ${config.admin.email} / ${config.admin.password}`)
  return { skipped: false }
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

if (isDirectRun) {
  const result = seed()
  if (result.skipped) {
    console.log('[seed] Database already seeded. Delete data/maison-elysee.db to reseed.')
  }
}
