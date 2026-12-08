# Happy Birthday Card — Interactive 3D Edition

A mobile-first, 3D interactive birthday card built with **Vite + React 19 + TypeScript + React Three Fiber + Zustand**, featuring a configurable DST-safe countdown timer, pre-rendered CC0 audio + Web Audio procedural fallback, microphone candle-blow detection, resolved light/dark theme tokens, offline PWA support, WCAG AA accessibility, and graceful 2D fallbacks.

See [CHANGELOG.md](CHANGELOG.md) for the complete `B1`–`B19` audit fix log and upgrade details.

## Quick Start

```bash
npm install
npm run dev
```

Run quality checks & production build:

```bash
npm run test          # 22 Vitest unit tests (timer, storyReducer, config merge, mute/ducking)
npm run lint          # ESLint across src/ and e2e/
npm run build         # TypeScript check + static production bundle in dist/ + PWA precache
npm run test:e2e      # 9 Playwright E2E + @axe-core/playwright WCAG AA suites
npm run sync:credits  # Regenerates public/models/CREDITS.md from src/config/assets.manifest.ts
```

## How to Personalize

Configure [src/config/card.config.ts](src/config/card.config.ts), `.env.local` (see [.env.example](.env.example)), **or** [public/card.config.json](public/card.config.json) (runtime override without rebuilding):

- **Recipient & Sender**: Set `name` (`VITE_RECIPIENT_NAME`, default `"Friend"`), `nickname` (`VITE_NICKNAME`), and `senderName` (`VITE_SENDER_NAME`).
- **Birth Year**: Set `birthYear` (`VITE_BIRTH_YEAR`, default `1996`). Age is computed automatically once `birthdayDate` is set.
- **Birthday Message & Letter**: Customize `message` (`VITE_MESSAGE`) and multi-paragraph `scrollMessage` (`VITE_SCROLL_MESSAGE`), using `{name}` tokens and `\n` line breaks.
- **Optional Photo**: Set `photoUrl` (`VITE_PHOTO_URL`) to a local `/photo.jpg` in `public/` or an image URL to display in the floating 3D keepsake frame on WebGL devices (or inline in 2D fallback).

See [docs/CUSTOMIZE.md](docs/CUSTOMIZE.md) for the full configuration reference table.

## Setting `birthdayDate` Later

By default, `birthdayDate` is `""` (empty) in both `src/config/card.config.ts` and `public/card.config.json`, running the experience in **Explore Mode** with no countdown timer.

To enable the countdown later:
1. Set `birthdayDate` in [public/card.config.json](public/card.config.json) (no rebuild needed) or [src/config/card.config.ts](src/config/card.config.ts) / `VITE_BIRTHDAY_DATE`. Supports `"YYYY-MM-DD"`, `"DD-MM-YYYY"`, or recurring `"MM-DD"`.
2. Preview date states anytime via URL parameters:
   - `?date=2099-12-12` — previews future countdown + `"Early peek"` celebration badge
   - `?date=2025-12-12` — previews past/today `"Happy Nth Birthday"` celebration
   - `?preview=1` or `#party` — opens directly on the Celebration stage

> **Note:** The timer never blocks exploration. All 3D story chapters remain accessible before and after the birthday date, and midnight rollovers while exploring inside a chapter show a non-blocking `"It's time! Celebrate now"` toast.

## 3D Models, Audio & Fallbacks

Seven CC-BY-4.0 `.glb` models live in `public/models/` (**612.4 KB** total, Draco-compressed with local decoder in `public/draco/`):
- `gift-box.glb`, `air-balloons.glb`, `light-bulb.glb`, `room-backdrop.glb`, `wooden-door.glb`, `ghost.glb`, `crown.glb`
- **Procedural CC0 Geometry**: `ProceduralCake` (tiered cake with staggered candles, flames, and smoke wisps) and `ProceduralBalloonArch` render cleanly with zero external standard-license model dependencies, and every `.glb` includes a procedural Three.js fallback plus a full 2D SVG experience when WebGL is unavailable.

Six CC0 `.wav` buffers in `public/audio/` (**137.9 KB** total, generated via [scripts/generate-audio.mjs](scripts/generate-audio.mjs)) power chapter SFX and ambient playback with automatic Web Audio synthesis fallback.

## Deployment (Vercel & Netlify)

Static build (`dist/`), zero backend required:

- **Vercel**: Connect the repo or run `vercel`. Uses [vercel.json](vercel.json). Set optional `VITE_*` variables (and optional `VITE_SITE_URL` for `og:image` / `twitter:image` meta URLs) in Project Settings → Environment Variables.
- **Netlify**: Connect the repo or run `netlify deploy --prod`. Uses [netlify.toml](netlify.toml).

## Licensing

- Source code: MIT / ISC.
- 3D models & interactive embeds: See [public/models/CREDITS.md](public/models/CREDITS.md) for titles, authors, Sketchfab URLs, `CC-BY-4.0` licenses, and modification notices (`compressed/simplified`).
- Procedural geometry & audio: CC0 (`ProceduralCake`, `ProceduralBalloonArch`, `public/audio/*.wav`, and Web Audio synthesizer).
