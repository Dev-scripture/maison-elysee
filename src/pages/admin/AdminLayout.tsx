import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { useToast } from '../../lib/toast'

const links = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/rooms', label: 'Rooms' },
  { to: '/admin/bookings', label: 'Bookings' },
  { to: '/admin/availability', label: 'Availability' },
  { to: '/admin/guests', label: 'Guests' },
  { to: '/admin/messages', label: 'Messages & letters' },
]

export function AdminLayout() {
  const { user, logout } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-sidebar__brand">
          <span className="logo__word">Maison Élysée</span>
          <span>Hotel administration</span>
        </Link>

        <nav className="admin-nav" aria-label="Administration">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              aria-current={
                link.end
                  ? location.pathname === '/admin'
                    ? 'page'
                    : undefined
                  : location.pathname.startsWith(link.to)
                    ? 'page'
                    : undefined
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar__foot">
          <div className="admin-sidebar__user">
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
          <Link to="/">View the website</Link>
          <button
            type="button"
            style={{ textAlign: 'left', color: 'inherit', fontSize: '0.7rem' }}
            onClick={async () => {
              await logout()
              notify('You have signed out.')
              navigate('/login', { replace: true })
            }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  )
}
