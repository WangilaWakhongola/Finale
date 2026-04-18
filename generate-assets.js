/**
 * Generates proper PNG assets for the AttendU app.
 * Run with: node generate-assets.js
 * 
 * Creates:
 *   assets/icon.png          — 1024x1024 (app icon)
 *   assets/adaptive-icon.png — 1024x1024 (Android adaptive icon)
 *   assets/splash.png        — 1284x2778 (splash screen)
 *   assets/favicon.png       — 64x64     (web favicon)
 */

const fs = require('fs')
const path = require('path')

// ─── Pure JS PNG encoder (no dependencies) ──────────────────────────────────

function crc32(buf) {
  let crc = 0xFFFFFFFF
  const table = []
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    table[i] = c
  }
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8)
  return (crc ^ 0xFFFFFFFF) >>> 0
}

function adler32(buf) {
  let s1 = 1, s2 = 0
  for (let i = 0; i < buf.length; i++) {
    s1 = (s1 + buf[i]) % 65521
    s2 = (s2 + s1) % 65521
  }
  return ((s2 << 16) | s1) >>> 0
}

function deflateStore(data) {
  const chunks = []
  const BLOCK = 32768
  for (let i = 0; i < data.length; i += BLOCK) {
    const block = data.slice(i, i + BLOCK)
    const last = (i + BLOCK >= data.length) ? 1 : 0
    const len = block.length
    const nlen = (~len) & 0xFFFF
    const header = Buffer.alloc(5)
    header[0] = last
    header.writeUInt16LE(len, 1)
    header.writeUInt16LE(nlen, 3)
    chunks.push(header, block)
  }
  const body = Buffer.concat(chunks)
  const adler = adler32(data) >>> 0
  const result = Buffer.alloc(2 + body.length + 4)
  result[0] = 0x78; result[1] = 0x01
  body.copy(result, 2)
  result.writeUInt32BE(adler >>> 0, 2 + body.length)
  return result
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crcBuf = Buffer.concat([typeBytes, data])
  const crcVal = Buffer.alloc(4)
  crcVal.writeUInt32BE(crc32(crcBuf))
  return Buffer.concat([len, typeBytes, data, crcVal])
}

function makePNG(width, height, drawFn) {
  // IHDR
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8   // bit depth
  ihdr[9] = 2   // color type: RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0

  // Raw pixel data (filter byte 0 per row + RGB pixels)
  const raw = Buffer.alloc(height * (1 + width * 3))
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0 // filter type None
    for (let x = 0; x < width; x++) {
      const [r, g, b] = drawFn(x, y, width, height)
      const off = y * (1 + width * 3) + 1 + x * 3
      raw[off] = r; raw[off + 1] = g; raw[off + 2] = b
    }
  }

  const idat = deflateStore(raw)
  const sig = Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A])
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ─── Color helpers ───────────────────────────────────────────────────────────

// Navy: #1A3A5C  →  26, 58, 92
// Light navy: #1E4570
// White: 255,255,255
// Accent ring: rgba(255,255,255,0.08) on navy

function lerp(a, b, t) { return Math.round(a + (b - a) * t) }

