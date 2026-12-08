# Happy Birthday Card — Interactive 3D Edition

A dreamy, mobile-first, 3D interactive birthday card built with **Vite + React + TypeScript + React Three Fiber**, featuring a configurable DST-safe countdown timer, Web Audio procedural sound effects, microphone candle-blow detection, glassmorphic themes, offline PWA support, and graceful 2D fallbacks.

## Quick Start

```bash
npm install
npm run dev
```

Run tests & production build:

```bash
npm run test       # Vitest unit tests (timer & age logic)
npm run build      # TypeScript check + static production bundle in dist/
npm run test:e2e   # Playwright end-to-end smoke test
```

## How to Personalize

Edit [src/config/card.config.ts](src/config/card.config.ts) or create a `.env.local` file (see [.env.example](.env.example)):

- **Recipient Name & Nickname**: Set `name` (`VITE_RECIPIENT_NAME`) and `nickname` (`VITE_NICKNAME`). Default is `"Friend"`.
- **Birth Year**: Set `birthYear` (`VITE_BIRTH_YEAR`, default `1996`). Age is computed automatically once `birthdayDate` is set.
- **Birthday Message & Letter**: Customize `message` (`VITE_MESSAGE`) and multi-paragraph `scrollMessage` (`VITE_SCROLL_MESSAGE`).
- **Optional Photo**: Set `photoUrl` (`VITE_PHOTO_URL`) to a local `/photo.jpg` in `public/` or an image URL to display a floating 3D photo frame during the letter stage. Leave empty to omit photos cleanly.

See [docs/CUSTOMIZE.md](docs/CUSTOMIZE.md) for the full configuration reference table.

## Setting `birthdayDate` Later

By default, `birthdayDate` is `""` (empty), so the card runs in **Explore Mode** with no countdown timer.

To enable the countdown later:
1. Open [src/config/card.config.ts](src/config/card.config.ts) and set `birthdayDate: "YYYY-MM-DD"` (for example `"2026-12-12"`), **or** set `VITE_BIRTHDAY_DATE=2026-12-12` in `.env.local` / your hosting environment variables.
2. You can also preview date states immediately via URL parameters:
   - `?date=2027-06-15` — previews future countdown + `"Early peek"` celebration badge
   - `?date=2024-05-01` — previews past/today `"Happy Nth Birthday"` celebration
   - `?preview=1` or `#party` — jumps directly to the Celebration stage

> **Note:** The countdown never blocks exploration. Recipients can always explore every 3D story chapter anytime.

## Swapping 3D Models

Optimized `.glb` models live in `public/models/` (total ~0.91 MB, Draco-compressed with local decoder in `public/draco/`):
- `birthday-cake.glb` (Hero cake)
- `gift-box.glb` (Hero & Chapter 4 gift)
- `light-bulb.glb` (Chapter 1 dark room bulb)
- `room-backdrop.glb` & `wooden-door.glb` (Chapter 2 empty room & doors)
- `ghost.glb` (Chapter 3 hallway ghost)
- `balloons.glb`, `air-balloons.glb`, `balloon-arch.glb`, `crown.glb`

To swap any model, replace its `.glb` file in `public/models/` (keeping the same filename) or place raw `.glb`/`.gltf` sources in `../3d models/` and run:

```bash
node scripts/optimize-models.mjs
node scripts/resize-textures.mjs
```

Every model automatically normalizes its scale/bounds and includes a procedural Three.js fallback (plus a 2D SVG fallback when WebGL is unavailable).

## Deployment (Vercel & Netlify)

Static build (`dist/`), zero backend required:

- **Vercel**: Connect the repo or run `vercel`. Uses [vercel.json](vercel.json). Set optional `VITE_*` variables in Project Settings → Environment Variables.
- **Netlify**: Connect the repo or run `netlify deploy --prod`. Uses [netlify.toml](netlify.toml). Set optional `VITE_*` variables in Site Configuration → Environment Variables.

## Licensing

- Source code: MIT / ISC.
- 3D models & interactive embeds: See [public/models/CREDITS.md](public/models/CREDITS.md) for full titles, authors, Sketchfab URLs, and licenses (`CC-BY-4.0`, `Sketchfab Standard`, and the embedded **Flower Crown** by `bariacg`).
- Audio: Synthesized at runtime via Web Audio API (CC0 / procedural).
