// Downloads the brand's two typefaces from Google Fonts and rewrites the CSS
// to point at locally hosted woff2 files (no runtime dependency on Google).
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const cssUrl =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500&family=Manrope:wght@300;400;500;600;700&display=swap'

const outDir = path.resolve('public/fonts')
await mkdir(outDir, { recursive: true })

const res = await fetch(cssUrl, {
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  },
})
if (!res.ok) throw new Error(`Google Fonts ${res.status}`)
let css = await res.text()

const urls = [...new Set([...css.matchAll(/url\((https:\/\/[^)]+)\)/g)].map((m) => m[1]))]
console.log(`Found ${urls.length} font files`)

let index = 0
for (const url of urls) {
  const ext = url.includes('.woff2') ? 'woff2' : 'woff'
  const family = /cormorant/i.test(url) ? 'cormorant' : 'manrope'
  const name = `${family}-${String(index).padStart(2, '0')}.${ext}`
  index++
  const fontRes = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!fontRes.ok) throw new Error(`font ${fontRes.status}`)
  await writeFile(path.join(outDir, name), Buffer.from(await fontRes.arrayBuffer()))
  css = css.split(url).join(`/fonts/${name}`)
}

css = css.replace(/\/\*[^*]*\*\//g, '').replace(/\n{2,}/g, '\n').trim()
await writeFile(path.resolve('public/fonts/fonts.css'), css + '\n')
console.log('Wrote public/fonts/fonts.css')
