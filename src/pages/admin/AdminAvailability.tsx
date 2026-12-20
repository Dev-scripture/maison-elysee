import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError, type Room } from '../../lib/api'
import { Seo } from '../../lib/Seo'
import { addDays, formatDate, todayISO } from '../../lib/format'
import { useToast } from '../../lib/toast'

interface AvailabilityData {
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
}

export function AdminAvailability() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomId, setRoomId] = useState<number | null>(null)
  const [data, setData] = useState<AvailabilityData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [startDate, setStartDate] = useState(addDays(todayISO(), 7))
  const [endDate, setEndDate] = useState(addDays(todayISO(), 10))
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const { notify } = useToast()

  useEffect(() => {
    let active = true
    api.admin
      .rooms()
      .then((result) => {
        if (!active) return
        setRooms(result.rooms)
        if (result.rooms[0]) setRoomId(result.rooms[0].id)
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof ApiError ? requestError.message : 'We could not load the rooms.',
          )
        }
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!roomId) return
    let active = true
    setLoading(true)
    api.admin
      .availability(roomId)
      .then((result) => {
        if (active) {
          setData(result)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : 'We could not load availability.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [roomId])

  async function addBlock(event: FormEvent) {
    event.preventDefault()
    if (!roomId) return
    if (endDate <= startDate) {
      notify('The end date must be after the start date.', 'error')
      return
    }
    setSaving(true)
    try {
      await api.admin.createBlock({
        roomId,
        startDate,
        endDate,
        reason: reason.trim() || undefined,
      })
      notify('The closure has been added.')
      setReason('')
      const result = await api.admin.availability(roomId)
      setData(result)
    } catch (requestError) {
      notify(
        requestError instanceof ApiError ? requestError.message : 'We could not add the closure.',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  async function removeBlock(id: number) {
    if (!window.confirm('Remove this closure?')) return
    try {
      await api.admin.deleteBlock(id)
      notify('The closure has been removed.')
      if (roomId) {
        const result = await api.admin.availability(roomId)
        setData(result)
      }
    } catch (requestError) {
      notify(
        requestError instanceof ApiError ? requestError.message : 'We could not remove the closure.',
        'error',
      )
    }
  }

  return (
    <>
      <Seo title="Availability" description="Room availability administration." path="/admin/availability" noIndex />
      <div className="admin-topbar">
        <div>
          <h1>Availability</h1>
          <p>See upcoming stays and close a category for maintenance or a private hold.</p>
        </div>
        <div className="admin-topbar__actions">
          <div className="field" style={{ minWidth: '14rem' }}>
            <label htmlFor="availability-room">Room category</label>
            <span className="field__select-wrap">
              <select
                id="availability-room"
                value={roomId || ''}
                onChange={(event) => setRoomId(Number(event.target.value))}
              >
                {rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </select>
            </span>
          </div>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      {loading ? (
        <p className="admin-loading">Loading availability</p>
      ) : data?.room ? (
        <>
          <div className="admin-cards" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="admin-stat">
              <span className="admin-stat__label">Category</span>
              <span className="admin-stat__value" style={{ fontSize: '1.5rem' }}>
                {data.room.name}
              </span>
              <span className="admin-stat__note">{data.room.totalUnits} rooms in category</span>
            </div>
            <div className="admin-stat">
              <span className="admin-stat__label">Upcoming stays</span>
              <span className="admin-stat__value">{data.bookings.length}</span>
              <span className="admin-stat__note">Pending and confirmed</span>
            </div>
            <div className="admin-stat">
              <span className="admin-stat__label">Closures</span>
              <span className="admin-stat__value">{data.blocks.length}</span>
              <span className="admin-stat__note">Scheduled holds</span>
            </div>
          </div>

          <div className="admin-grid">
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2>Upcoming stays</h2>
              </div>
              <div className="admin-panel__body admin-panel__body--flush">
                {data.bookings.length ? (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Guest</th>
                          <th>Stay</th>
                          <th>Rooms</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.bookings.map((booking) => (
                          <tr key={booking.id}>
                            <td>{booking.reference}</td>
                            <td>{booking.guest}</td>
                            <td>
                              {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)}
                            </td>
                            <td>
                              {booking.rooms} · {booking.guests} guests
                            </td>
                            <td>{booking.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="admin-empty">No upcoming stays for this category.</p>
                )}
              </div>
            </section>

            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2>Close the category</h2>
              </div>
              <div className="admin-panel__body">
                <form className="admin-form" onSubmit={addBlock}>
                  <div className="admin-form__grid admin-form__grid--two">
                    <div className="field">
                      <label htmlFor="block-start">From</label>
                      <input
                        id="block-start"
                        type="date"
                        value={startDate}
                        min={todayISO()}
                        onChange={(event) => setStartDate(event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="block-end">Until</label>
                      <input
                        id="block-end"
                        type="date"
                        value={endDate}
                        min={addDays(startDate, 1)}
                        onChange={(event) => setEndDate(event.target.value)}
                      />
                    </div>
                    <div className="field field--full">
                      <label htmlFor="block-reason">Reason</label>
                      <input
                        id="block-reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="Maintenance, private hold…"
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn--solid btn--sm" disabled={saving}>
                    {saving ? 'Adding' : 'Add closure'}
                  </button>
                </form>

                <div className="admin-block-list" style={{ marginTop: '1.5rem' }}>
                  {data.blocks.length ? (
                    data.blocks.map((block) => (
                      <div className="admin-block" key={block.id}>
                        <div>
                          <div className="admin-block__dates">
                            {formatDate(block.startDate)} → {formatDate(block.endDate)}
                          </div>
                          <div className="admin-block__reason">{block.reason || 'No reason recorded'}</div>
                        </div>
                        <button
                          type="button"
                          className="btn btn--text admin-danger"
                          onClick={() => removeBlock(block.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="admin-note">No closures scheduled.</p>
                  )}
                </div>
              </div>
            </section>
          </div>
        </>
      ) : null}
    </>
  )
}
