# Frameup

**Beautiful screenshots, sized for where you post them.**

Live: [frameup-brown.vercel.app](https://frameup-brown.vercel.app)

Drop in a raw screenshot and get a share-ready image in seconds — gradient
backgrounds, padding, shadow, corner radius, a browser frame — then export a PNG
sized exactly for wherever it's going.

Everything runs on `<canvas>` in your browser. No upload, no account, no server.

## What makes it different

One-click **destination presets** that set the exact export dimensions:

| Preset          | Size            |
| --------------- | --------------- |
| Product Hunt    | 1270 × 760      |
| X / OG card     | 1600 × 838      |
| GitHub README   | 1280 × 640      |
| Square          | 1:1             |
| Landscape       | 16:9            |
| Portrait        | 4:5             |
| Dribbble        | 2000 × 1500     |
| Auto            | fits the image  |

Plus: mesh / linear / solid / from-image / custom backgrounds, transparent mode,
macOS and plain browser frames with optional address-bar text, adjustable
padding / radius / shadow, 1×–3× export, copy-to-clipboard, and settings that
persist between visits.

## Develop

```bash
pnpm install
pnpm dev       # http://localhost:5173
pnpm build     # -> dist/
```

## Stack

Vite + React + TypeScript, plain CSS. The compositing logic in
[`src/lib/render.ts`](src/lib/render.ts) is shared by the live preview and the
export, so the preview is exactly what you download.

## License

MIT
