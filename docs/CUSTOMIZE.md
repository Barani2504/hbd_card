# Customization Reference

Settings can be customized without touching application logic using any of three layers (listed from lowest to highest priority):

1. **Defaults / `VITE_*` build-time env vars** in [src/config/card.config.ts](../src/config/card.config.ts) (see [.env.example](../.env.example))
2. **Runtime JSON overrides** in [public/card.config.json](../public/card.config.json) (loaded at startup without rebuilding)
3. **Browser URL query parameters** (`?date=`, `?name=`, `?preview=1`) and hash (`#party`) for live previews

| Config Key | Env Variable | Default | Description |
| --- | --- | --- | --- |
| `name` | `VITE_RECIPIENT_NAME` | `"Friend"` | Recipient's display name (used in `{name}` template tokens and `?name=...`). |
| `nickname` | `VITE_NICKNAME` | `"Buddy"` | Affectionate nickname shown in the hero subtitle & letter header. |
| `senderName` | `VITE_SENDER_NAME` | `"Your Friends"` | Signature displayed in handwritten script at the bottom of the birthday letter. |
| `birthYear` | `VITE_BIRTH_YEAR` | `1996` | Birth year used to compute `Happy Nth Birthday` when `birthdayDate` is set. |
| `birthdayDate` | `VITE_BIRTHDAY_DATE` | `""` | Supports `YYYY-MM-DD`, `DD-MM-YYYY`, or recurring `MM-DD`. Leave empty (`""`) for Explore Mode (no timer). |
| `timezone` | `VITE_TIMEZONE` | Viewer's local IANA timezone | Target timezone for DST-safe midnight countdown & rollover calculations. |
| `message` | `VITE_MESSAGE` | Built-in warm greeting | Highlighted letter quote; supports `{name}` and `\n` / `\\n` line breaks. |
| `scrollMessage` | `VITE_SCROLL_MESSAGE` | Multi-paragraph keepsake note | Scrolling letter paragraphs (separated by `\n\n`); supports `{name}`. |
| `photoUrl` | `VITE_PHOTO_URL` | `""` | Optional photo path/URL shown in the 3D keepsake frame (or inline in 2D fallback). |
| `theme` | `VITE_THEME` | `"auto"` | Initial color scheme preference: `"auto"`, `"light"`, or `"dark"`. |
| *(Build meta)* | `VITE_SITE_URL` | `""` | Canonical base URL used at build time for `og:image` / `twitter:image` Open Graph tags. |

## Supported Date Formats

- **Exact ISO date (`YYYY-MM-DD`)**: e.g. `"2026-12-12"` — counts down to that specific year, then celebrates `"Happy 30th Birthday"` (from `birthYear: 1996`).
- **Day-Month-Year (`DD-MM-YYYY`)**: e.g. `"12-12-2026"` — parsed cleanly with full calendar validation.
- **Recurring Annual (`MM-DD`)**: e.g. `"12-12"` — automatically targets the upcoming occurrence (and flags dates that passed within the last 14 days with `isBelated`).
- **Empty (`""`)**: Hides the timer and launches **Explore Mode** immediately.

## URL Preview Parameters

- `?preview=1` or `#party`: Opens directly on the Celebration cake stage (reactive to removing `#party`).
- `?date=YYYY-MM-DD` (or `DD-MM-YYYY` / `MM-DD`): Overrides `birthdayDate` in the browser for testing future or past states.
- `?date=none`: Forces empty-date Explore Mode.
- `?name=...`: Previews the experience with a custom recipient name.

Note: Clicking **Share** on the Finale copies only the canonical URL with temporary `preview`, `date`, `name`, and `#party` stripped.
