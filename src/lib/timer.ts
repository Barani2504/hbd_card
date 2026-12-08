export interface ParsedIsoDate {
  year: number;
  month: number;
  day: number;
}

export type CardMode = 'explore' | 'countdown' | 'celebration';

export interface CountdownEvaluation {
  mode: CardMode;
  hasDate: boolean;
  isValidDate: boolean;
  isEarlyPeek: boolean;
  targetTimestampMs: number | null;
  targetYear: number | null;
  age: number | null;
  ageOrdinal: string | null;
  formattedDate: string | null;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  sleepsToGo: number;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses and strictly validates an ISO calendar date string (`YYYY-MM-DD`).
 * Rejects impossible calendar dates such as `2026-02-30` or `2026-13-01`.
 */
export function parseIsoDate(raw: string): ParsedIsoDate | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Validates an IANA timezone string, falling back to `'UTC'` if unsupported.
 */
export function normalizeTimeZone(timeZone?: string): string {
  const candidate = timeZone?.trim();
  if (!candidate) {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }
  try {
    Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(0);
    return candidate;
  } catch {
    return 'UTC';
  }
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function getZonedParts(utcMs: number, timeZone: string): ZonedParts {
  const tz = normalizeTimeZone(timeZone);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts = formatter.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }

  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

/**
 * Returns the timezone offset in milliseconds (`localWallClockAsUtc - utcMs`) at `utcMs`.
 */
export function getTimeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const p = getZonedParts(utcMs, timeZone);
  const wallAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wallAsUtc - utcMs;
}

/**
 * Resolves `YYYY-MM-DD 00:00:00` in the given IANA timezone to a UTC epoch timestamp.
 * Uses two-pass offset refinement so DST transitions near midnight resolve accurately.
 */
export function getZonedMidnightUtcMs(
  year: number,
  month: number,
  day: number,
  timeZone: string
): number {
  const tz = normalizeTimeZone(timeZone);
  const utcGuess = Date.UTC(year, month - 1, day, 0, 0, 0);
  const offset1 = getTimeZoneOffsetMs(utcGuess, tz);
  const pass1 = utcGuess - offset1;
  const offset2 = getTimeZoneOffsetMs(pass1, tz);
  return utcGuess - offset2;
}

export function computeAge(birthYear: number, targetYear: number): number | null {
  if (!Number.isFinite(birthYear) || !Number.isFinite(targetYear)) return null;
  const age = Math.trunc(targetYear) - Math.trunc(birthYear);
  return age >= 0 ? age : null;
}

export function formatOrdinal(n: number): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (abs % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatCalendarDate(year: number, month: number, day: number): string {
  const utc = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(utc);
}

/**
 * Pure countdown evaluator.
 * - Empty or invalid `birthdayDate` -> `mode: 'explore'`, timer hidden.
 * - Future `birthdayDate` -> `mode: 'countdown'` (or `'celebration'` with `isEarlyPeek: true` if `forceParty`).
 * - Today or past `birthdayDate` -> `mode: 'celebration'`, `isEarlyPeek: false`.
 */
export function evaluateCountdown(options: {
  birthdayDate: string;
  birthYear: number;
  timeZone?: string;
  nowMs?: number;
  forceParty?: boolean;
}): CountdownEvaluation {
  const nowMs = options.nowMs ?? Date.now();
  const rawDate = options.birthdayDate.trim();
  const parsed = parseIsoDate(rawDate);

  if (!rawDate || !parsed) {
    return {
      mode: options.forceParty ? 'celebration' : 'explore',
      hasDate: Boolean(rawDate),
      isValidDate: rawDate === '',
      isEarlyPeek: false,
      targetTimestampMs: null,
      targetYear: null,
      age: null,
      ageOrdinal: null,
      formattedDate: null,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      sleepsToGo: 0,
    };
  }

  const tz = normalizeTimeZone(options.timeZone);
  const targetTimestampMs = getZonedMidnightUtcMs(parsed.year, parsed.month, parsed.day, tz);
  const diffMs = targetTimestampMs - nowMs;
  const age = computeAge(options.birthYear, parsed.year);
  const ageOrdinal = age !== null ? formatOrdinal(age) : null;
  const formattedDate = formatCalendarDate(parsed.year, parsed.month, parsed.day);

  if (diffMs <= 0) {
    return {
      mode: 'celebration',
      hasDate: true,
      isValidDate: true,
      isEarlyPeek: false,
      targetTimestampMs,
      targetYear: parsed.year,
      age,
      ageOrdinal,
      formattedDate,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      sleepsToGo: 0,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  // Calendar-day sleep count in the target timezone (immune to 23h/25h DST days)
  const nowParts = getZonedParts(nowMs, tz);
  const nowDayUtc = Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day);
  const targetDayUtc = Date.UTC(parsed.year, parsed.month - 1, parsed.day);
  const sleepsToGo = Math.max(1, Math.round((targetDayUtc - nowDayUtc) / 86400000));

  return {
    mode: options.forceParty ? 'celebration' : 'countdown',
    hasDate: true,
    isValidDate: true,
    isEarlyPeek: Boolean(options.forceParty),
    targetTimestampMs,
    targetYear: parsed.year,
    age,
    ageOrdinal,
    formattedDate,
    days,
    hours,
    minutes,
    seconds,
    sleepsToGo,
  };
}

export function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}
