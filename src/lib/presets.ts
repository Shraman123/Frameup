export type Destination = {
  id: string
  label: string
  hint: string
  /** fixed output pixels (recommended upload size) */
  w?: number
  h?: number
  /** or a target aspect ratio (w/h) with width picked from a base */
  ratio?: number
}

export const DESTINATIONS: Destination[] = [
  { id: 'auto', label: 'Auto', hint: 'Fits the screenshot' },
  { id: 'ph', label: 'Product Hunt', hint: 'Gallery · 1270 × 760', w: 1270, h: 760 },
  { id: 'x', label: 'X / OG card', hint: '1.91:1 · 1600 × 838', w: 1600, h: 838 },
  { id: 'readme', label: 'GitHub README', hint: '1280 × 640', w: 1280, h: 640 },
  { id: 'square', label: 'Square', hint: '1:1 · Instagram, LinkedIn', ratio: 1 },
  { id: 'wide', label: 'Landscape', hint: '16:9 · slides, thumbnails', ratio: 16 / 9 },
  { id: 'portrait', label: 'Portrait', hint: '4:5 · feed posts', ratio: 4 / 5 },
  { id: 'dribbble', label: 'Dribbble', hint: '4:3 · 2000 × 1500', w: 2000, h: 1500 },
]

export type FrameId = 'none' | 'mac-light' | 'mac-dark' | 'bar-light' | 'bar-dark'

export const FRAMES: { id: FrameId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'mac-light', label: 'macOS light' },
  { id: 'mac-dark', label: 'macOS dark' },
  { id: 'bar-light', label: 'Plain light' },
  { id: 'bar-dark', label: 'Plain dark' },
]

export type Bg =
  | { id: string; label: string; kind: 'solid'; color: string; dark?: boolean }
  | { id: string; label: string; kind: 'linear'; angle: number; stops: string[]; dark?: boolean }
  | {
      id: string
      label: string
      kind: 'mesh'
      base: string
      blobs: { x: number; y: number; r: number; color: string }[]
      dark?: boolean
    }
  | { id: string; label: string; kind: 'image' }
  | { id: string; label: string; kind: 'custom' }

export const BACKGROUNDS: Bg[] = [
  {
    id: 'aurora',
    label: 'Aurora',
    kind: 'mesh',
    base: '#171633',
    dark: true,
    blobs: [
      { x: 0.16, y: 0.18, r: 0.75, color: '#6d5cff' },
      { x: 0.86, y: 0.12, r: 0.7, color: '#22d3ee' },
      { x: 0.72, y: 0.9, r: 0.85, color: '#c026d3' },
    ],
  },
  {
    id: 'sunset',
    label: 'Sunset',
    kind: 'mesh',
    base: '#3b0a2a',
    dark: true,
    blobs: [
      { x: 0.15, y: 0.85, r: 0.8, color: '#f97316' },
      { x: 0.9, y: 0.2, r: 0.75, color: '#ec4899' },
      { x: 0.5, y: 0.5, r: 0.6, color: '#a855f7' },
    ],
  },
  {
    id: 'mint',
    label: 'Mint',
    kind: 'mesh',
    base: '#04312a',
    dark: true,
    blobs: [
      { x: 0.2, y: 0.2, r: 0.75, color: '#2dd4bf' },
      { x: 0.85, y: 0.8, r: 0.8, color: '#4ade80' },
      { x: 0.9, y: 0.1, r: 0.5, color: '#a3e635' },
    ],
  },
  { id: 'indigo', label: 'Indigo', kind: 'linear', angle: 135, stops: ['#6366f1', '#a855f7'], dark: true },
  { id: 'ocean', label: 'Ocean', kind: 'linear', angle: 135, stops: ['#0ea5e9', '#2563eb'], dark: true },
  { id: 'peach', label: 'Peach', kind: 'linear', angle: 135, stops: ['#fecdd3', '#fed7aa'] },
  { id: 'slate', label: 'Slate', kind: 'linear', angle: 160, stops: ['#475569', '#0f172a'], dark: true },
  { id: 'paper', label: 'Paper', kind: 'linear', angle: 160, stops: ['#ffffff', '#e5e7eb'] },
  { id: 'white', label: 'White', kind: 'solid', color: '#ffffff' },
  { id: 'ink', label: 'Ink', kind: 'solid', color: '#101014', dark: true },
  { id: 'image', label: 'From image', kind: 'image' },
  { id: 'custom', label: 'Custom', kind: 'custom' },
]

export type Settings = {
  destinationId: string
  bgId: string
  bgCustom: string
  transparent: boolean
  padding: number
  radius: number
  shadow: number
  frameId: FrameId
  frameUrl: string
  inset: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  destinationId: 'ph',
  bgId: 'aurora',
  bgCustom: '#5b6cff',
  transparent: false,
  padding: 96,
  radius: 16,
  shadow: 55,
  frameId: 'mac-dark',
  frameUrl: '',
  inset: true,
}
