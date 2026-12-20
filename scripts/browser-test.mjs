// Browser-level QA: routes, console errors, broken images, overflow, booking
// flow, gallery lightbox, admin access and mobile navigation.
import fs from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire('C:/Users/spill/OneDrive/Documents/deepseek-harness/default-workspace/package.json')
const puppeteer = require('puppeteer-core')

const base = 'http://127.0.0.1:5174'
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const shots = path.resolve('.qa')
await fs.mkdir(shots, { recursive: true })

const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

function iso(offset) {
  return new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  userDataDir: 'C:/Users/spill/OneDrive/Documents/deepseek-harness/default-workspace/.qa-maison-chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
})

const context = await browser.createBrowserContext()
const page = await context.newPage()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
page.setDefaultTimeout(20000)

const consoleErrors = []
const pageErrors = []
const failedRequests = []
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => pageErrors.push(error.message))
page.on('requestfailed', (request) => {
  if (!request.url().includes('favicon')) {
    failedRequests.push(`${request.failure()?.errorText || 'failed'} ${request.url()}`)
  }
})

async function settle() {
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(async () => {
    const step = Math.max(320, Math.floor(window.innerHeight * 0.7))
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 80))
    }
    window.scrollTo(0, 0)
  })
  await new Promise((resolve) => setTimeout(resolve, 450))
}

async function inspect(label, route) {
  await page.goto(base + route, { waitUntil: 'networkidle2' })
  await settle()
  const info = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('h1')?.textContent?.trim() || '',
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    broken: [...document.images]
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => image.currentSrc || image.src),
    imageCount: document.images.length,
    navSolid: document.querySelector('.site-header')?.getAttribute('data-solid'),
  }))
  check(`${label} renders`, Boolean(info.h1), info.title)
  check(`${label} no horizontal overflow`, info.overflow <= 1, `${info.overflow}px`)
  check(`${label} images load`, info.broken.length === 0, `${info.imageCount} images, ${info.broken.length} broken`)
  return info
}

const routes = [
  ['Home', '/'],
  ['Rooms', '/rooms'],
  ['Room detail', '/rooms/deluxe-garden-room'],
  ['Dining', '/dining'],
  ['Experiences', '/experiences'],
  ['Gallery', '/gallery'],
  ['About', '/about'],
  ['Contact', '/contact'],
  ['Book', '/book'],
  ['Login', '/login'],
  ['Register', '/register'],
  ['Privacy', '/privacy'],
  ['Terms', '/terms'],
  ['Not found', '/this-page-does-not-exist'],
]

for (const [label, route] of routes) {
  await inspect(label, route)
}

await page.goto(base + '/', { waitUntil: 'networkidle2' })
await settle()
await page.screenshot({ path: path.join(shots, 'home-desktop.png'), fullPage: false })
await page.goto(base + '/rooms', { waitUntil: 'networkidle2' })
await settle()
await page.screenshot({ path: path.join(shots, 'rooms-desktop.png'), fullPage: false })

// Navigation
await page.goto(base + '/', { waitUntil: 'networkidle2' })
await page.click('.nav-links a[href="/dining"]')
await page.waitForFunction(() => location.pathname === '/dining')
check('primary navigation works', page.url().endsWith('/dining'))

// Room filtering and sorting
await page.goto(base + '/rooms', { waitUntil: 'networkidle2' })
await page.evaluate(() => {
  const chip = [...document.querySelectorAll('.chip')].find((button) => button.textContent?.includes('Suites'))
  chip?.click()
})
await page.waitForFunction(() => location.search.includes('category=suites'))
await new Promise((resolve) => setTimeout(resolve, 600))
const suiteRows = await page.$$eval('.room-row', (rows) => rows.length)
check('room category filter', suiteRows >= 1 && suiteRows <= 6, `${suiteRows} suite rows`)
await page.select('.select-inline select', 'price-desc')
await page.waitForFunction(() => location.search.includes('sort=price-desc'))
check('room price sorting', page.url().includes('sort=price-desc'))

