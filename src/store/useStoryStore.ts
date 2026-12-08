import { create } from 'zustand';
import { STAGE_ORDER, type StageId } from '../scenes/sceneTypes';
import {
  createInitialStoryState,
  storyReducer,
  type StoryAction,
  type StoryState,
} from './storyReducer';

interface StoryStore extends StoryState {
  dispatch: (action: StoryAction) => void;
  goToStage: (stage: StageId) => void;
  nextStage: () => void;
  prevStage: () => void;
  initStage: (stage: StageId) => void;
}

export const useStoryStore = create<StoryStore>((set) => ({
  ...createInitialStoryState('hero'),
  dispatch: (action) => set((state) => storyReducer(state, action)),
  goToStage: (stage) => set((state) => storyReducer(state, { type: 'GO_TO_STAGE', stage })),
  nextStage: () =>
    set((state) => storyReducer(state, { type: 'NEXT_STAGE', order: STAGE_ORDER })),
  prevStage: () =>
    set((state) => storyReducer(state, { type: 'PREV_STAGE', order: STAGE_ORDER })),
  initStage: (stage) => set({ stage }),
}));
