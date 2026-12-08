// Normalise toutes les photos produits : carré 1200x1200, WebP, produit centré.
// - fond blanc  -> rogne les marges blanches puis recentre avec marge constante
// - fond uni    -> complète avec la couleur du bord
// - photo/affiche pleine -> image entière (rien coupé) sur fond flouté d'elle-même
// Usage : node scripts/normalize-product-images.mjs
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const SIZE = 1200
const MARGIN = 0.06 // marge autour d'un packshot fond blanc
const PRODUCTS_TS = 'src/lib/products.ts'

async function edgeStats(buf, w, h) {
  const { data, info } = await sharp(buf).resize(200, Math.max(1, Math.round((200 * h) / w)), { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const px = []
  const W = info.width, H = info.height, b = 3
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < b || y < b || x >= W - b || y >= H - b) { const i = (y * W + x) * 3; px.push([data[i], data[i + 1], data[i + 2]]) }
  }
  const mean = [0, 1, 2].map(c => px.reduce((s, p) => s + p[c], 0) / px.length)
  const std = Math.sqrt(px.reduce((s, p) => s + [0, 1, 2].reduce((a, c) => a + (p[c] - mean[c]) ** 2, 0) / 3, 0) / px.length)
  return { mean, std }
}

async function processImage(src) {
  const input = await sharp(src).rotate().flatten({ background: '#ffffff' }).toBuffer()
  const { width: w, height: h } = await sharp(input).metadata()
  const { mean, std } = await edgeStats(input, w, h)
  const white = mean.every(c => c > 238) && std < 12
  const uniform = std < 10

  if (white) {
    let trimmed = input
    try { trimmed = await sharp(input).trim({ background: '#ffffff', threshold: 18 }).toBuffer() } catch {}
    const inner = Math.round(SIZE * (1 - 2 * MARGIN))
    const fg = await sharp(trimmed).resize(inner, inner, { fit: 'inside', withoutEnlargement: false }).toBuffer()
    return sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#ffffff' } })
      .composite([{ input: fg, gravity: 'center' }]).webp({ quality: 82 }).toBuffer()
  }

  const fg = await sharp(input).resize(SIZE, SIZE, { fit: 'inside' }).toBuffer()
  const fgMeta = await sharp(fg).metadata()
  if (fgMeta.width >= SIZE - 4 && fgMeta.height >= SIZE - 4) {
    return sharp(input).resize(SIZE, SIZE, { fit: 'cover' }).webp({ quality: 82 }).toBuffer()
  }
  let bg
  if (uniform) {
    const [r, g, b] = mean.map(Math.round)
    bg = sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: { r, g, b } } })
  } else {
    const blurred = await sharp(input).resize(SIZE, SIZE, { fit: 'cover' }).blur(40).modulate({ brightness: 0.92 }).toBuffer()
    bg = sharp(blurred)
  }
  return bg.composite([{ input: fg, gravity: 'center' }]).webp({ quality: 82 }).toBuffer()
}

const ts = fs.readFileSync(PRODUCTS_TS, 'utf8')
const refs = [...new Set([...ts.matchAll(/'(\/images\/products\/[^']+)'/g)].map(m => m[1]))]
const map = new Map()
let done = 0, before = 0, after = 0
for (const ref of refs) {
  const src = path.join('public', ref)
  if (ref.endsWith('.webp') && ref.includes('/sq/')) { map.set(ref, ref); continue }
  const dir = path.dirname(ref), base = path.basename(ref).replace(/\.[^.]+$/, '')
  const outRef = `${dir}/sq/${base}.webp`
  const out = path.join('public', outRef)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  const buf = await processImage(src)
  fs.writeFileSync(out, buf)
  before += fs.statSync(src).size; after += buf.length
  map.set(ref, outRef)
  if (++done % 50 === 0) console.log(done, '/', refs.length)
}
let next = ts
for (const [from, to] of map) next = next.split(`'${from}'`).join(`'${to}'`)
fs.writeFileSync(PRODUCTS_TS, next)
console.log(`OK ${done} images. ${(before / 1e6).toFixed(1)} Mo -> ${(after / 1e6).toFixed(1)} Mo`)
