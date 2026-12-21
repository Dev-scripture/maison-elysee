import { useState, type CSSProperties } from 'react'
import { cx } from '../lib/format'
import { assetUrl } from '../lib/assets'
import { IMAGE_DIMENSIONS } from '../data/image-manifest'

interface SmartImageProps {
  src: string
  alt: string
  className?: string
  pictureClassName?: string
  sizes?: string
  priority?: boolean
  style?: CSSProperties
  objectPosition?: string
}

/**
 * Local photography is exported as .jpg/.webp plus 800w and 400w variants.
 * The component uses those when present and falls back to a branded tile if a
 * file ever fails to load, so no section can render a broken image icon.
 */
export function SmartImage({
  src,
  alt,
  className,
  pictureClassName,
  sizes = '(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 45vw',
  priority = false,
  style,
  objectPosition,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false)
  const dimensions = IMAGE_DIMENSIONS[src]
  const resolvedSrc = assetUrl(src)
  const isLocalJpg = src.startsWith('/images/') && src.endsWith('.jpg')
  const webp = isLocalJpg ? resolvedSrc.replace(/\.jpg$/, '.webp') : null
  const webp800 = isLocalJpg ? resolvedSrc.replace(/\.jpg$/, '-800.webp') : null
  const webp400 = isLocalJpg ? resolvedSrc.replace(/\.jpg$/, '-400.webp') : null
  const jpg800 = isLocalJpg ? resolvedSrc.replace(/\.jpg$/, '-800.jpg') : null
  const jpg400 = isLocalJpg ? resolvedSrc.replace(/\.jpg$/, '-400.jpg') : null

  if (failed) {
    return (
      <span className={cx('media', className)} role="img" aria-label={alt} style={style}>
        <span className="image-fallback" aria-hidden="true">
          Maison Élysée
        </span>
      </span>
    )
  }

  return (
    <span className={cx('media', className)} style={style}>
      <picture className={pictureClassName}>
        {webp ? (
          <source
            type="image/webp"
            srcSet={[webp400 && `${webp400} 400w`, webp800 && `${webp800} 800w`, `${webp} 2000w`]
              .filter(Boolean)
              .join(', ')}
            sizes={sizes}
          />
        ) : null}
        <img
          src={resolvedSrc}
          srcSet={
            isLocalJpg
              ? [jpg400 && `${jpg400} 400w`, jpg800 && `${jpg800} 800w`, `${resolvedSrc} 2000w`]
                  .filter(Boolean)
                  .join(', ')
              : undefined
          }
          sizes={isLocalJpg ? sizes : undefined}
          alt={alt}
          width={dimensions?.width}
          height={dimensions?.height}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={() => setFailed(true)}
          style={objectPosition ? { objectPosition } : undefined}
        />
      </picture>
    </span>
  )
}