function inCircle(cx, cy, r, x, y) {
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

// ─── Icon draw function (1024x1024) ─────────────────────────────────────────
// Navy background, white "A" lettermark, subtle ring

function drawIcon(x, y, w, h) {
  const cx = w / 2, cy = h / 2

  // Background: navy gradient (top slightly lighter)
  const t = y / h
  const bgR = lerp(30, 20, t)
  const bgG = lerp(65, 50, t)
  const bgB = lerp(100, 80, t)

  // Rounded square mask (icon shape)
  const radius = w * 0.22
  const margin = w * 0.0
  const inRoundedSquare = (
    x >= margin + radius && x <= w - margin - radius ||
    y >= margin + radius && y <= h - margin - radius
  ) && (
    x >= margin && x <= w - margin &&
    y >= margin && y <= h - margin
  ) || (
    inCircle(margin + radius, margin + radius, radius, x, y) ||
    inCircle(w - margin - radius, margin + radius, radius, x, y) ||
    inCircle(margin + radius, h - margin - radius, radius, x, y) ||
    inCircle(w - margin - radius, h - margin - radius, radius, x, y)
  )

  if (!inRoundedSquare) return [240, 240, 240] // outside = light grey

  // Decorative ring
  const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
  const ringR = w * 0.38
  const ringW = w * 0.015
  if (Math.abs(dist - ringR) < ringW) {
    return [lerp(bgR, 255, 0.12), lerp(bgG, 255, 0.12), lerp(bgB, 255, 0.12)]
  }

  // Letter "A" — drawn as thick strokes
  // Left leg: diagonal from bottom-left to top-center
  // Right leg: diagonal from top-center to bottom-right
  // Crossbar: horizontal middle

  const lx = w * 0.28, rx = w * 0.72
  const ty = h * 0.20, by = h * 0.80
  const topX = cx

  // Stroke width
  const sw = w * 0.075

  // Left leg line: (lx,by) to (topX,ty)
  function distToSegment(px, py, ax, ay, bx, by2) {
    const dx = bx - ax, dy = by2 - ay
    const len2 = dx * dx + dy * dy
    if (len2 === 0) return Math.sqrt((px-ax)**2+(py-ay)**2)
    const t2 = Math.max(0, Math.min(1, ((px-ax)*dx+(py-ay)*dy)/len2))
    return Math.sqrt((px-(ax+t2*dx))**2+(py-(ay+t2*dy))**2)
  }

  const dLeft  = distToSegment(x, y, lx, by, topX, ty)
  const dRight = distToSegment(x, y, topX, ty, rx, by)
  const crossY1 = ty + (by - ty) * 0.52
  const crossY2 = ty + (by - ty) * 0.62
  const crossX1 = lx + (topX - lx) * ((crossY1 - by) / (ty - by))
  const crossX2 = topX + (rx - topX) * ((crossY1 - ty) / (by - ty))
  const inCross = y >= crossY1 && y <= crossY2 && x >= crossX1 && x <= crossX2

  if (dLeft < sw || dRight < sw || inCross) {
    return [255, 255, 255] // white letter
  }

  return [bgR, bgG, bgB]
}

// ─── Splash draw function (1284x2778) ────────────────────────────────────────
// Full navy background, centered "AttendU" text approximated as shapes

function drawSplash(x, y, w, h) {
  // Navy gradient background
  const t = y / h
  const r = lerp(26, 15, t)
  const g = lerp(58, 40, t)
  const b = lerp(92, 65, t)

  // Subtle decorative rings
  const cx = w / 2, cy = h / 2
  const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)

  const ring1 = w * 0.35
  const ring2 = w * 0.55
  const rw = w * 0.008

  if (Math.abs(dist - ring1) < rw || Math.abs(dist - ring2) < rw) {
    return [lerp(r, 255, 0.07), lerp(g, 255, 0.07), lerp(b, 255, 0.07)]
  }

  // Center icon (small version of the A mark)
  const iconR = w * 0.18
  if (dist < iconR) {
    // Mini icon background circle
    const it = dist / iconR
    const ir = lerp(40, 26, it)
    const ig = lerp(80, 58, it)
    const ib = lerp(120, 92, it)

    // Scale coordinates to icon space
    const ix = (x - cx) / iconR
    const iy = (y - cy) / iconR

    // Simple A shape in normalized coords
    const sw = 0.12
    function d2seg(px, py, ax, ay, bx2, by2) {
      const dx = bx2-ax, dy = by2-ay
      const len2 = dx*dx+dy*dy
      if (len2===0) return Math.sqrt((px-ax)**2+(py-ay)**2)
      const t2 = Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/len2))
      return Math.sqrt((px-(ax+t2*dx))**2+(py-(ay+t2*dy))**2)
    }
    const dL = d2seg(ix, iy, -0.45, 0.55, 0, -0.55)
    const dR = d2seg(ix, iy, 0, -0.55, 0.45, 0.55)
    const inCr = iy > 0.0 && iy < 0.12 && ix > -0.22 && ix < 0.22

    if (dL < sw || dR < sw || inCr) return [255, 255, 255]
    return [ir, ig, ib]
  }

  return [r, g, b]
}

// ─── Favicon draw function (64x64) ───────────────────────────────────────────

function drawFavicon(x, y, w, h) {
  const cx = w/2, cy = h/2
  const r = w * 0.48
  if (!inCircle(cx, cy, r, x, y)) return [240, 240, 240]

  const sw = w * 0.09
  function d2seg(px, py, ax, ay, bx, by) {
    const dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy
    if(len2===0)return Math.sqrt((px-ax)**2+(py-ay)**2)
    const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/len2))
    return Math.sqrt((px-(ax+t*dx))**2+(py-(ay+t*dy))**2)
  }
  const lx=w*0.25,rx=w*0.75,ty=h*0.18,by=h*0.82,topX=cx
  const dL=d2seg(x,y,lx,by,topX,ty)
  const dR=d2seg(x,y,topX,ty,rx,by)
  const cy1=ty+(by-ty)*0.52,cy2=ty+(by-ty)*0.62
  const cx1=lx+(topX-lx)*((cy1-by)/(ty-by))
  const cx2=topX+(rx-topX)*((cy1-ty)/(by-ty))
  const inCr=y>=cy1&&y<=cy2&&x>=cx1&&x<=cx2

  if(dL<sw||dR<sw||inCr) return [255,255,255]
  return [26,58,92]
}

// ─── Generate all assets ─────────────────────────────────────────────────────

const assetsDir = path.join(__dirname, 'assets')
fs.mkdirSync(assetsDir, { recursive: true })

console.log('Generating assets...')

console.log('  icon.png (1024x1024)...')
fs.writeFileSync(path.join(assetsDir, 'icon.png'), makePNG(1024, 1024, drawIcon))

console.log('  adaptive-icon.png (1024x1024)...')
fs.writeFileSync(path.join(assetsDir, 'adaptive-icon.png'), makePNG(1024, 1024, drawIcon))

console.log('  splash.png (1284x2778)...')
fs.writeFileSync(path.join(assetsDir, 'splash.png'), makePNG(1284, 2778, drawSplash))

console.log('  favicon.png (64x64)...')
fs.writeFileSync(path.join(assetsDir, 'favicon.png'), makePNG(64, 64, drawFavicon))

console.log('Done! Assets written to ./assets/')
