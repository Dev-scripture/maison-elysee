# MAISON ÉLYSÉE

**An Experience Beyond Expectations.**

A complete, full-stack luxury hospitality website: an editorial public site, a working availability and reservation engine, guest accounts, and a protected hotel administration dashboard.

The property is fictional; the photography is licensed stock imagery. Payments are never claimed without a provider confirmation.

---

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, Vite 7, React Router 7, TypeScript |
| Styling | Hand-authored CSS design system (no UI framework) |
| Motion | GSAP + ScrollTrigger, with full `prefers-reduced-motion` support |
| Backend | Node.js 24, Express 4 |
| Database | SQLite through Node's built-in `node:sqlite` (no native build) |
| Auth | scrypt password hashing, signed JWT in an HTTP-only cookie |
| Payments | Stripe Checkout (test or live), server-side confirmation and webhook |
| Uploads | Multer, admin-only, JPG/PNG/WebP/AVIF up to 6 MB |

No external UI or image services are required at runtime: fonts and all 66 photographs are hosted locally.

---

## Quick start

Requirements: **Node.js 24+** (tested on 24.22), npm, Python 3 with Pillow only if you want to regenerate the photography.

```bash
cd maison-elysee
npm install --ignore-scripts     # esbuild ships its binary as an optional dependency
cp .env.example .env             # Windows: copy .env.example .env
npm run dev
```

Then open **http://localhost:5174**.

- API: `http://localhost:4010` (configurable with `PORT`)
- Client: `http://localhost:5174` (Vite proxies `/api` and `/uploads` to the API)
- The database is created and seeded automatically on first API start.

`npm install --ignore-scripts` is used because esbuild's postinstall script is unnecessary for this setup; the platform binary is installed as an optional dependency. If your environment permits postinstall scripts, a normal `npm install` also works.

### Environment

`.env` is created locally and is git-ignored. Start from `.env.example`:

```ini
PORT=4010
APP_ORIGIN=http://localhost:5174
JWT_SECRET=replace-with-a-long-random-secret
ADMIN_NAME=Élise Marchand
ADMIN_EMAIL=admin@maisonelysee.com
ADMIN_PASSWORD=replace-with-a-strong-password
DATABASE_PATH=data/maison-elysee.db

# Optional — leave blank to run without online payment
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
VITE_STRIPE_PUBLISHABLE_KEY=
```

Change `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` before deploying anywhere real.

