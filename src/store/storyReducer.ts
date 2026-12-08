import type { StageId } from '../scenes/sceneTypes';

export interface StoryState {
  stage: StageId;
  completedChapters: StageId[];
  lightsOn: boolean;
  doorOpen: boolean;
  giftUnwrapped: boolean;
  flamesLit: boolean;
  wishCount: number;
  burstSignal: number;
  gatePassed: boolean;
  loadProgress: number;
  assetsReady: boolean;
  webglLost: boolean;
  flowerCrownOpen: boolean;
  creditsOpen: boolean;
  midnightToast: boolean;
  flashSignal: number;
}

export type StoryAction =
  | { type: 'PASS_GATE' }
  | { type: 'SET_PROGRESS'; percent: number; active: boolean }
  | { type: 'SET_ASSETS_READY'; ready: boolean }
  | { type: 'SET_WEBGL_LOST'; lost: boolean }
  | { type: 'GO_TO_STAGE'; stage: StageId }
  | { type: 'NEXT_STAGE'; order: StageId[] }
  | { type: 'PREV_STAGE'; order: StageId[] }
  | { type: 'TOGGLE_LIGHTS' }
  | { type: 'OPEN_DOOR' }
  | { type: 'UNWRAP_GIFT' }
  | { type: 'BLOW_CANDLES' }
  | { type: 'RELIGHT_CANDLES' }
  | { type: 'TRIGGER_CONFETTI' }
  | { type: 'MAKE_WISH' }
  | { type: 'REPLAY' }
  | { type: 'SET_FLOWER_CROWN_OPEN'; open: boolean }
  | { type: 'SET_CREDITS_OPEN'; open: boolean }
  | { type: 'SET_MIDNIGHT_TOAST'; open: boolean };

export function createInitialStoryState(initialStage: StageId = 'hero'): StoryState {
  return {
    stage: initialStage,
    completedChapters: [],
    lightsOn: false,
    doorOpen: false,
    giftUnwrapped: false,
    flamesLit: true,
    wishCount: 0,
    burstSignal: 0,
    gatePassed: false,
    loadProgress: 0,
    assetsReady: false,
    webglLost: false,
    flowerCrownOpen: false,
    creditsOpen: false,
    midnightToast: false,
    flashSignal: 0,
  };
}

function addCompleted(list: StageId[], id: StageId): StageId[] {
  return list.includes(id) ? list : [...list, id];
}

export function storyReducer(state: StoryState, action: StoryAction): StoryState {
  switch (action.type) {
    case 'PASS_GATE':
      return { ...state, gatePassed: true };
    case 'SET_PROGRESS': {
      const nextProgress = Math.max(state.loadProgress, action.percent);
      const ready = state.assetsReady || (!action.active && action.percent >= 100);
      return { ...state, loadProgress: nextProgress, assetsReady: ready };
    }
    case 'SET_ASSETS_READY':
      return { ...state, assetsReady: action.ready };
    case 'SET_WEBGL_LOST':
      return { ...state, webglLost: action.lost };
    case 'GO_TO_STAGE': {
      if (action.stage === state.stage) return state;
      return {
        ...state,
        stage: action.stage,
        completedChapters: addCompleted(state.completedChapters, state.stage),
        flashSignal: state.flashSignal + 1,
        flamesLit: action.stage === 'celebration' ? true : state.flamesLit,
      };
    }
    case 'NEXT_STAGE': {
      const idx = action.order.indexOf(state.stage);
      if (idx < 0 || idx >= action.order.length - 1) return state;
      const next = action.order[idx + 1];
      return {
        ...state,
        stage: next,
        completedChapters: addCompleted(state.completedChapters, state.stage),
        flashSignal: state.flashSignal + 1,
        flamesLit: next === 'celebration' ? true : state.flamesLit,
        burstSignal: next === 'celebration' ? state.burstSignal + 1 : state.burstSignal,
      };
    }
    case 'PREV_STAGE': {
      const idx = action.order.indexOf(state.stage);
      if (idx <= 0) return state;
      const prev = action.order[idx - 1];
      return {
        ...state,
        stage: prev,
        flashSignal: state.flashSignal + 1,
      };
    }
    case 'TOGGLE_LIGHTS':
      return {
        ...state,
        lightsOn: true,
        completedChapters: addCompleted(state.completedChapters, 'dark-room'),
      };
    case 'OPEN_DOOR':
      return {
        ...state,
        doorOpen: true,
        completedChapters: addCompleted(state.completedChapters, 'empty-room'),
      };
    case 'UNWRAP_GIFT':
      return {
        ...state,
        giftUnwrapped: true,
        completedChapters: addCompleted(state.completedChapters, 'gift'),
      };
    case 'BLOW_CANDLES':
      if (!state.flamesLit) return state;
      return {
        ...state,
        flamesLit: false,
        burstSignal: state.burstSignal + 1,
      };
    case 'RELIGHT_CANDLES':
      return { ...state, flamesLit: true };
    case 'TRIGGER_CONFETTI':
      return { ...state, burstSignal: state.burstSignal + 1 };
    case 'MAKE_WISH':
      return {
        ...state,
        flamesLit: true,
        wishCount: state.wishCount + 1,
        burstSignal: state.burstSignal + 1,
      };
    case 'REPLAY':
      return {
        ...state,
        stage: 'hero',
        completedChapters: [],
        lightsOn: false,
        doorOpen: false,
        giftUnwrapped: false,
        flamesLit: true,
        flashSignal: state.flashSignal + 1,
      };
    case 'SET_FLOWER_CROWN_OPEN':
      return { ...state, flowerCrownOpen: action.open };
    case 'SET_CREDITS_OPEN':
      return { ...state, creditsOpen: action.open };
    case 'SET_MIDNIGHT_TOAST':
      return { ...state, midnightToast: action.open };
  }
}