// Availability from the rooms page
await page.evaluate(() => {
  const inputs = document.querySelectorAll('.rooms-toolbar__dates input[type="date"]')
  if (inputs[0]) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(inputs[0], '2027-07-10')
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }))
    inputs[0].dispatchEvent(new Event('change', { bubbles: true }))
  }
  if (inputs[1]) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(inputs[1], '2027-07-13')
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }))
    inputs[1].dispatchEvent(new Event('change', { bubbles: true }))
  }
})
await page.evaluate(() => {
  const button = [...document.querySelectorAll('.rooms-toolbar__dates button')].find((item) =>
    item.textContent?.includes('Check availability'),
  )
  button?.click()
})
await new Promise((resolve) => setTimeout(resolve, 1200))
const availabilityPills = await page.$$eval('.availability-pill', (pills) => pills.map((pill) => pill.textContent))
check('availability check renders status', availabilityPills.length > 0, `${availabilityPills.length} statuses`)

// Booking flow
const checkIn = iso(150)
const checkOut = iso(153)
await page.goto(`${base}/book?checkIn=${checkIn}&checkOut=${checkOut}&guests=2&rooms=1`, {
  waitUntil: 'networkidle2',
})
await page.waitForSelector('.book-room')
await page.evaluate(() => {
  const room = [...document.querySelectorAll('.book-room')].find(
    (item) => item.getAttribute('data-unavailable') !== 'true',
  )
  room?.querySelector('button')?.click()
})
await page.evaluate(() => {
  const button = [...document.querySelectorAll('.book-main button')].find((item) =>
    item.textContent?.includes('Continue to guest details'),
  )
  button?.click()
})
await page.waitForSelector('#guest-first')
await page.type('#guest-first', 'Browser')
await page.type('#guest-last', 'Tester')
await page.type('#guest-email', 'browser.tester@example.com')
await page.type('#guest-phone', '+248 400 0010')
await page.evaluate(() => {
  const button = [...document.querySelectorAll('.book-main button')].find((item) =>
    item.textContent?.includes('Review your stay'),
  )
  button?.click()
})
await page.waitForSelector('#step-review')
await page.click('.checkbox input')
page.once('dialog', (dialog) => dialog.accept())
await page.evaluate(() => {
  const button = [...document.querySelectorAll('.book-main button')].find((item) =>
    item.textContent?.includes('Request this reservation'),
  )
  button?.click()
})
await page.waitForFunction(() => location.pathname.includes('/book/confirmation/'), { timeout: 30000 })
await new Promise((resolve) => setTimeout(resolve, 1200))
const confirmationText = await page.evaluate(() => document.body.innerText)
check('booking flow reaches confirmation', confirmationText.includes('Reservation received') || confirmationText.includes('request is with us'))
check('booking does not claim a completed payment', !/payment confirmed/i.test(confirmationText) || confirmationText.includes('not configured'))
check('confirmation shows reference', /ME-[A-Z0-9]{6}/.test(confirmationText))
await page.screenshot({ path: path.join(shots, 'confirmation-desktop.png'), fullPage: false })

// Cancel the test booking through the UI
await page.evaluate(() => {
  const button = [...document.querySelectorAll('button')].find((item) =>
    item.textContent?.includes('Cancel this reservation'),
  )
  button?.click()
})
await new Promise((resolve) => setTimeout(resolve, 1200))
const cancelledText = await page.evaluate(() => document.body.innerText)
check('booking can be cancelled from confirmation', cancelledText.includes('Cancelled') || cancelledText.includes('cancelled'))

// Gallery lightbox
await page.goto(base + '/gallery', { waitUntil: 'networkidle2' })
await page.waitForSelector('.gallery-page__item')
await page.click('.gallery-page__item')
await page.waitForSelector('.lightbox')
const counterBefore = await page.$eval('.lightbox__counter', (element) => element.textContent)
await page.keyboard.press('ArrowRight')
await new Promise((resolve) => setTimeout(resolve, 300))
const counterAfter = await page.$eval('.lightbox__counter', (element) => element.textContent)
check('gallery lightbox opens and navigates', counterBefore !== counterAfter, `${counterBefore} → ${counterAfter}`)
await page.keyboard.press('Escape')
await new Promise((resolve) => setTimeout(resolve, 300))
check('gallery lightbox closes with Escape', (await page.$('.lightbox')) === null)

// Contact form
await page.goto(base + '/contact', { waitUntil: 'networkidle2' })
await page.type('#contact-name', 'Browser Contact')
await page.type('#contact-email', 'browser.contact@example.com')
await page.type('#contact-message', 'A browser-level test of the contact form. Please ignore.')
await page.evaluate(() => {
  const button = [...document.querySelectorAll('button')].find((item) =>
    item.textContent?.includes('Send message'),
  )
  button?.click()
})
await page.waitForSelector('.contact-page__success', { timeout: 15000 })
check('contact form submits', true)

