export type ThemeMode = 'auto' | 'light' | 'dark';

export interface CardConfig {
  name: string;
  nickname: string;
  senderName: string;
  birthYear: number;
  /** Supports YYYY-MM-DD, DD-MM-YYYY, or recurring MM-DD. Empty ("") = Explore Mode. */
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

function parseBirthYear(raw: unknown): number {
  const parsed = typeof raw === 'number' ? raw : Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 1900 && parsed < 2100 ? parsed : 1996;
}

export function formatMessageTemplate(template: string, name: string): string {
  const safeName = name.trim() || 'Friend';
  return template.replace(/\\n/g, '\n').replace(/\{name\}/gi, safeName);
}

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

export function mergeCardConfig(
  base: CardConfig,
  runtimeJson?: Partial<CardConfig> | null,
  search = '',
  hash = ''
): {
  config: CardConfig;
  queryPreview: boolean;
  hashPreview: boolean;
} {
  const r = runtimeJson ?? {};
  const merged: CardConfig = {
    name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : base.name,
    nickname: typeof r.nickname === 'string' && r.nickname.trim() ? r.nickname.trim() : base.nickname,
    senderName:
      typeof r.senderName === 'string' && r.senderName.trim()
        ? r.senderName.trim()
        : base.senderName,
    birthYear: r.birthYear !== undefined ? parseBirthYear(r.birthYear) : base.birthYear,
    birthdayDate:
      typeof r.birthdayDate === 'string' ? r.birthdayDate.trim() || base.birthdayDate : base.birthdayDate,
    timezone:
      typeof r.timezone === 'string' && r.timezone.trim() ? r.timezone.trim() : base.timezone,
    message: typeof r.message === 'string' && r.message.trim() ? r.message.trim() : base.message,
    scrollMessage:
      typeof r.scrollMessage === 'string' && r.scrollMessage.trim()
        ? r.scrollMessage.trim()
        : base.scrollMessage,
    photoUrl:
      typeof r.photoUrl === 'string' && r.photoUrl.trim() ? r.photoUrl.trim() : base.photoUrl,
    theme: parseTheme(typeof r.theme === 'string' ? r.theme.trim() : base.theme),
  };

  const params = new URLSearchParams(search);
  const dateParam = params.get('date');
  const nameParam = params.get('name');
  const previewParam = params.get('preview');

  const birthdayDate =
    dateParam === 'none'
      ? ''
      : dateParam !== null
        ? dateParam.trim()
        : merged.birthdayDate;

  const name = nameParam?.trim() ? nameParam.trim() : merged.name;
  const queryPreview = previewParam === '1' || previewParam === 'true';
  const currentHash = hash || (typeof window !== 'undefined' ? window.location.hash : '');
  const hashPreview = currentHash === '#party';

  return {
    config: {
      ...merged,
      name,
      birthdayDate,
    },
    queryPreview,
    hashPreview,
  };
}

export function resolveRuntimeConfig(search = '', hash = '') {
  return mergeCardConfig(baseCardConfig, null, search, hash);
}

export async function fetchRuntimeCardConfigJson(): Promise<Partial<CardConfig> | null> {
  if (typeof fetch !== 'function') return null;
  try {
    const res = await fetch('/card.config.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<CardConfig>;
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}
