export interface ParsedIsoDate {
  year: number;
  month: number;
  day: number;
  isRecurring?: boolean;
}

export type CardMode = 'explore' | 'countdown' | 'celebration';

export interface CountdownEvaluation {
  mode: CardMode;
  hasDate: boolean;
  isValidDate: boolean;
  isEarlyPeek: boolean;
  isRecurring: boolean;
  isBelated: boolean;
  belatedFromDate: string | null;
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
const DMY_DATE_RE = /^(\d{2})-(\d{2})-(\d{4})$/;
const MD_RECURRING_RE = /^(\d{2})-(\d{2})$/;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/**
 * Parses `YYYY-MM-DD`, `DD-MM-YYYY`, or recurring `MM-DD` (resolved against `nowMs` in `timeZone`).
 */
export function parseBirthdayDate(
  raw: string,
  options?: { nowMs?: number; timeZone?: string }
): ParsedIsoDate | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const iso = ISO_DATE_RE.exec(trimmed);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    return isValidCalendarDate(year, month, day) ? { year, month, day } : null;
  }

  const dmy = DMY_DATE_RE.exec(trimmed);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    return isValidCalendarDate(year, month, day) ? { year, month, day } : null;
  }

  const md = MD_RECURRING_RE.exec(trimmed);
  if (md) {
    const month = Number(md[1]);
    const day = Number(md[2]);
    const nowMs = options?.nowMs ?? Date.now();
    const tz = normalizeTimeZone(options?.timeZone);
    const nowParts = getZonedParts(nowMs, tz);

    if (!isValidCalendarDate(2024, month, day)) return null;

    // Resolve this year's or next valid year's occurrence (handles Feb 29 cleanly)
    const findValidYear = (startYear: number): number => {
      for (let y = startYear; y <= startYear + 8; y++) {
        if (isValidCalendarDate(y, month, day)) return y;
      }
      return startYear;
    };

    const thisYear = findValidYear(nowParts.year);
    const todayKey = nowParts.year * 10000 + nowParts.month * 100 + nowParts.day;
    const thisOccKey = thisYear * 10000 + month * 100 + day;

    if (todayKey === thisOccKey) {
      return { year: thisYear, month, day, isRecurring: true };
    }
    if (todayKey < thisOccKey) {
      return { year: thisYear, month, day, isRecurring: true };
    }
    const nextYear = findValidYear(nowParts.year + 1);
    return { year: nextYear, month, day, isRecurring: true };
  }

  return null;
}

/**
 * Legacy helper kept for direct YYYY-MM-DD strict checks.
 */
export function parseIsoDate(raw: string): ParsedIsoDate | null {
  const trimmed = raw.trim();
  const iso = ISO_DATE_RE.exec(trimmed);
  if (!iso) return null;
  const year = Number(iso[1]);
  const month = Number(iso[2]);
  const day = Number(iso[3]);
  return isValidCalendarDate(year, month, day) ? { year, month, day } : null;
}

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

export function getTimeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const p = getZonedParts(utcMs, timeZone);
  const wallAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wallAsUtc - utcMs;
}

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

export function evaluateCountdown(options: {
  birthdayDate: string;
  birthYear: number;
  timeZone?: string;
  nowMs?: number;
  forceParty?: boolean;
}): CountdownEvaluation {
  const nowMs = options.nowMs ?? Date.now();
  const rawDate = options.birthdayDate.trim();
  const tz = normalizeTimeZone(options.timeZone);
  const parsed = parseBirthdayDate(rawDate, { nowMs, timeZone: tz });

  if (!rawDate || !parsed) {
    return {
      mode: options.forceParty ? 'celebration' : 'explore',
      hasDate: Boolean(rawDate),
      isValidDate: rawDate === '',
      isEarlyPeek: false,
      isRecurring: false,
      isBelated: false,
      belatedFromDate: null,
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

  const targetTimestampMs = getZonedMidnightUtcMs(parsed.year, parsed.month, parsed.day, tz);
  const diffMs = targetTimestampMs - nowMs;
  const age = computeAge(options.birthYear, parsed.year);
  const ageOrdinal = age !== null ? formatOrdinal(age) : null;
  const formattedDate = formatCalendarDate(parsed.year, parsed.month, parsed.day);

  const nowParts = getZonedParts(nowMs, tz);
  const isSameCalendarDay =
    nowParts.year === parsed.year &&
    nowParts.month === parsed.month &&
    nowParts.day === parsed.day;

  // Check if recurring MM-DD just passed within last 14 days
  let isBelated = false;
  let belatedFromDate: string | null = null;
  if (parsed.isRecurring && !isSameCalendarDay && parsed.year > nowParts.year) {
    const prevOccYear = nowParts.year;
    if (isValidCalendarDate(prevOccYear, parsed.month, parsed.day)) {
      const prevMid = Date.UTC(prevOccYear, parsed.month - 1, parsed.day);
      const todayMid = Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day);
      const daysSince = Math.round((todayMid - prevMid) / 86400000);
      if (daysSince > 0 && daysSince <= 14) {
        isBelated = true;
        belatedFromDate = formatCalendarDate(prevOccYear, parsed.month, parsed.day);
      }
    }
  }

  if (diffMs <= 0 || isSameCalendarDay) {
    return {
      mode: 'celebration',
      hasDate: true,
      isValidDate: true,
      isEarlyPeek: false,
      isRecurring: Boolean(parsed.isRecurring),
      isBelated: false,
      belatedFromDate: null,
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

  const nowDayUtc = Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day);
  const targetDayUtc = Date.UTC(parsed.year, parsed.month - 1, parsed.day);
  const sleepsToGo = Math.max(1, Math.round((targetDayUtc - nowDayUtc) / 86400000));

  return {
    mode: options.forceParty ? 'celebration' : 'countdown',
    hasDate: true,
    isValidDate: true,
    isEarlyPeek: Boolean(options.forceParty),
    isRecurring: Boolean(parsed.isRecurring),
    isBelated,
    belatedFromDate,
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
