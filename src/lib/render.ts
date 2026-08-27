import { BACKGROUNDS, DESTINATIONS } from './presets'
import type { Bg, Settings } from './presets'

export type Derived = { dark: string; light: string; mid: string }

/** Average + tint colours sampled from the screenshot, for the "From image" background. */
export function deriveColors(img: HTMLImageElement): Derived {
  const n = 24
  const c = document.createElement('canvas')
  c.width = n
  c.height = n
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0, n, n)
  let r = 0
  let g = 0
  let b = 0
  const data = ctx.getImageData(0, 0, n, n).data
  const count = n * n
  for (let i = 0; i < data.length; i += 4) {
    r += data[i]
    g += data[i + 1]
    b += data[i + 2]
  }
  r /= count
  g /= count
  b /= count
  const mix = (t: number) => {
    const to = t > 0 ? 255 : 0
    const a = Math.abs(t)
    return [r + (to - r) * a, g + (to - g) * a, b + (to - b) * a] as const
  }
  const hex = ([x, y, z]: readonly number[]) =>
    '#' +
    [x, y, z].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
  return { mid: hex([r, g, b]), dark: hex(mix(-0.55)), light: hex(mix(0.4)) }
}

export function getBg(id: string): Bg {
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0]
}

export function bgIsDark(s: Settings): boolean {
  const bg = getBg(s.bgId)
  if (s.transparent) return false
  if (bg.kind === 'image') return true
  if (bg.kind === 'custom') return isHexDark(s.bgCustom)
  return !!bg.dark
}

function isHexDark(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return false
  const int = parseInt(m[1], 16)
  const r = (int >> 16) & 255
  const g = (int >> 8) & 255
  const b = int & 255
  return 0.299 * r + 0.587 * g + 0.114 * b < 140
}

function paintBackground(
  ctx: CanvasRenderingContext2D,
  s: Settings,
  w: number,
  h: number,
  derived: Derived | null,
) {
  const bg = getBg(s.bgId)
  if (bg.kind === 'solid') {
    ctx.fillStyle = bg.color
    ctx.fillRect(0, 0, w, h)
    return
  }
  if (bg.kind === 'custom') {
    ctx.fillStyle = /^#?[0-9a-f]{6}$/i.test(s.bgCustom.trim()) ? s.bgCustom.trim() : '#5b6cff'
    ctx.fillRect(0, 0, w, h)
    return
  }
  if (bg.kind === 'linear') {
    const a = (bg.angle * Math.PI) / 180
    const cx = w / 2
    const cy = h / 2
    const len = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2
    const g = ctx.createLinearGradient(
      cx - Math.cos(a) * len,
      cy - Math.sin(a) * len,
      cx + Math.cos(a) * len,
      cy + Math.sin(a) * len,
    )
    bg.stops.forEach((s2, i) => g.addColorStop(i / (bg.stops.length - 1), s2))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    return
  }
  if (bg.kind === 'image') {
    const d = derived ?? { dark: '#1b1b2b', light: '#4b4b6b', mid: '#33334d' }
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, d.light)
    g.addColorStop(0.5, d.mid)
    g.addColorStop(1, d.dark)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    return
  }
  // mesh
  ctx.fillStyle = bg.base
  ctx.fillRect(0, 0, w, h)
  const unit = Math.hypot(w, h)
  ctx.globalCompositeOperation = 'lighter'
  for (const blob of bg.blobs) {
    const grad = ctx.createRadialGradient(
      blob.x * w,
      blob.y * h,
      0,
      blob.x * w,
      blob.y * h,
      blob.r * unit,
    )
    grad.addColorStop(0, hexA(blob.color, 0.9))
    grad.addColorStop(1, hexA(blob.color, 0))
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  }
  ctx.globalCompositeOperation = 'source-over'
}

