import { describe, expect, it } from 'vitest';
import { STAGE_ORDER } from '../scenes/sceneTypes';
import { createInitialStoryState, storyReducer } from './storyReducer';

describe('storyReducer', () => {
  it('initializes with default explore-ready state and transitions stages safely', () => {
    const init = createInitialStoryState();
    expect(init.stage).toBe('hero');
    expect(init.flamesLit).toBe(true);
    expect(init.lightsOn).toBe(false);

    const prevAtStart = storyReducer(init, { type: 'PREV_STAGE', order: STAGE_ORDER });
    expect(prevAtStart).toBe(init);

    const darkRoom = storyReducer(init, { type: 'NEXT_STAGE', order: STAGE_ORDER });
    expect(darkRoom.stage).toBe('dark-room');
    expect(darkRoom.completedChapters).toEqual(['hero']);
    expect(darkRoom.flashSignal).toBe(1);

    const sameStage = storyReducer(darkRoom, { type: 'GO_TO_STAGE', stage: 'dark-room' });
    expect(sameStage).toBe(darkRoom);
  });

  it('tracks chapter actions without duplicating completedChapters', () => {
    let state = createInitialStoryState('dark-room');
    state = storyReducer(state, { type: 'TOGGLE_LIGHTS' });
    state = storyReducer(state, { type: 'TOGGLE_LIGHTS' });
    expect(state.lightsOn).toBe(true);
    expect(state.completedChapters).toEqual(['dark-room']);

    state = storyReducer(state, { type: 'OPEN_DOOR' });
    state = storyReducer(state, { type: 'UNWRAP_GIFT' });
    expect(state.doorOpen).toBe(true);
    expect(state.giftUnwrapped).toBe(true);
    expect(state.completedChapters).toEqual(['dark-room', 'empty-room', 'gift']);
  });

  it('guards repeated candle blowouts and handles wishes + replay', () => {
    const celeb = createInitialStoryState('celebration');
    const blown = storyReducer(celeb, { type: 'BLOW_CANDLES' });
    expect(blown.flamesLit).toBe(false);
    expect(blown.burstSignal).toBe(1);

    // Repeating blow action while candles are already out is a strict no-op
    const blownAgain = storyReducer(blown, { type: 'BLOW_CANDLES' });
    expect(blownAgain).toBe(blown);

    const wished = storyReducer(blown, { type: 'MAKE_WISH' });
    expect(wished.flamesLit).toBe(true);
    expect(wished.wishCount).toBe(1);
    expect(wished.burstSignal).toBe(2);

    const relit = storyReducer(blown, { type: 'RELIGHT_CANDLES' });
    expect(relit.flamesLit).toBe(true);

    const toasted = storyReducer(wished, { type: 'SET_MIDNIGHT_TOAST', open: true });
    expect(toasted.midnightToast).toBe(true);

    const replayed = storyReducer(toasted, { type: 'REPLAY' });
    expect(replayed.stage).toBe('hero');
    expect(replayed.lightsOn).toBe(false);
    expect(replayed.doorOpen).toBe(false);
    expect(replayed.giftUnwrapped).toBe(false);
    expect(replayed.completedChapters).toEqual([]);
    expect(replayed.flamesLit).toBe(true);
  });
});
