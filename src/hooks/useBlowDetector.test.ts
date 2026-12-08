import { describe, expect, it } from 'vitest';
import { evaluateBlowFrame } from './useBlowDetector';

describe('evaluateBlowFrame', () => {
  it('stays idle below threshold during quiet room noise', () => {
    const res = evaluateBlowFrame(0.012, 0.25, 0.01, 0.24);
    expect(res.isBlowFrame).toBe(false);
    expect(res.level).toBeLessThan(0.35);
  });

  it('detects gentle breath on a laptop mic in a moderately noisy room', () => {
    // Previously noiseBand=0.60 caused 0.60 * 1.85 = 1.11 (> 1.0, unreachable!).
    // Additive dB delta ensures bandThreshold stays <= 0.90 and triggers reliably on breath.
    const noisyFloor = evaluateBlowFrame(0.036, 0.72, 0.015, 0.6);
    expect(noisyFloor.bandThreshold).toBeLessThanOrEqual(0.9);
    expect(noisyFloor.isBlowFrame).toBe(true);
    expect(noisyFloor.level).toBeGreaterThan(0.8);
  });

  it('triggers on strong sustained RMS breath even without high FFT bin delta', () => {
    const res = evaluateBlowFrame(0.095, 0.15, 0.012, 0.14);
    expect(res.isBlowFrame).toBe(true);
    expect(res.level).toBe(1);
  });
});
