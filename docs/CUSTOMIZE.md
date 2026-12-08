# Customization Reference

All settings in [src/config/card.config.ts](../src/config/card.config.ts) can be edited directly or overridden at build/dev time with `VITE_*` environment variables (and optionally previewed via URL query parameters).

| Config Key | Env Variable | Default | Description |
| --- | --- | --- | --- |
| `name` | `VITE_RECIPIENT_NAME` | `"Friend"` | Recipient's display name (also overridable with `?name=...`). |
| `nickname` | `VITE_NICKNAME` | `"Buddy"` | Affectionate nickname shown in hero & letter header. |
| `birthYear` | `VITE_BIRTH_YEAR` | `1996` | Birth year used to calculate `Happy Nth Birthday` when `birthdayDate` is set. |
| `birthdayDate` | `VITE_BIRTHDAY_DATE` | `""` | ISO `YYYY-MM-DD` birthday date. Leave empty for Explore Mode (no timer). |
| `timezone` | `VITE_TIMEZONE` | Viewer's local IANA timezone | Target timezone for midnight countdown calculation (DST-safe). |
| `message` | `VITE_MESSAGE` | Built-in warm greeting | Highlighted quote displayed in the birthday letter card. |
| `scrollMessage` | `VITE_SCROLL_MESSAGE` | Multi-paragraph letter | Longer scrolling keepsake note; separate paragraphs with blank lines (`\n\n`). |
| `photoUrl` | `VITE_PHOTO_URL` | `""` | Optional photo URL or `/public` asset path for the floating 3D frame. |
| `theme` | `VITE_THEME` | `"auto"` | Color scheme preference: `"auto"`, `"light"`, or `"dark"`. |

## URL Preview Parameters

- `?preview=1` or `#party`: Opens directly on the Celebration cake stage.
- `?date=YYYY-MM-DD`: Overrides `birthdayDate` in the browser for testing future or past dates.
- `?date=none`: Forces empty-date Explore Mode.
