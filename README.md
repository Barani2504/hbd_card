# Happy Birthday Card — Interactive 3D Edition

A mobile-first, 3D interactive birthday card built with **Vite + React 19 + TypeScript + React Three Fiber + Zustand**, featuring a DST-safe countdown timer locked until **December 12, 2026 at 12:00 AM IST**, `/audio/Magale.mp3` playback upon blowing out the birthday candles, microphone breath detection, resolved light/dark theme tokens, offline PWA support, WCAG AA accessibility, and graceful 2D fallbacks.

## Quick Start

```bash
npm install
npm run dev
```

Run quality checks & production build:

```bash
npm run test          # 25 Vitest unit tests (timer, storyReducer, blowDetector, config, audio)
npm run lint          # ESLint across src/ and e2e/
npm run build         # TypeScript check + static production bundle in dist/ + PWA precache
npm run test:e2e      # 7 Playwright E2E + @axe-core/playwright WCAG AA suites
npm run sync:credits  # Regenerates public/models/CREDITS.md from src/config/assets.manifest.ts
```

## Personalization (Photo, Song, Messages)

Edit [public/card.config.json](public/card.config.json) (no rebuild required), [src/config/card.config.ts](src/config/card.config.ts), or `.env.local` (see [.env.example](.env.example)):

- **Recipient & Signature**: `name` (`VITE_RECIPIENT_NAME`, default `"Friend"`), `nickname` (`VITE_NICKNAME`), and `senderName` (`"Your Dear Friend, Bob"`).
- **Target Countdown**: Set to `"2026-12-12"` in `"Asia/Kolkata"` (12:00 AM IST). The app starts directly on the countdown page and unlocks the story card automatically when the timer reaches zero.
- **Adding a Birthday Photo Later**: Place an image (e.g. `photo.jpg`) inside `public/` and set `"photoUrl": "/photo.jpg"` in [public/card.config.json](public/card.config.json) (or `VITE_PHOTO_URL`). Both the Celebration room's standing 3D gold frame and the 3D Letter frame display your photo automatically; until then, a festive birthday portrait is shown in the Celebration room frame.
- **Song on Candle Blowout**: [public/audio/Magale.mp3](public/audio/Magale.mp3) plays automatically when the candles on the cake are blown out (via microphone or tap) and syncs with the header mute toggle.

See [docs/CUSTOMIZE.md](docs/CUSTOMIZE.md) for the full configuration reference table.

## Deployment (Vercel & Netlify)

Static build (`dist/`), zero backend required:

- **Vercel**: Connect the repo or run `vercel --prod`. Uses [vercel.json](vercel.json).
- **Netlify**: Connect the repo or run `netlify deploy --prod`. Uses [netlify.toml](netlify.toml).

## Licensing

- Source code: MIT / ISC.
- 3D models & embeds: See [public/models/CREDITS.md](public/models/CREDITS.md) for titles, authors, Sketchfab URLs, and `CC-BY-4.0` licenses.
- Procedural geometry & SFX: CC0 (`ProceduralCake`, `ProceduralBalloonArch`, `public/audio/*.wav`, Web Audio synthesizer).
