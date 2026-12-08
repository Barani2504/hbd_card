export type ThemeMode = 'auto' | 'light' | 'dark';

export interface CardConfig {
  name: string;
  nickname: string;
  birthYear: number;
  /** ISO YYYY-MM-DD string. Leave empty ("") for Explore Mode with no countdown. */
  birthdayDate: string;
  /** IANA timezone identifier. Defaults to the viewer's local timezone. */
  timezone: string;
  message: string;
  scrollMessage: string;
  photoUrl: string;
  theme: ThemeMode;
}

const DEFAULT_MESSAGE =
  'Thank you for every shared laugh, every quiet kindness, and every unforgettable adventure. May this year bring you gentle mornings, bold dreams, and moments worth keeping forever.';

const DEFAULT_SCROLL_MESSAGE = `Dear Friend,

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

/**
 * Base runtime configuration.
 * Keep `birthdayDate` empty ("") by default; override via VITE_BIRTHDAY_DATE or edit here later.
 */
export const baseCardConfig: CardConfig = {
  name: import.meta.env.VITE_RECIPIENT_NAME?.trim() || 'Friend',
  nickname: import.meta.env.VITE_NICKNAME?.trim() || 'Buddy',
  birthYear: parseBirthYear(import.meta.env.VITE_BIRTH_YEAR),
  birthdayDate: import.meta.env.VITE_BIRTHDAY_DATE?.trim() || '',
  timezone: import.meta.env.VITE_TIMEZONE?.trim() || resolveLocalTimezone(),
  message: import.meta.env.VITE_MESSAGE?.trim() || DEFAULT_MESSAGE,
  scrollMessage: import.meta.env.VITE_SCROLL_MESSAGE?.trim() || DEFAULT_SCROLL_MESSAGE,
  photoUrl: import.meta.env.VITE_PHOTO_URL?.trim() || '',
  theme: parseTheme(import.meta.env.VITE_THEME?.trim()),
};

export function resolveRuntimeConfig(search = ''): {
  config: CardConfig;
  forceParty: boolean;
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
  const forceParty =
    previewParam === '1' ||
    previewParam === 'true' ||
    (typeof window !== 'undefined' && window.location.hash === '#party');

  return {
    config: {
      ...baseCardConfig,
      name,
      birthdayDate,
    },
    forceParty,
  };
}
