import { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import { assetUrl } from '../lib/assets'

export interface LightboxItem {
  src: string
  alt: string
  caption?: string
  category?: string
}

interface LightboxProps {
  items: LightboxItem[]
  index: number
  onClose: () => void
  onIndexChange: (index: number) => void
}

export function Lightbox({ items, index, onClose, onIndexChange }: LightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const item = items[index]

  const go = useCallback(
    (direction: number) => {
      if (!items.length) return
      onIndexChange((index + direction + items.length) % items.length)
    },
    [index, items.length, onIndexChange],
  )

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    document.body.classList.add('is-locked')
    closeRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        go(1)
        return
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        go(-1)
        return
      }
      if (event.key === 'Tab') {
        const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], [tabindex]:not([tabindex="-1"])',
        )
        if (!focusables?.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.classList.remove('is-locked')
      document.removeEventListener('keydown', onKeyDown)
      previous?.focus()
    }
  }, [go, onClose])

  if (!item) return null

  return createPortal(
    <div
      ref={dialogRef}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Photograph viewer"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="lightbox__bar">
        <span className="lightbox__counter">
          {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          {item.category ? ` · ${item.category}` : ''}
        </span>
        <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose}>
          Close <Icon name="close" size={16} />
        </button>
      </div>

      <div className="lightbox__stage">
        {items.length > 1 ? (
          <button
            type="button"
            className="lightbox__nav lightbox__nav--prev"
            aria-label="Previous photograph"
            onClick={() => go(-1)}
          >
            <Icon name="arrowLeft" size={18} />
          </button>
        ) : null}

        <figure className="lightbox__figure">
          <img className="lightbox__image" src={assetUrl(item.src)} alt={item.alt} />
          {item.caption ? <figcaption className="lightbox__caption">{item.caption}</figcaption> : null}
        </figure>

        {items.length > 1 ? (
          <button
            type="button"
            className="lightbox__nav lightbox__nav--next"
            aria-label="Next photograph"
            onClick={() => go(1)}
          >
            <Icon name="arrowRight" size={18} />
          </button>
        ) : null}
      </div>

      {items.length > 1 ? (
        <div className="lightbox__strip" aria-label="Choose a photograph">
          {items.map((thumb, thumbIndex) => (
            <button
              key={`${thumb.src}-${thumbIndex}`}
              type="button"
              className="lightbox__thumb"
              aria-label={`View photograph ${thumbIndex + 1}`}
              aria-current={thumbIndex === index ? 'true' : undefined}
              onClick={() => onIndexChange(thumbIndex)}
            >
              <img src={assetUrl(thumb.src).replace(/\.jpg$/, '-400.jpg')} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}
    </div>,
    document.body,
  )
}
