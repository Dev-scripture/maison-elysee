import { IS_STATIC_DEMO } from '../lib/api'
import { HOTEL } from '../data/content'

interface StaticNoticeProps {
  compact?: boolean
  message?: string
}

/**
 * The GitHub Pages build is a static preview. This notice is intentionally
 * explicit so no visitor is led to believe a reservation or message was sent.
 */
export function StaticNotice({ compact = false, message }: StaticNoticeProps) {
  if (!IS_STATIC_DEMO) return null

  return (
    <div className="notice" role="note">
      <span className="notice__mark">i</span>
      <div>
        <strong>Static GitHub Pages preview.</strong>{' '}
        {message ||
          (compact
            ? 'This feature requires the full-stack deployment.'
            : 'Rooms and content are available here, but reservations, guest accounts and the admin dashboard need the full-stack Node deployment.')}{' '}
        To make a reservation, write to{' '}
        <a href={`mailto:${HOTEL.reservations}`} style={{ textDecoration: 'underline' }}>
          {HOTEL.reservations}
        </a>
        .
      </div>
    </div>
  )
}
