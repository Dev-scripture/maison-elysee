/**
 * Resolves a public asset path against Vite's configured base. This keeps
 * /images and /fonts working both at the domain root and under the
 * /maison-elysee/ GitHub Pages subpath.
 */
export function assetUrl(path: string): string {
  if (!path) return path
  if (/^(?:[a-z]+:)?\/\//i.test(path)) return path
  if (path.startsWith('data:') || path.startsWith('blob:')) return path

  const base = import.meta.env.BASE_URL || '/'
  if (base === '/') return path
  if (path.startsWith(base)) return path
  return `${base}${path.replace(/^\//, '')}`
}
