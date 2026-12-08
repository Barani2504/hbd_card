export type ThemeMode = 'auto' | 'light' | 'dark';

export interface CardConfig {
  name: string;
  nickname: string;
  senderName: string;
  birthYear: number;
  /** ISO YYYY-MM-DD (or DD-MM-YYYY / MM-DD). Leave empty ("") for Explore Mode. */
  birthdayDate: string;
  /** IANA timezone identifier. Defaults to the viewer's local timezone. */
  timezone: string;
  message: string;
  scrollMessage: string;
  photoUrl: string;
  theme: ThemeMode;
}

const DEFAULT_MESSAGE =
  'Thank you for every shared laugh, every quiet kindness, and every unforgettable adventure, {name}. May this year bring you gentle mornings, bold dreams, and moments worth keeping forever.';

const DEFAULT_SCROLL_MESSAGE = `Dear {name},

Sometimes a single day isn't nearly enough to celebrate everything you bring into the world — the warmth you share effortlessly, the stories we still laugh about years later, and the quiet strength you show every single day.

Tonight the room lights up for you. Every floating lantern, every note of music, and every candle on the cake is a small wish that the year ahead is generous, bright, and full of wonder.

Here's to new chapters, unexpected joy, and everything waiting just beyond the door.`;

function resolveLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

function parseTheme(raw: string | undefined): ThemeMode {
  if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw;
  return 'auto';
}

function parseBirthYear(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(parsed) && parsed > 1900 && parsed < 2100 ? parsed : 1996;
}

export function formatMessageTemplate(template: string, name: string): string {
  const safeName = name.trim() || 'Friend';
  return template.replace(/\\n/g, '\n').replace(/\{name\}/gi, safeName);
}

/**
 * Returns the canonical URL stripped of preview/test query parameters (`preview`, `date`, `name`)
 * and `#party` hash so shared links stay clean.
 */
export function getCanonicalShareUrl(href?: string): string {
  const raw =
    href ?? (typeof window !== 'undefined' ? window.location.href : 'https://example.com/');
  try {
    const url = new URL(raw);
    url.searchParams.delete('preview');
    url.searchParams.delete('date');
    url.searchParams.delete('name');
    if (url.hash === '#party') {
      url.hash = '';
    }
    return url.toString();
  } catch {
    return raw;
  }
}

/**
 * Base runtime configuration.
 * Keep `birthdayDate` empty ("") by default; override via VITE_BIRTHDAY_DATE or public/card.config.json later.
 */
export const baseCardConfig: CardConfig = {
  name: import.meta.env.VITE_RECIPIENT_NAME?.trim() || 'Friend',
  nickname: import.meta.env.VITE_NICKNAME?.trim() || 'Buddy',
  senderName: import.meta.env.VITE_SENDER_NAME?.trim() || 'Your Friends',
  birthYear: parseBirthYear(import.meta.env.VITE_BIRTH_YEAR),
  birthdayDate: import.meta.env.VITE_BIRTHDAY_DATE?.trim() || '',
  timezone: import.meta.env.VITE_TIMEZONE?.trim() || resolveLocalTimezone(),
  message: import.meta.env.VITE_MESSAGE?.trim() || DEFAULT_MESSAGE,
  scrollMessage: import.meta.env.VITE_SCROLL_MESSAGE?.trim() || DEFAULT_SCROLL_MESSAGE,
  photoUrl: import.meta.env.VITE_PHOTO_URL?.trim() || '',
  theme: parseTheme(import.meta.env.VITE_THEME?.trim()),
};

export function resolveRuntimeConfig(search = '', hash = ''): {
  config: CardConfig;
  queryPreview: boolean;
  hashPreview: boolean;
} {
  const params = new URLSearchParams(search);
  const dateParam = params.get('date');
  const nameParam = params.get('name');
  const previewParam = params.get('preview');

  const birthdayDate =
    dateParam === 'none'
      ? ''
      : dateParam !== null
        ? dateParam.trim()
        : baseCardConfig.birthdayDate;

  const name = nameParam?.trim() ? nameParam.trim() : baseCardConfig.name;
  const queryPreview = previewParam === '1' || previewParam === 'true';
  const currentHash = hash || (typeof window !== 'undefined' ? window.location.hash : '');
  const hashPreview = currentHash === '#party';

  return {
    config: {
      ...baseCardConfig,
      name,
      birthdayDate,
    },
    queryPreview,
    hashPreview,
  };
}