### Demo accounts (created by the seed)

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@maisonelysee.com` | `ElyseeAdmin!2026` |
| Guest | `guest@maisonelysee.com` | `GuestStay!2026` |

These are development seed credentials. They are not displayed anywhere on the public site.

---

## What is implemented

### Public site

- **Home** — full-screen hero, booking bar, editorial introduction, asymmetric room showcase, three restaurants, immersive experiences mosaic, gallery lightbox, guest impressions, final call to action, full footer.
- **Rooms & Suites** — category filtering, price/size sorting, live date-and-party availability, per-room availability status and totals, alternating editorial listing.
- **Room detail** — unique photography and gallery per room, specifications, amenities, sticky availability card, related rooms, full lightbox.
- **Dining** — three restaurants with distinct layouts, hours, dress, menus and reservation links.
- **Experiences** — spa, pool, beach, wellness, private events and private dining, with anchor navigation.
- **Gallery** — category filtering, masonry layout, keyboard-accessible fullscreen viewer.
- **About** — story, values, timeline and conservation.
- **Contact** — working enquiry form, direct contact details and travel directions.
- **Book a Stay** — four-step flow: dates and guests → room selection → guest details → review and payment.
- **Confirmation** — reference, status, payment truthfulness, print view, cancellation and payment retry.
- **Guest account** — registration, sign-in, profile editing, reservation history.
- **Legal** — privacy policy and terms, including the demonstration disclosures.

### Booking engine

- Date validation: no past arrivals, departure after arrival, 1–30 nights, 12-month horizon.
- Real availability: room-category inventory (`total_units`) minus overlapping pending/confirmed bookings, plus admin closures.
- Overbooking is prevented inside a SQLite `BEGIN IMMEDIATE` transaction at the moment of booking.
- Pending unpaid holds are released after 45 minutes.
- Server-side price calculation (never trusts a client total): nightly rate × nights × rooms + 12% taxes and service.
- Guest capacity is enforced per room and per multi-room booking.
- Private confirmation access uses a random token; account owners and admins can also view a booking.
- Cancellation is available before arrival; a paid booking is flagged for staff refund handling rather than pretending a refund occurred.

### Payment behaviour (important)

- With **no `STRIPE_SECRET_KEY`**, online payment is explicitly **not configured**. The booking is created as `pending` / `unpaid`, no card is requested, and both the booking page and confirmation state clearly that no charge was taken. This is the default local state.
- With a **Stripe test key**, the API creates a Stripe Checkout Session and redirects the guest. A booking is only marked `paid` and `confirmed` when:
  - Stripe reports `payment_status === "paid"` on the success return, or
  - a signed `checkout.session.completed` webhook is received.
- A frontend redirect alone never marks a booking as paid.
- The success and cancel URLs include the booking's private access token.

### Admin dashboard (`/admin`)

Protected by role, not just by a hidden route.

- Overview statistics, recent bookings, upcoming arrivals and unread messages.
- Rooms: add, edit, remove, hide/show, feature on the homepage, change price/inventory.
- Photography: upload multiple images, add images by URL, reorder-by-removal, alt text.
- Bookings: search, filter by status, view full guest information and requests, update status, record payment status, internal notes.
- Availability: see upcoming stays, close a category for a date range, remove closures.
- Guests: aggregated directory with stay count, last stay and recorded spend.
- Messages and newsletter subscribers, with handled/new states.

The API enforces `admin` on every `/api/admin/*` route; the UI guard is only a convenience.

### Security

- scrypt password hashing with per-user salt and constant-time comparison.
- JWT session in an HTTP-only, SameSite=Lax cookie; `Secure` in production.
- Origin check on all mutating requests (localhost and 127.0.0.1 accepted in development).
- Rate limiting on login/registration, contact/newsletter and booking creation.
- Zod validation on every write endpoint.
- Helmet with a strict production CSP; uploads restricted by MIME type and size.
- Parameterised SQL throughout; no client-supplied totals or roles.
- Stripe webhook signature verification when a webhook secret is configured.
- Admin-only uploads, served from `/uploads`.

### SEO, accessibility and performance

- Per-page titles, descriptions, canonical URLs and Open Graph/Twitter metadata.
- Static `Hotel` JSON-LD, `robots.txt`, `sitemap.xml`, web manifest.
- Semantic landmarks and headings, skip link, visible focus styles, labelled forms and controls.
- Lightbox and mobile menu keyboard support, Escape handling and focus restoration.
- Alt text for every meaningful photograph.
- Local WebP + JPEG variants at 400/800/2000 px; explicit dimensions prevent layout shift; non-hero images lazy-load.
- GSAP animations disabled when `prefers-reduced-motion: reduce` is set.
- No horizontal overflow at 390, 768, 1024 or 1440 px (verified in browser QA).

### Known demonstration limits

These are deliberate boundaries, not hidden mock behaviour:

- **No email is sent.** Enquiries, bookings and newsletter sign-ups are persisted in SQLite and visible in the admin dashboard, but the app does not integrate a transactional email provider. Add one (for example Postmark, Resend or SES) before a real launch.
- **No real refunds.** Cancelling a paid booking flags it for staff and explains that a refund will be arranged; it does not call a refund API.
- **No password reset flow.** Accounts can be created and signed into, but password recovery is not implemented.
- **Rate limiting is in-memory.** It resets when the API restarts and is per instance; use a shared store in a multi-instance deployment.
- **SQLite is single-node.** Fine for one server or a demonstration; move to PostgreSQL for horizontal scaling.
- **Seeded paid bookings are demonstration data.** They are labelled in the admin notes and use the provider value `seed-demo`; no money was ever taken.
- **Photography is stock imagery** and the property is fictional, as disclosed in the footer, gallery and legal pages.

---

## Architecture

```
maison-elysee/
├─ index.html                 # base meta, fonts, JSON-LD
├─ server/
│  ├─ index.js                # Express app, static hosting, webhook mount
│  ├─ config.js               # env, pricing, contacts, payment state
│  ├─ db.js                   # node:sqlite connection, schema, transactions
│  ├─ seed.js                 # rooms, demo bookings, users, sample content
│  ├─ auth.js                 # scrypt, JWT cookie, guards, origin check
│  ├─ availability.js         # inventory, overlap checks, holds
│  ├─ pricing.js              # dates, nights, quote
│  ├─ payments.js             # Stripe sessions, webhook application
│  ├─ rooms.js                # room serialisation
│  ├─ validation.js           # Zod schemas
│  └─ routes/                 # auth, rooms, bookings, admin, public
├─ src/
│  ├─ pages/                  # public pages + admin pages
│  ├─ components/             # nav, footer, booking bar, lightbox, UI
│  ├─ lib/                    # API client, auth, toast, SEO, motion, format
│  ├─ data/                   # editorial content, image dimensions
│  └─ styles/                 # tokens, base, layout, components, pages, admin, responsive
├─ public/
│  ├─ images/                 # 66 photographs, WebP/JPEG variants, credits
│  ├─ fonts/                  # locally hosted Cormorant Garamond + Manrope
│  ├─ robots.txt, sitemap.xml, site.webmanifest, favicon.svg
├─ scripts/
│  ├─ dev.mjs                 # starts API + Vite without npm-run-all
│  ├─ api-test.mjs            # 31 API checks
│  ├─ browser-test.mjs        # 68 browser checks
│  ├─ build-images.py         # downloads/optimises photography
│  ├─ photo-selection.json    # art-directed image manifest
│  ├─ generate-image-manifest.mjs
│  └─ fetch-fonts.mjs
├─ data/                      # SQLite database (git-ignored)
└─ .env.example
```

### Data model

- `users` — name, email, scrypt hash, role, phone.
- `rooms` — slug, category, copy, size, capacity, beds, view, rate, inventory, image, gallery JSON, amenities JSON, visibility, feature flag.
- `bookings` — reference, private access token, optional user, room, dates, nights, party, guest details, total, status, payment status, provider session, admin notes.
- `availability_blocks` — room, start, end, reason.
- `contact_messages` — enquiry and handled state.
- `newsletter_subscribers` — unique email and source.

Statuses: `pending`, `confirmed`, `cancelled`, `completed`; payment: `unpaid`, `paid`, `refunded`, `failed`.

---

## Scripts

```bash
npm run dev            # API + Vite
npm run dev:server     # API only, with --watch
npm run dev:client     # Vite only
npm run build          # typecheck + production build
npm start              # API; also serves dist/ when it exists
npm run seed           # seed only if the database is empty
npm run typecheck
npm run test:api       # end-to-end API suite (server must be running)
npm run test:browser   # Puppeteer suite (API + Vite must be running)
npm run images         # regenerate photography from Pexels
npm run images:manifest
```

### Stripe test mode

1. Put `sk_test_...` into `STRIPE_SECRET_KEY` in `.env`.
2. Restart the API.
3. Optionally forward webhooks:

   ```bash
   stripe listen --forward-to localhost:4010/api/webhooks/stripe
   ```

   Set `STRIPE_WEBHOOK_SECRET` to the printed `whsec_...` and restart.

4. Use Stripe's test card `4242 4242 4242 4242`, any future expiry, any CVC.

Without the webhook secret, the success-return verification still works; the webhook adds reliable asynchronous confirmation. Do not put secret keys in frontend code — only `VITE_` values are exposed, and the app does not need a publishable key because it uses Checkout redirects.

### Resetting the database

Stop the API, delete `data/maison-elysee.db`, `-wal` and `-shm`, then restart. The seed runs automatically. Seeded paid bookings are labelled as demonstration data and use the provider value `seed-demo`; no real payment exists behind them.

---

## Verification performed

- `npm run build` — TypeScript clean, 92 modules, production bundle generated.
- `npm run test:api` — **31/31 checks**, including:
  - room list/detail/gallery normalisation
  - availability quotes and invalid-range rejection
  - admin protection, login, room create/update/delete
  - booking creation, token access, wrong-token rejection, cancellation
  - overlapping booking refused with `409` on a single-unit category
  - capacity limit enforced with `400`
  - contact form, newsletter, registration, guest login, logout
- `npm run test:browser` — **68/68 checks**, including:
  - all 14 public routes render with correct titles and headings
  - 0 broken images, 0 console/page errors, 0 failed requests
  - 0 horizontal overflow on desktop and mobile
  - category filter, price sort, live availability
  - full booking flow to confirmation, no false payment claim, cancellation
  - gallery lightbox keyboard navigation
  - contact and newsletter forms
  - admin login and all admin pages
  - mobile menu and navigation

Screenshots from the QA run are written to `.qa/` (git-ignored).

---

## Design notes

- **Palette**: deep forest `#172D27`, warm ivory `#F5F1E8`, champagne `#B79A68`, beige `#DCD2C1`, charcoal `#252724`. Gold is used for rules, accents and small labels — never as a dominant surface.
- **Type**: Cormorant Garamond for display and editorial voice; Manrope for navigation, labels, body and controls. Both are self-hosted from `public/fonts`.
- **Layout**: 12-column editorial grids, asymmetric image placement, hairline rules, generous whitespace and square edges. No floating blobs, glass panels or oversized rounded cards.
- **Photography**: 66 unique photographs selected for a coherent tropical-island art direction; every room category has its own set, and section images do not repeat room images. Credits are in `public/images/CREDITS.md`.
- **Motion**: hero line reveal and slow image scale, clip-path image reveals, staggered editorial blocks, gentle hover zooms, solid/transparent navigation, mobile menu, lightbox and booking-step transitions. Everything is skipped under reduced motion.

### Replacing photography

1. Edit `scripts/photo-selection.json` with Pexels photo IDs, slugs and alt text.
2. Run `npm run images`, then `npm run images:manifest`.
3. Room records reference `/images/rooms/<slug>.jpg`; update via the admin dashboard if you change a room's main image.

---

## Deployment

1. Set `NODE_ENV=production`, a strong `JWT_SECRET`, the real `APP_ORIGIN`, and (optionally) Stripe keys.
2. `npm install --omit=dev` for the server, then `npm run build` in CI or locally.
3. Start with `npm start`; Express serves `dist/` and the API on the same origin. Put a TLS reverse proxy in front and enable `Secure` cookies (automatic when `NODE_ENV=production`).
4. Back up `data/maison-elysee.db` (plus WAL/SHM) and `server/uploads/`.
5. For multiple instances, move SQLite to a shared volume or replace `server/db.js` with PostgreSQL; the SQL is deliberately simple.

### Troubleshooting

- **`spawn EPERM` when starting Vite/esbuild** — the environment is blocking child processes. Run from a normal terminal or grant the process-spawn permission.
- **Port in use** — change `PORT` and the Vite proxy target, or set `APP_ORIGIN` accordingly.
- **Images missing** — run `npm run images` and `npm run images:manifest`; the UI falls back to a branded tile rather than a broken image.
- **Stripe payment stays pending** — verify the webhook secret and that `checkout.session.completed` is being delivered; the success page also verifies the session directly.

---

## Licence and content

The code is provided for this project. Photography is sourced from Pexels under the Pexels licence; no attribution is required, but full credits are kept in `public/images/CREDITS.md`. Fonts are licensed under the SIL Open Font License. Maison Élysée, its address, staff and guest impressions are fictional demonstration content.
