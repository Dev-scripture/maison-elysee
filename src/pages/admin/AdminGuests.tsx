import { useEffect, useMemo, useState } from 'react'
import { api, ApiError, type GuestRecord } from '../../lib/api'
import { Seo } from '../../lib/Seo'
import { formatDate, money } from '../../lib/format'

export function AdminGuests() {
  const [guests, setGuests] = useState<GuestRecord[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.admin
      .guests()
      .then((result) => {
        if (active) setGuests(result.guests)
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof ApiError ? requestError.message : 'We could not load guests.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return guests
    return guests.filter(
      (guest) =>
        guest.name.toLowerCase().includes(term) ||
        guest.email.toLowerCase().includes(term) ||
        (guest.phone || '').includes(term),
    )
  }, [guests, query])

  return (
    <>
      <Seo title="Guests" description="Guest directory." path="/admin/guests" noIndex />
      <div className="admin-topbar">
        <div>
          <h1>Guests</h1>
          <p>A directory built from reservation history. Contact details are shown only to staff.</p>
        </div>
        <div className="admin-topbar__actions">
          <span className="admin-note">{guests.length} guest records</span>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="field admin-search">
          <label htmlFor="guest-search">Search</label>
          <input
            id="guest-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, email or telephone"
          />
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      <section className="admin-panel">
        <div className="admin-panel__head">
          <h2>Guest directory</h2>
        </div>
        <div className="admin-panel__body admin-panel__body--flush">
          {loading ? (
            <p className="admin-loading">Loading guests</p>
          ) : filtered.length === 0 ? (
            <p className="admin-empty">No guests match that search.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Contact</th>
                    <th>Stays</th>
                    <th>Last stay</th>
                    <th>Recorded spend</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((guest) => (
                    <tr key={guest.email}>
                      <td>{guest.name}</td>
                      <td>
                        <a href={`mailto:${guest.email}`}>{guest.email}</a>
                        <span style={{ display: 'block', fontSize: '0.66rem', color: 'var(--muted)' }}>
                          {guest.phone || 'No telephone'}
                        </span>
                      </td>
                      <td>{guest.stays}</td>
                      <td>{formatDate(guest.lastStay)}</td>
                      <td>{money(guest.spend)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
