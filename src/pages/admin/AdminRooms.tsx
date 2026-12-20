import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, type Room } from '../../lib/api'
import { Seo } from '../../lib/Seo'
import { money } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { SmartImage } from '../../components/SmartImage'
import { StatusBadge } from '../../components/UI'

export function AdminRooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const { notify } = useToast()

  async function load() {
    setLoading(true)
    try {
      const result = await api.admin.rooms()
      setRooms(result.rooms)
      setError('')
    } catch (requestError) {
      setError(
        requestError instanceof ApiError ? requestError.message : 'We could not load the rooms.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function removeRoom(room: Room) {
    if (!window.confirm(`Remove ${room.name}? Rooms with booking history are taken off sale instead of deleted.`)) {
      return
    }
    setBusyId(room.id)
    try {
      const result = await api.admin.deleteRoom(room.id)
      notify(result.message || 'The room has been removed.')
      await load()
    } catch (requestError) {
      notify(
        requestError instanceof ApiError ? requestError.message : 'We could not remove the room.',
        'error',
      )
    } finally {
      setBusyId(null)
    }
  }

  async function toggleActive(room: Room) {
    setBusyId(room.id)
    try {
      await api.admin.updateRoom(room.id, { active: !room.active })
      notify(`${room.name} is now ${room.active ? 'off sale' : 'on sale'}.`)
      await load()
    } catch (requestError) {
      notify(
        requestError instanceof ApiError ? requestError.message : 'We could not update the room.',
        'error',
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <Seo title="Rooms" description="Room administration." path="/admin/rooms" noIndex />
      <div className="admin-topbar">
        <div>
          <h1>Rooms &amp; suites</h1>
          <p>Add, edit and remove the categories shown on the website.</p>
        </div>
        <div className="admin-topbar__actions">
          <Link to="/admin/rooms/new" className="btn btn--solid btn--sm">
            Add a room
          </Link>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      <section className="admin-panel">
        <div className="admin-panel__head">
          <h2>{rooms.length} categories</h2>
          <span className="admin-note">Photography and copy are managed per room.</span>
        </div>
        <div className="admin-panel__body admin-panel__body--flush">
          {loading ? (
            <p className="admin-loading">Loading rooms</p>
          ) : rooms.length === 0 ? (
            <p className="admin-empty">No rooms yet. Add the first category.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Units</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((room) => (
                    <tr key={room.id}>
                      <td>
                        <div className="admin-room-cell">
                          <SmartImage
                            src={room.image}
                            alt={room.imageAlt}
                            sizes="72px"
                            className="admin-thumb"
                          />
                          <div className="admin-room-cell__name">
                            <strong>{room.name}</strong>
                            <span>/{room.slug}</span>
                          </div>
                        </div>
                      </td>
                      <td>{room.category}</td>
                      <td>
                        {money(room.price)}
                        <span style={{ display: 'block', fontSize: '0.62rem', color: 'var(--muted)' }}>
                          per night
                        </span>
                      </td>
                      <td>{room.totalUnits}</td>
                      <td>
                        <StatusBadge status={room.active ? 'confirmed' : 'cancelled'} />
                        {room.featured ? (
                          <span style={{ display: 'block', marginTop: '0.3rem', fontSize: '0.58rem', color: 'var(--muted)' }}>
                            Featured
                          </span>
                        ) : null}
                      </td>
                      <td>
                        <div className="table__actions">
                          <Link to={`/admin/rooms/${room.id}/edit`} className="btn btn--outline btn--sm">
                            Edit
                          </Link>
                          <button
                            type="button"
                            className="btn btn--text"
                            disabled={busyId === room.id}
                            onClick={() => toggleActive(room)}
                          >
                            {room.active ? 'Hide' : 'Show'}
                          </button>
                          <button
                            type="button"
                            className="btn btn--text admin-danger"
                            disabled={busyId === room.id}
                            onClick={() => removeRoom(room)}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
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