function hexA(hex: string, a: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return hex
  const int = parseInt(m[1], 16)
  return `rgba(${(int >> 16) & 255}, ${(int >> 8) & 255}, ${int & 255}, ${a})`
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

/** Resolve the logical output size (pre-scale) for the current destination + image. */
export function outputSize(s: Settings, img: HTMLImageElement | null): { w: number; h: number } {
  const dest = DESTINATIONS.find((d) => d.id === s.destinationId) ?? DESTINATIONS[0]
  if (dest.w && dest.h) return { w: dest.w, h: dest.h }
  if (dest.ratio) {
    const base = 1600
    return { w: base, h: Math.round(base / dest.ratio) }
  }
  // auto — fit image + padding, capped for performance
  const iw = img?.naturalWidth ?? 1200
  const ih = img?.naturalHeight ?? 750
  const cap = 1500
  const scale = Math.min(1, cap / iw)
  const barH = s.frameId === 'none' ? 0 : Math.min(iw * scale * 0.055, 44)
  return {
    w: Math.round(iw * scale + s.padding * 2),
    h: Math.round(ih * scale + barH + s.padding * 2),
  }
}

export type RenderInput = {
  ctx: CanvasRenderingContext2D
  img: HTMLImageElement | null
  settings: Settings
  derived: Derived | null
  /** logical size */
  w: number
  h: number
  /** device / export multiplier */
  scale: number
}

export function renderScene({ ctx, img, settings: s, derived, w, h, scale }: RenderInput) {
  ctx.save()
  ctx.scale(scale, scale)
  ctx.clearRect(0, 0, w, h)

  if (!s.transparent) paintBackground(ctx, s, w, h, derived)

  if (!img) {
    ctx.restore()
    return
  }

  const pad = s.padding
  const availW = Math.max(1, w - pad * 2)
  const availH = Math.max(1, h - pad * 2)
  const ar = img.naturalWidth / img.naturalHeight

  // Fit the card (screenshot + optional title bar) inside the available box.
  let cardW = availW
  let imgH = cardW / ar
  let barH = s.frameId === 'none' ? 0 : Math.min(cardW * 0.055, 46)
  for (let i = 0; i < 4; i++) {
    imgH = cardW / ar
    barH = s.frameId === 'none' ? 0 : Math.min(cardW * 0.055, 46)
    const total = imgH + barH
    if (total <= availH + 0.5) break
    cardW *= availH / total
  }
  const cardH = imgH + barH
  const x = (w - cardW) / 2
  const y = (h - cardH) / 2
  const radius = Math.min(s.radius, cardW / 2, cardH / 2)

  // Shadow
  if (s.shadow > 0) {
    const t = s.shadow / 100
    ctx.save()
    ctx.shadowColor = `rgba(8, 10, 20, ${0.12 + t * 0.5})`
    ctx.shadowBlur = 12 + t * 90
    ctx.shadowOffsetY = 6 + t * 42
    ctx.fillStyle = '#ffffff'
    roundRect(ctx, x, y, cardW, cardH, radius)
    ctx.fill()
    ctx.restore()
  }

  // Card clip
  ctx.save()
  roundRect(ctx, x, y, cardW, cardH, radius)
  ctx.clip()

  const dark = s.frameId === 'mac-dark' || s.frameId === 'bar-dark'
  if (barH > 0) {
    ctx.fillStyle = dark ? '#2b2b31' : '#f2f2f4'
    ctx.fillRect(x, y, cardW, barH)
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x, y + barH - 0.5)
    ctx.lineTo(x + cardW, y + barH - 0.5)
    ctx.stroke()

    if (s.frameId === 'mac-dark' || s.frameId === 'mac-light') {
      const cr = Math.max(3.5, barH * 0.13)
      const cy = y + barH / 2
      const colors = ['#ff5f57', '#febc2e', '#28c840']
      colors.forEach((col, i) => {
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.arc(x + barH * 0.62 + i * cr * 3.1, cy, cr, 0, Math.PI * 2)
        ctx.fill()
      })
    }

    const label = s.frameUrl.trim()
    if (label) {
      const pillH = barH * 0.56
      const fs = pillH * 0.62
      ctx.font = `${fs}px -apple-system, "Segoe UI", system-ui, sans-serif`
      const tw = Math.min(ctx.measureText(label).width + pillH, cardW * 0.6)
      const px = x + (cardW - tw) / 2
      const py = y + (barH - pillH) / 2
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'
      roundRect(ctx, px, py, tw, pillH, pillH / 2)
      ctx.fill()
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.55)'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, x + cardW / 2, py + pillH / 2 + fs * 0.04, tw - pillH)
      ctx.textAlign = 'start'
      ctx.textBaseline = 'alphabetic'
    }
  }

  ctx.drawImage(img, x, y + barH, cardW, imgH)
  ctx.restore()

  // Inset hairline
  if (s.inset) {
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'
    ctx.lineWidth = 1
    roundRect(ctx, x + 0.5, y + 0.5, cardW - 1, cardH - 1, radius)
    ctx.stroke()
  }

  ctx.restore()
}
