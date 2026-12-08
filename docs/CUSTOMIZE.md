# Customization Reference

Settings can be customized via [public/card.config.json](../public/card.config.json) (runtime override loaded without rebuilding), [src/config/card.config.ts](../src/config/card.config.ts), or `VITE_*` environment variables (see [.env.example](../.env.example)).

| Config Key | Env Variable | Current Default | Description |
| --- | --- | --- | --- |
| `name` | `VITE_RECIPIENT_NAME` | `"Friend"` | Recipient's display name (used in `{name}` template tokens). |
| `nickname` | `VITE_NICKNAME` | `"Buddy"` | Affectionate nickname shown in the hero subtitle & letter header. |
| `senderName` | `VITE_SENDER_NAME` | `"Your Dear Friend, Bob"` | Signature displayed in handwritten script at the end of the letter & finale. |
| `birthYear` | `VITE_BIRTH_YEAR` | `1996` | Birth year used to compute `Happy 30th Birthday` on Dec 12, 2026. |
| `birthdayDate` | `VITE_BIRTHDAY_DATE` | `"2026-12-12"` | Target date (`YYYY-MM-DD`, `DD-MM-YYYY`, or `MM-DD`). Card remains on Timer page until midnight. |
| `timezone` | `VITE_TIMEZONE` | `"Asia/Kolkata"` | Target IANA timezone (`Asia/Kolkata` = IST UTC+05:30) for midnight unlock. |
| `message` | `VITE_MESSAGE` | Built-in warm greeting | Highlighted letter quote; supports `{name}` and `\n` / `\\n` line breaks. |
| `scrollMessage` | `VITE_SCROLL_MESSAGE` | Multi-paragraph keepsake note | Scrolling letter paragraphs (separated by `\n\n`); supports `{name}`. |
| `photoUrl` | `VITE_PHOTO_URL` | `""` | Optional image path (e.g. `"/photo.jpg"` in `public/`) for the 3D Celebration & Letter frames. |
| `theme` | `VITE_THEME` | `"auto"` | Initial color scheme preference: `"auto"`, `"light"`, or `"dark"`. |
| *(Build meta)* | `VITE_SITE_URL` | `""` | Optional canonical base URL used at build time for `og:image` / `twitter:image` meta tags. |

## Adding Your Photo After Setup

1. Copy your photo file (for example `birthday-photo.jpg`) into `happy-birthday-card/public/`.
2. Set `"photoUrl": "/birthday-photo.jpg"` in [public/card.config.json](../public/card.config.json).
3. Push/deploy — the Celebration room photo frame and Birthday Letter frame will automatically display it.
