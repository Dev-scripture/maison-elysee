import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError, type GalleryImage } from '../../lib/api'
import { Seo } from '../../lib/Seo'
import { useToast } from '../../lib/toast'
import { SmartImage } from '../../components/SmartImage'

const CATEGORIES = ['Rooms', 'Suites', 'Villas', 'Penthouse']

interface FormState {
  name: string
  slug: string
  category: string
  tagline: string
  description: string
  longDescription: string
  sizeSqm: string
  capacity: string
  beds: string
  view: string
  price: string
  totalUnits: string
  sortOrder: string
  image: string
  imageAlt: string
  featured: boolean
  active: boolean
  amenitiesText: string
}

const emptyForm: FormState = {
  name: '',
  slug: '',
  category: 'Rooms',
  tagline: '',
  description: '',
  longDescription: '',
  sizeSqm: '45',
  capacity: '2',
  beds: 'One king bed',
  view: 'Garden',
  price: '450',
  totalUnits: '1',
  sortOrder: '10',
  image: '',
  imageAlt: '',
  featured: false,
  active: true,
  amenitiesText:
    'Complimentary breakfast\nHigh-speed Wi-Fi\nCurated minibar\nEvening turndown',
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function AdminRoomForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { notify } = useToast()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [gallery, setGallery] = useState<GalleryImage[]>([])
  const [galleryUrl, setGalleryUrl] = useState('')
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [slugTouched, setSlugTouched] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    let active = true
    api.admin
      .rooms()
      .then((result) => {
        if (!active) return
        const room = result.rooms.find((item) => item.id === Number(id))
        if (!room) {
          setError('That room could not be found.')
          return
        }
        setForm({
          name: room.name,
          slug: room.slug,
          category: room.category,
          tagline: room.tagline,
          description: room.description,
          longDescription: room.longDescription,
          sizeSqm: String(room.sizeSqm),
          capacity: String(room.capacity),
          beds: room.beds,
          view: room.view,
          price: String(room.price),
          totalUnits: String(room.totalUnits),
          sortOrder: String(room.sortOrder),
          image: room.image,
          imageAlt: room.imageAlt,
          featured: room.featured,
          active: room.active,
          amenitiesText: room.amenities.join('\n'),
        })
        setGallery(room.gallery)
        setSlugTouched(true)
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : 'We could not load this room.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, isEdit])

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => {
      const next = { ...current, [key]: value }
      if (key === 'name' && !slugTouched) {
        next.slug = slugify(String(value))
      }
      return next
    })
    setFieldErrors((current) => ({ ...current, [key]: '' }))
    setError('')
  }

  async function onUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return
    setUploading(true)
    try {
      const result = await api.admin.uploadImages(files)
      const additions = result.urls.map((url) => ({ src: url, alt: form.name || 'Room photograph' }))
      setGallery((current) => [...current, ...additions].slice(0, 12))
      if (!form.image && result.urls[0]) {
        update('image', result.urls[0])
      }
      notify(`${result.urls.length} image${result.urls.length === 1 ? '' : 's'} uploaded.`)
    } catch (requestError) {
      notify(
        requestError instanceof ApiError ? requestError.message : 'The upload failed.',
        'error',
      )
    } finally {
      setUploading(false)
    }
  }

  function addGalleryUrl() {
    const url = galleryUrl.trim()
    if (!url) return
    setGallery((current) => [...current, { src: url, alt: form.name || 'Room photograph' }].slice(0, 12))
    if (!form.image) update('image', url)
    setGalleryUrl('')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!form.image && gallery[0]) {
      update('image', gallery[0].src)
    }
    setSaving(true)
    setError('')
    setFieldErrors({})

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      category: form.category,
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      longDescription: form.longDescription.trim(),
      sizeSqm: Number(form.sizeSqm),
      capacity: Number(form.capacity),
      beds: form.beds.trim(),
      view: form.view.trim(),
      price: Number(form.price),
      totalUnits: Number(form.totalUnits),
      sortOrder: Number(form.sortOrder),
      image: form.image || gallery[0]?.src || '',
      imageAlt: form.imageAlt.trim() || form.name.trim(),
      gallery,
      amenities: form.amenitiesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      featured: form.featured,
      active: form.active,
    }

    try {
      if (isEdit) {
        await api.admin.updateRoom(Number(id), payload)
        notify('The room has been updated.')
      } else {
        await api.admin.createRoom(payload)
        notify('The room has been created.')
      }
      navigate('/admin/rooms')
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        setError(requestError.message)
        if (requestError.details) {
          const map: Record<string, string> = {}
          requestError.details.forEach((detail) => {
            map[detail.field] = detail.message
          })
          setFieldErrors(map)
        }
      } else {
        setError('We could not save this room.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <>
        <Seo title="Edit Room" description="Room administration." path="/admin" noIndex />
        <p className="admin-loading">Loading the room</p>
      </>
    )
  }

  return (
    <>
      <Seo
        title={isEdit ? `Edit ${form.name}` : 'Add a Room'}
        description="Room administration."
        path={isEdit ? `/admin/rooms/${id}/edit` : '/admin/rooms/new'}
        noIndex
      />

      <div className="admin-topbar">
        <div>
          <h1>{isEdit ? 'Edit room' : 'Add a room'}</h1>
          <p>Everything here appears on the public room page and in the booking flow.</p>
        </div>
        <div className="admin-topbar__actions">
          <Link to="/admin/rooms" className="btn btn--outline btn--sm">
            Cancel
          </Link>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      <form className="admin-form" onSubmit={onSubmit} noValidate>
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>The room</h2>
          </div>
          <div className="admin-panel__body">
            <div className="admin-form__grid admin-form__grid--two">
              <div className={`field${fieldErrors.name ? ' field--invalid' : ''}`}>
                <label htmlFor="room-name">Name</label>
                <input
                  id="room-name"
                  value={form.name}
                  onChange={(event) => update('name', event.target.value)}
                  required
                />
                {fieldErrors.name ? <span className="field__error">{fieldErrors.name}</span> : null}
              </div>
              <div className={`field${fieldErrors.slug ? ' field--invalid' : ''}`}>
                <label htmlFor="room-slug">URL slug</label>
                <input
                  id="room-slug"
                  value={form.slug}
                  onChange={(event) => {
                    setSlugTouched(true)
                    update('slug', event.target.value)
                  }}
                  required
                />
                {fieldErrors.slug ? <span className="field__error">{fieldErrors.slug}</span> : null}
              </div>
              <div className="field">
                <label htmlFor="room-category">Category</label>
                <span className="field__select-wrap">
                  <select
                    id="room-category"
                    value={form.category}
                    onChange={(event) => update('category', event.target.value)}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </span>
              </div>
              <div className="field">
                <label htmlFor="room-tagline">Tagline</label>
                <input
                  id="room-tagline"
                  value={form.tagline}
                  onChange={(event) => update('tagline', event.target.value)}
                />
              </div>
              <div className={`field field--full${fieldErrors.description ? ' field--invalid' : ''}`}>
                <label htmlFor="room-description">Short description</label>
                <textarea
                  id="room-description"
                  rows={3}
                  value={form.description}
                  onChange={(event) => update('description', event.target.value)}
                  required
                />
                {fieldErrors.description ? (
                  <span className="field__error">{fieldErrors.description}</span>
                ) : null}
              </div>
              <div className="field field--full">
                <label htmlFor="room-long">Full description</label>
                <textarea
                  id="room-long"
                  rows={7}
                  value={form.longDescription}
                  onChange={(event) => update('longDescription', event.target.value)}
                  placeholder="Separate paragraphs with a blank line."
                />
              </div>
            </div>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Details &amp; rate</h2>
          </div>
          <div className="admin-panel__body">
            <div className="admin-form__grid">
              <div className={`field${fieldErrors.sizeSqm ? ' field--invalid' : ''}`}>
                <label htmlFor="room-size">Size (m²)</label>
                <input
                  id="room-size"
                  type="number"
                  min={1}
                  value={form.sizeSqm}
                  onChange={(event) => update('sizeSqm', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="room-capacity">Capacity per room</label>
                <input
                  id="room-capacity"
                  type="number"
                  min={1}
                  value={form.capacity}
                  onChange={(event) => update('capacity', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="room-beds">Beds</label>
                <input
                  id="room-beds"
                  value={form.beds}
                  onChange={(event) => update('beds', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="room-view">View</label>
                <input
                  id="room-view"
                  value={form.view}
                  onChange={(event) => update('view', event.target.value)}
                />
              </div>
              <div className={`field${fieldErrors.price ? ' field--invalid' : ''}`}>
                <label htmlFor="room-price">Rate per night (USD)</label>
                <input
                  id="room-price"
                  type="number"
                  min={0}
                  step="1"
                  value={form.price}
                  onChange={(event) => update('price', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="room-units">Rooms in this category</label>
                <input
                  id="room-units"
                  type="number"
                  min={0}
                  value={form.totalUnits}
                  onChange={(event) => update('totalUnits', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="room-order">Sort order</label>
                <input
                  id="room-order"
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(event) => update('sortOrder', event.target.value)}
                />
              </div>
              <div className="field">
                <label>Visibility</label>
                <label className="checkbox" style={{ marginTop: '0.35rem' }}>
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(event) => update('active', event.target.checked)}
                  />
                  On sale
                </label>
              </div>
              <div className="field">
                <label>Homepage</label>
                <label className="checkbox" style={{ marginTop: '0.35rem' }}>
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(event) => update('featured', event.target.checked)}
                  />
                  Feature on the homepage
                </label>
              </div>
            </div>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Photography</h2>
          </div>
          <div className="admin-panel__body" style={{ display: 'grid', gap: '1.5rem' }}>
            <div className="admin-image-field">
              <div className="admin-image-field__preview">
                {form.image ? (
                  <SmartImage src={form.image} alt={form.imageAlt || form.name} sizes="144px" />
                ) : (
                  <span className="image-fallback">No image</span>
                )}
              </div>
              <div className="admin-image-field__controls">
                <div className="field">
                  <label htmlFor="room-image">Main image URL</label>
                  <input
                    id="room-image"
                    value={form.image}
                    onChange={(event) => update('image', event.target.value)}
                    placeholder="/images/rooms/room.jpg"
                  />
                </div>
                <div className="field">
                  <label htmlFor="room-image-alt">Image description</label>
                  <input
                    id="room-image-alt"
                    value={form.imageAlt}
                    onChange={(event) => update('imageAlt', event.target.value)}
                    placeholder="Describe the photograph for screen readers"
                  />
                </div>
                <div>
                  <label className="btn btn--outline btn--sm" htmlFor="room-upload">
                    {uploading ? 'Uploading' : 'Upload photographs'}
                  </label>
                  <input
                    id="room-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    onChange={onUpload}
                    style={{ display: 'none' }}
                    disabled={uploading}
                  />
                  <span className="field__hint" style={{ marginLeft: '0.75rem' }}>
                    JPG, PNG, WebP or AVIF · up to 6 MB each
                  </span>
                </div>
              </div>
            </div>

            <div>
              <p className="field__label" style={{ marginBottom: '0.6rem' }}>
                Gallery ({gallery.length}/12)
              </p>
              <div className="admin-gallery-list">
                {gallery.map((image, index) => (
                  <div className="admin-gallery-item" key={`${image.src}-${index}`}>
                    <img src={image.src} alt="" loading="lazy" />
                    <button
                      type="button"
                      aria-label={`Remove gallery image ${index + 1}`}
                      onClick={() => setGallery((current) => current.filter((_, i) => i !== index))}
                    >
                      ×
                    </button>
                  </div>
                ))}
                {gallery.length === 0 ? (
                  <p className="admin-note">No gallery images yet.</p>
                ) : null}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="field" style={{ flex: 1, minWidth: '16rem' }}>
                <label htmlFor="gallery-url">Add an image by URL</label>
                <input
                  id="gallery-url"
                  value={galleryUrl}
                  onChange={(event) => setGalleryUrl(event.target.value)}
                  placeholder="/images/rooms/another-view.jpg"
                />
              </div>
              <button type="button" className="btn btn--outline btn--sm" onClick={addGalleryUrl}>
                Add image
              </button>
            </div>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Amenities</h2>
          </div>
          <div className="admin-panel__body">
            <div className="field">
              <label htmlFor="room-amenities">One amenity per line</label>
              <textarea
                id="room-amenities"
                rows={8}
                value={form.amenitiesText}
                onChange={(event) => update('amenitiesText', event.target.value)}
              />
            </div>
          </div>
        </section>

        <div className="admin-form__actions">
          <Link to="/admin/rooms" className="btn btn--text">
            Cancel
          </Link>
          <button type="submit" className="btn btn--solid" disabled={saving}>
            {saving ? 'Saving' : isEdit ? 'Save changes' : 'Create room'}
          </button>
        </div>
      </form>
    </>
  )
}
