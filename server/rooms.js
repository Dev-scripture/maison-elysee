import { db } from './db.js'

function safeJson(value, fallback) {
  try {
    return JSON.parse(value) ?? fallback
  } catch {
    return fallback
  }
}

function normaliseGallery(value, name) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (typeof item === 'string') return { src: item, alt: name }
      if (item && typeof item === 'object' && typeof item.src === 'string') {
        return { src: item.src, alt: item.alt || name }
      }
      return null
    })
    .filter(Boolean)
}

export function serializeRoom(row, { admin = false } = {}) {
  if (!row) return null
  const gallery = normaliseGallery(safeJson(row.gallery, []), row.name)
  const amenities = safeJson(row.amenities, [])
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    tagline: row.tagline || '',
    description: row.description,
    longDescription: row.long_description || '',
    sizeSqm: row.size_sqm,
    capacity: row.capacity,
    beds: row.beds || '',
    view: row.view || '',
    priceCents: row.price_cents,
    price: row.price_cents / 100,
    totalUnits: row.total_units,
    image: row.image,
    imageAlt: row.image_alt || row.name,
    gallery,
    amenities,
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    sortOrder: row.sort_order,
    ...(admin
      ? {
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }
      : {}),
  }
}

export function getRoomRowBySlug(slug) {
  return db
    .prepare('SELECT * FROM rooms WHERE slug = ? COLLATE NOCASE')
    .get(String(slug))
}

export function getRoomRowById(id) {
  return db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(id))
}
