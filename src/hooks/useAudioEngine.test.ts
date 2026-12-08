import { describe, expect, it } from 'vitest';
import { computeMasterGainValue, MUTE_KEY, resolveInitialMuted } from './useAudioEngine';

describe('useAudioEngine helpers', () => {
  it('resolves initial mute flag safely from storage', () => {
    expect(resolveInitialMuted(null)).toBe(false);
    expect(resolveInitialMuted({ getItem: () => 'true' })).toBe(true);
    expect(resolveInitialMuted({ getItem: (key) => (key === MUTE_KEY ? 'false' : null) })).toBe(
      false
    );
    expect(
      resolveInitialMuted({
        getItem: () => {
          throw new Error('blocked');
        },
      })
    ).toBe(false);
  });

  it('computes master gain respecting mute and microphone ducking', () => {
    expect(computeMasterGainValue(true, false)).toBe(0);
    expect(computeMasterGainValue(true, true)).toBe(0);
    expect(computeMasterGainValue(false, true)).toBe(0.07);
    expect(computeMasterGainValue(false, false)).toBe(0.45);
  });
});