// Newsletter
await page.evaluate(() => {
  const input = document.querySelector('#footer-newsletter')
  if (input) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(input, `browser.newsletter.${Date.now()}@example.com`)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const form = document.querySelector('.newsletter')
  form?.querySelector('button')?.click()
})
await page.waitForSelector('.newsletter-status', { timeout: 15000 })
check('newsletter form submits', true)

// Admin login and pages
await page.goto(base + '/login', { waitUntil: 'networkidle2' })
await page.type('#login-email', 'admin@maisonelysee.com')
await page.type('#login-password', 'ElyseeAdmin!2026')
await page.evaluate(() => {
  const button = [...document.querySelectorAll('button')].find((item) =>
    item.textContent?.includes('Sign in'),
  )
  button?.click()
})
await page.waitForFunction(() => location.pathname === '/admin', { timeout: 20000 })
check('admin login reaches dashboard', true)
await new Promise((resolve) => setTimeout(resolve, 1000))
await page.screenshot({ path: path.join(shots, 'admin-desktop.png'), fullPage: false })

for (const [label, route] of [
  ['Admin rooms', '/admin/rooms'],
  ['Admin bookings', '/admin/bookings'],
  ['Admin availability', '/admin/availability'],
  ['Admin guests', '/admin/guests'],
  ['Admin messages', '/admin/messages'],
]) {
  await page.goto(base + route, { waitUntil: 'networkidle2' })
  await new Promise((resolve) => setTimeout(resolve, 700))
  const heading = await page.evaluate(() => document.querySelector('h1')?.textContent?.trim())
  check(`${label} loads`, Boolean(heading), heading || '')
}

// Mobile
const mobile = await context.newPage()
await mobile.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const mobileErrors = []
mobile.on('pageerror', (error) => mobileErrors.push(error.message))
await mobile.goto(base + '/', { waitUntil: 'networkidle2' })
await new Promise((resolve) => setTimeout(resolve, 900))
const mobileOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
check('mobile home no horizontal overflow', mobileOverflow <= 1, `${mobileOverflow}px`)
await mobile.screenshot({ path: path.join(shots, 'home-mobile.png'), fullPage: false })
await mobile.click('.nav-toggle')
await new Promise((resolve) => setTimeout(resolve, 900))
const menuOpen = await mobile.$eval('.mobile-menu', (element) => element.getAttribute('data-open'))
const menuLinks = await mobile.$$eval('.mobile-menu__link', (links) => links.filter((link) => link.offsetParent !== null).length)
check('mobile menu opens', menuOpen === 'true' && menuLinks >= 6, `${menuLinks} links`)
await mobile.screenshot({ path: path.join(shots, 'menu-mobile.png'), fullPage: false })
await mobile.evaluate(() => {
  const link = [...document.querySelectorAll('.mobile-menu__link')].find((item) =>
    item.textContent?.includes('Rooms & Suites'),
  )
  link?.click()
})
await mobile.waitForFunction(() => location.pathname === '/rooms', { timeout: 15000 })
check('mobile navigation works', true)
await new Promise((resolve) => setTimeout(resolve, 700))
const mobileRoomsOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
check('mobile rooms no horizontal overflow', mobileRoomsOverflow <= 1, `${mobileRoomsOverflow}px`)
await mobile.screenshot({ path: path.join(shots, 'rooms-mobile.png'), fullPage: false })

check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 4).join(' | '))
check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 4).join(' | '))
check('no failed requests', failedRequests.length === 0, failedRequests.slice(0, 4).join(' | '))
check('no mobile page errors', mobileErrors.length === 0, mobileErrors.slice(0, 4).join(' | '))

try {
  await browser.close()
} catch {
  // Chrome's taskkill cleanup can report a harmless error on Windows.
}

const failed = results.filter((result) => !result.ok)
console.log(`\n${results.length - failed.length}/${results.length} browser checks passed.`)
if (failed.length) {
  console.log('Failures:')
  failed.forEach((item) => console.log(`- ${item.name}: ${item.detail}`))
}
process.exit(failed.length ? 1 : 0)
