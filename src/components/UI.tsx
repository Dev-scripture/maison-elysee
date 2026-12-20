import type { ReactNode } from 'react'
import { statusLabel } from '../lib/format'

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge--${status}`}>{statusLabel(status)}</span>
}

export function SectionHead({
  eyebrow,
  title,
  aside,
  className,
  titleId,
}: {
  eyebrow: string
  title: ReactNode
  aside?: ReactNode
  className?: string
  titleId?: string
}) {
  return (
    <div className={`section-head${className ? ` ${className}` : ''}`}>
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="section-head__title" id={titleId}>
          {title}
        </h2>
      </div>
      {aside ? <div className="section-head__aside">{aside}</div> : null}
    </div>
  )
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="loader-line" />
      <span className="loader-label">{label}</span>
    </div>
  )
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  )
}
