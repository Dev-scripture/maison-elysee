import { useEffect } from 'react'
import { assetUrl } from './assets'

interface SeoProps {
  title: string
  description: string
  path?: string
  image?: string
  type?: 'website' | 'article'
  noIndex?: boolean
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

export function Seo({
  title,
  description,
  path,
  image = '/images/og-maison-elysee.jpg',
  type = 'website',
  noIndex = false,
}: SeoProps) {
  useEffect(() => {
    const fullTitle = title.includes('Maison Élysée') ? title : `${title} — Maison Élysée`
    document.title = fullTitle
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow')
    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:type', type)
    setMeta('name', 'twitter:title', fullTitle)
    setMeta('name', 'twitter:description', description)

    const origin = window.location.origin
    const base = import.meta.env.BASE_URL.replace(/\/$/, '')
    const absoluteImage = image.startsWith('http') ? image : `${origin}${assetUrl(image)}`
    setMeta('property', 'og:image', absoluteImage)
    setMeta('name', 'twitter:image', absoluteImage)

    if (path) {
      const url = `${origin}${base}${path}`
      setMeta('property', 'og:url', url)
      let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
      if (!canonical) {
        canonical = document.createElement('link')
        canonical.rel = 'canonical'
        document.head.appendChild(canonical)
      }
      canonical.href = url
    }
  }, [description, image, noIndex, path, title, type])

  return null
}
