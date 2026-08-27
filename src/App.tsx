import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BACKGROUNDS,
  DEFAULT_SETTINGS,
  DESTINATIONS,
  FRAMES,
} from './lib/presets'
import type { Bg, Settings } from './lib/presets'
import {
  bgIsDark,
  deriveColors,
  outputSize,
  renderScene,
} from './lib/render'
import type { Derived } from './lib/render'

const STORAGE_KEY = 'frameup.settings.v1'

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) }
  } catch {
    /* ignore */
  }
  return DEFAULT_SETTINGS
}

function bgCss(bg: Bg, settings: Settings, derived: Derived | null): string {
  switch (bg.kind) {
    case 'solid':
      return bg.color
    case 'linear':
      return `linear-gradient(${bg.angle}deg, ${bg.stops.join(', ')})`
    case 'mesh': {
      const layers = bg.blobs
        .map(
          (b) =>
            `radial-gradient(circle at ${(b.x * 100).toFixed(0)}% ${(b.y * 100).toFixed(0)}%, ${b.color} 0%, transparent ${(b.r * 62).toFixed(0)}%)`,
        )
        .join(', ')
      return `${layers}, ${bg.base}`
    }
    case 'image': {
      const d = derived ?? { light: '#4b4b6b', mid: '#33334d', dark: '#1b1b2b' }
      return `linear-gradient(135deg, ${d.light}, ${d.mid}, ${d.dark})`
    }
    case 'custom':
      return /^#?[0-9a-f]{6}$/i.test(settings.bgCustom.trim()) ? settings.bgCustom.trim() : '#5b6cff'
  }
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [derived, setDerived] = useState<Derived | null>(null)
  const [fileBase, setFileBase] = useState('screenshot')
  const [dragOver, setDragOver] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [exportScale, setExportScale] = useState(2)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const rafRef = useRef<number | null>(null)

  const set = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((s) => ({ ...s, [key]: value }))
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      /* ignore */
    }
  }, [settings])

  const flash = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2200)
  }, [])

  const loadBlob = useCallback((blob: Blob, name?: string) => {
    const url = URL.createObjectURL(blob)
    const im = new Image()
    im.onload = () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = url
      setImg(im)
      try {
        setDerived(deriveColors(im))
      } catch {
        setDerived(null)
      }
    }
    im.onerror = () => {
      URL.revokeObjectURL(url)
      flash('Could not read that image')
    }
    im.src = url
    if (name) setFileBase(name.replace(/\.[a-z0-9]+$/i, '') || 'screenshot')
  }, [flash])

  const handleFiles = useCallback(
    (files: FileList | null | undefined) => {
      if (!files) return
      const file = Array.from(files).find((f) => f.type.startsWith('image/'))
      if (!file) {
        flash('That file is not an image')
        return
      }
      loadBlob(file, file.name)
    },
    [flash, loadBlob],
  )

  // Paste anywhere
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (const it of items) {
        if (it.type.startsWith('image/')) {
          const f = it.getAsFile()
          if (f) {
            loadBlob(f, 'pasted')
            e.preventDefault()
          }
          return
        }
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [loadBlob])

  const size = useMemo(() => outputSize(settings, img), [settings, img])

  // Render preview
  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const { w, h } = size
      const pscale = Math.min(2, 3200 / w)
      canvas.width = Math.round(w * pscale)
      canvas.height = Math.round(h * pscale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      renderScene({ ctx, img, settings, derived, w, h, scale: pscale })
    })
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [img, settings, derived, size])

  const makeBlob = useCallback(
    (mult: number): Promise<Blob> => {
      const { w, h } = outputSize(settings, img)
      const c = document.createElement('canvas')
      c.width = Math.round(w * mult)
      c.height = Math.round(h * mult)
      const ctx = c.getContext('2d')!
      renderScene({ ctx, img, settings, derived, w, h, scale: mult })
      return new Promise((resolve, reject) => {
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png')
      })
    },
    [settings, img, derived],
  )

  const download = useCallback(async () => {
    if (!img) return
    try {
      const blob = await makeBlob(exportScale)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${fileBase}-frameup-${settings.destinationId}@${exportScale}x.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      flash('Saved PNG')
    } catch {
      flash('Export failed')
    }
  }, [img, makeBlob, exportScale, fileBase, settings.destinationId, flash])

  const copy = useCallback(async () => {
    if (!img) return
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        flash('Clipboard copy not supported here — use Download')
        return
      }
      const blob = await makeBlob(exportScale)
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      flash('Copied to clipboard')
    } catch {
      flash('Copy failed — use Download')
    }
  }, [img, makeBlob, exportScale, flash])

  const pasteFromClipboard = useCallback(async () => {
    try {
      if (!navigator.clipboard?.read) {
        flash('Press ⌘/Ctrl + V instead')
        return
      }
      const items = await navigator.clipboard.read()
      for (const it of items) {
        const type = it.types.find((t) => t.startsWith('image/'))
        if (type) {
          loadBlob(await it.getType(type), 'pasted')
          return
        }
      }
      flash('No image on the clipboard')
    } catch {
      flash('Press ⌘/Ctrl + V instead')
    }
  }, [flash, loadBlob])

  // Keyboard: ⌘/Ctrl+S to download
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void download()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [download])

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    },
    [],
  )

  const dark = bgIsDark(settings)
  const exported = { w: Math.round(size.w * exportScale), h: Math.round(size.h * exportScale) }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden>
            ▚
          </span>
          Frameup
          <span className="tag">beta</span>
        </div>
        <p className="subtitle">Beautiful screenshots, sized for where you post them.</p>
        <div className="topbar-spacer" />
        <span className="privacy">
          <span className="dot" /> 100% in your browser · nothing uploaded
        </span>
      </header>

      <main className="stage">
        <section
          className={`preview-wrap${dragOver ? ' is-drag' : ''}${settings.transparent ? ' is-checker' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            handleFiles(e.dataTransfer.files)
          }}
        >
          {img ? (
            <>
              <canvas
                ref={canvasRef}
                className="preview-canvas"
                style={{ aspectRatio: `${size.w} / ${size.h}` }}
              />
              <div className="preview-meta">
                <span>
                  {size.w} × {size.h}
                </span>
                <span className="sep">·</span>
                <span>
                  exports {exportScale}× → {exported.w} × {exported.h}
                </span>
                <button className="link" onClick={() => fileInputRef.current?.click()}>
                  Replace image
                </button>
              </div>
            </>
          ) : (
            <div className="dropzone">
              <div className="dz-icon" aria-hidden>
                ⤓
              </div>
              <h2>Drop a screenshot</h2>
              <p>
                or paste from your clipboard
                <br />
                <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>V</kbd>
              </p>
              <div className="dz-actions">
                <button className="btn" onClick={() => fileInputRef.current?.click()}>
                  Browse files
                </button>
                <button className="btn ghost" onClick={pasteFromClipboard}>
                  Paste image
                </button>
              </div>
              <p className="dz-note">Runs entirely on your device. Images never leave the page.</p>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              handleFiles(e.target.files)
              e.target.value = ''
            }}
          />
        </section>

        <aside className="panel">
          <div className="group">
            <div className="group-head">Post to</div>
            <div className="dest-grid">
              {DESTINATIONS.map((d) => (
                <button
                  key={d.id}
                  className={`dest${settings.destinationId === d.id ? ' active' : ''}`}
                  onClick={() => set('destinationId', d.id)}
                >
                  <span className="dest-label">{d.label}</span>
                  <span className="dest-hint">{d.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="group">
            <div className="group-head">
              Background
              <label className="switch">
                <input
                  type="checkbox"
                  checked={settings.transparent}
                  onChange={(e) => set('transparent', e.target.checked)}
                />
                Transparent
              </label>
            </div>
            <div className={`swatches${settings.transparent ? ' disabled' : ''}`}>
              {BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  title={bg.label}
                  className={`swatch${settings.bgId === bg.id ? ' active' : ''}`}
                  style={{ background: bgCss(bg, settings, derived) }}
                  onClick={() => set('bgId', bg.id)}
                >
                  {bg.kind === 'image' && <span className="swatch-tag">IMG</span>}
                  {bg.kind === 'custom' && <span className="swatch-tag">✎</span>}
                </button>
              ))}
            </div>
            {settings.bgId === 'custom' && !settings.transparent && (
              <div className="custom-color">
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(settings.bgCustom) ? settings.bgCustom : '#5b6cff'}
                  onChange={(e) => set('bgCustom', e.target.value)}
                />
                <input
                  type="text"
                  value={settings.bgCustom}
                  spellCheck={false}
                  onChange={(e) => set('bgCustom', e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="group">
            <Range
              label="Padding"
              value={settings.padding}
              min={0}
              max={260}
              onChange={(v) => set('padding', v)}
            />
            <Range
              label="Corner radius"
              value={settings.radius}
              min={0}
              max={48}
              onChange={(v) => set('radius', v)}
            />
            <Range
              label="Shadow"
              value={settings.shadow}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => set('shadow', v)}
            />
          </div>

          <div className="group">
            <div className="group-head">Browser frame</div>
            <div className="frame-row">
              {FRAMES.map((f) => (
                <button
                  key={f.id}
                  className={`chip${settings.frameId === f.id ? ' active' : ''}`}
                  onClick={() => set('frameId', f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {settings.frameId !== 'none' && (
              <input
                className="url-input"
                type="text"
                spellCheck={false}
                placeholder="Optional address bar text — e.g. yoursite.com"
                value={settings.frameUrl}
                onChange={(e) => set('frameUrl', e.target.value)}
              />
            )}
            <label className="switch spaced">
              <input
                type="checkbox"
                checked={settings.inset}
                onChange={(e) => set('inset', e.target.checked)}
              />
              Inset highlight edge
            </label>
          </div>
        </aside>
      </main>

      <footer className="actionbar">
        <button className="link muted" onClick={() => setSettings(DEFAULT_SETTINGS)}>
          Reset
        </button>
        <div className="ab-spacer" />
        <div className="scale-seg" role="group" aria-label="Export scale">
          {[1, 2, 3].map((m) => (
            <button
              key={m}
              className={exportScale === m ? 'active' : ''}
              onClick={() => setExportScale(m)}
            >
              {m}×
            </button>
          ))}
        </div>
        <button className="btn ghost" disabled={!img} onClick={copy}>
          Copy
        </button>
        <button className="btn primary" disabled={!img} onClick={download} title="⌘/Ctrl + S">
          Download PNG
        </button>
      </footer>

      {toast && <div className="toast" data-dark={dark}>{toast}</div>}
    </div>
  )
}

function Range({
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  suffix?: string
  onChange: (v: number) => void
}) {
  return (
    <label className="range">
      <span className="range-label">
        {label}
        <span className="range-val">
          {value}
          {suffix ?? ''}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
