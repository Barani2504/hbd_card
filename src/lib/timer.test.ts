import { describe, expect, it } from 'vitest';
import {
  computeAge,
  evaluateCountdown,
  formatOrdinal,
  getZonedMidnightUtcMs,
  parseBirthdayDate,
  parseIsoDate,
} from './timer';

describe('parseIsoDate', () => {
  it('parses valid ISO dates', () => {
    expect(parseIsoDate('2026-12-12')).toEqual({ year: 2026, month: 12, day: 12 });
    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
  });

  it('rejects empty, malformed, and impossible dates', () => {
    expect(parseIsoDate('')).toBeNull();
    expect(parseIsoDate('   ')).toBeNull();
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2025-02-29')).toBeNull();
    expect(parseIsoDate('12/12/2026')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
  });
});

describe('computeAge & formatOrdinal', () => {
  it('computes age from 1996 and target year', () => {
    expect(computeAge(1996, 2026)).toBe(30);
    expect(computeAge(1996, 1996)).toBe(0);
    expect(computeAge(1996, 1990)).toBeNull();
  });

  it('formats ordinals correctly including teens', () => {
    expect(formatOrdinal(1)).toBe('1st');
    expect(formatOrdinal(2)).toBe('2nd');
    expect(formatOrdinal(3)).toBe('3rd');
    expect(formatOrdinal(11)).toBe('11th');
    expect(formatOrdinal(12)).toBe('12th');
    expect(formatOrdinal(13)).toBe('13th');
    expect(formatOrdinal(21)).toBe('21st');
    expect(formatOrdinal(30)).toBe('30th');
  });
});

describe('evaluateCountdown', () => {
  it('enters explore mode when birthdayDate is empty', () => {
    const res = evaluateCountdown({
      birthdayDate: '',
      birthYear: 1996,
      timeZone: 'UTC',
      nowMs: Date.UTC(2026, 11, 8, 12, 0, 0),
    });
    expect(res.mode).toBe('explore');
    expect(res.hasDate).toBe(false);
    expect(res.isValidDate).toBe(true);
    expect(res.age).toBeNull();
  });

  it('degrades safely to explore mode on invalid date input', () => {
    const res = evaluateCountdown({
      birthdayDate: 'not-a-date',
      birthYear: 1996,
      timeZone: 'UTC',
    });
    expect(res.mode).toBe('explore');
    expect(res.hasDate).toBe(true);
    expect(res.isValidDate).toBe(false);
  });

  it('computes countdown units and sleeps for a future date', () => {
    const nowMs = Date.UTC(2026, 11, 8, 22, 30, 15); // Dec 8, 2026 22:30:15 UTC
    const res = evaluateCountdown({
      birthdayDate: '2026-12-12',
      birthYear: 1996,
      timeZone: 'UTC',
      nowMs,
    });
    expect(res.mode).toBe('countdown');
    expect(res.age).toBe(30);
    expect(res.ageOrdinal).toBe('30th');
    expect(res.days).toBe(3);
    expect(res.hours).toBe(1);
    expect(res.minutes).toBe(29);
    expect(res.seconds).toBe(45);
    expect(res.sleepsToGo).toBe(4);
    expect(res.isEarlyPeek).toBe(false);
  });

  it('switches to celebration at exact midnight and for past dates', () => {
    const midnight = Date.UTC(2026, 11, 12, 0, 0, 0);
    const exact = evaluateCountdown({
      birthdayDate: '2026-12-12',
      birthYear: 1996,
      timeZone: 'UTC',
      nowMs: midnight,
    });
    expect(exact.mode).toBe('celebration');
    expect(exact.isEarlyPeek).toBe(false);
    expect(exact.age).toBe(30);

    const past = evaluateCountdown({
      birthdayDate: '2025-05-01',
      birthYear: 1996,
      timeZone: 'UTC',
      nowMs: midnight,
    });
    expect(past.mode).toBe('celebration');
    expect(past.age).toBe(29);
  });

  it('marks celebration as Early Peek when forceParty is enabled before date', () => {
    const res = evaluateCountdown({
      birthdayDate: '2026-12-20',
      birthYear: 1996,
      timeZone: 'UTC',
      nowMs: Date.UTC(2026, 11, 8, 12, 0, 0),
      forceParty: true,
    });
    expect(res.mode).toBe('celebration');
    expect(res.isEarlyPeek).toBe(true);
    expect(res.days).toBe(11);
  });

  it('handles DST spring-forward transitions accurately in America/New_York', () => {
    // 2026-03-08 is US DST spring forward (EST -05:00 -> EDT -04:00 at 02:00 local)
    const targetMidnight = getZonedMidnightUtcMs(2026, 3, 9, 'America/New_York');
    // 2026-03-09 00:00 EDT is 2026-03-09 04:00:00 UTC
    expect(targetMidnight).toBe(Date.UTC(2026, 2, 9, 4, 0, 0));

    // At 2026-03-08 00:00 EST (= 05:00 UTC), only 23 real hours remain until 2026-03-09 00:00 EDT,
    // while calendar sleepsToGo should still be 1 sleep!
    const nowBeforeSpring = Date.UTC(2026, 2, 8, 5, 0, 0);
    const res = evaluateCountdown({
      birthdayDate: '2026-03-09',
      birthYear: 1996,
      timeZone: 'America/New_York',
      nowMs: nowBeforeSpring,
    });
    expect(res.days).toBe(0);
    expect(res.hours).toBe(23);
    expect(res.sleepsToGo).toBe(1);
  });

  it('handles DST fall-back transitions accurately in America/New_York', () => {
    // 2026-11-01 is US DST fall back (EDT -04:00 -> EST -05:00 at 02:00 local)
    const targetMidnight = getZonedMidnightUtcMs(2026, 11, 2, 'America/New_York');
    // 2026-11-02 00:00 EST is 2026-11-02 05:00:00 UTC
    expect(targetMidnight).toBe(Date.UTC(2026, 10, 2, 5, 0, 0));

    // At 2026-11-01 00:00 EDT (= 04:00 UTC), 25 real hours remain until Nov 2 midnight,
    // which is 1 day + 1 hour, and still 1 calendar sleep!
    const nowBeforeFall = Date.UTC(2026, 10, 1, 4, 0, 0);
    const res = evaluateCountdown({
      birthdayDate: '2026-11-02',
      birthYear: 1996,
      timeZone: 'America/New_York',
      nowMs: nowBeforeFall,
    });
    expect(res.days).toBe(1);
    expect(res.hours).toBe(1);
    expect(res.sleepsToGo).toBe(1);
  });

  it('parses DD-MM-YYYY and recurring MM-DD dates', () => {
    expect(parseBirthdayDate('12-12-2026')).toEqual({
      year: 2026,
      month: 12,
      day: 12,
    });
    expect(parseBirthdayDate('31-02-2026')).toBeNull();

    const nowDec8 = Date.UTC(2026, 11, 8, 12, 0, 0);
    expect(parseBirthdayDate('12-15', { nowMs: nowDec8, timeZone: 'UTC' })).toEqual({
      year: 2026,
      month: 12,
      day: 15,
      isRecurring: true,
    });
    expect(parseBirthdayDate('12-03', { nowMs: nowDec8, timeZone: 'UTC' })).toEqual({
      year: 2027,
      month: 12,
      day: 3,
      isRecurring: true,
    });
  });

  it('flags recurring MM-DD dates passed within 14 days as belated', () => {
    const nowDec8 = Date.UTC(2026, 11, 8, 12, 0, 0);
    const belated = evaluateCountdown({
      birthdayDate: '12-03',
      birthYear: 1996,
      timeZone: 'UTC',
      nowMs: nowDec8,
    });
    expect(belated.mode).toBe('countdown');
    expect(belated.isRecurring).toBe(true);
    expect(belated.isBelated).toBe(true);
    expect(belated.belatedFromDate).toBe('December 3, 2026');

    const older = evaluateCountdown({
      birthdayDate: '11-01',
      birthYear: 1996,
      timeZone: 'UTC',
      nowMs: nowDec8,
    });
    expect(older.isRecurring).toBe(true);
    expect(older.isBelated).toBe(false);
    expect(older.belatedFromDate).toBeNull();
  });
});
